import os
import threading
from collections import defaultdict
import cv2
import numpy as np
from ultralytics import YOLO
import base64

# Load the model only once at startup
MODEL_PATH = "yolov8n.pt"
model = YOLO(MODEL_PATH)

# ----------------------------
# Detection configuration
# ----------------------------

# Confidence thresholds. Defaults are set to a standard 0.25 for better sensitivity.
IMAGE_CONFIDENCE = float(os.getenv("ODUB_IMAGE_CONFIDENCE", "0.25"))
VIDEO_CONFIDENCE = float(os.getenv("ODUB_VIDEO_CONFIDENCE", "0.25"))
WEBCAM_CONFIDENCE = float(os.getenv("ODUB_WEBCAM_CONFIDENCE", "0.25"))

# Slightly higher NMS IoU helps reduce duplicate/noisy boxes.
IOU_THRESHOLD = 0.50

# Force a consistent inference input size for speed + stability on CPU laptops.
MODEL_IMGSZ = 640

# Allowed classes for detection (comma-separated).
# Default is empty string (""), which disables filtering and allows all 80 COCO classes.
_allowed_classes_env = os.getenv("ODUB_ALLOWED_CLASSES", "")
ALLOWED_CLASS_NAMES = {c.strip().lower() for c in _allowed_classes_env.split(",") if c.strip()}

# Ignore tiny boxes (often caused by blur/compression artifacts).
MIN_BOX_WIDTH_PX = 20
MIN_BOX_HEIGHT_PX = 20
MIN_BOX_AREA_RATIO = 0.0005  # relative to full frame area

# Video speedup: skip frames but keep writing annotated output frames.
VIDEO_TARGET_INFERENCE_FPS = float(os.getenv("ODUB_TARGET_VIDEO_FPS", "15"))
VIDEO_MAX_FRAME_SKIP = int(os.getenv("ODUB_MAX_FRAME_SKIP", "5"))

# Webcam stability: reuse last good detections when the current frame is empty.
WEBCAM_REUSE_MAX_GAP_FRAMES = int(os.getenv("ODUB_WEBCAM_REUSE_GAP", "2"))
WEBCAM_SMOOTH_MATCH_IOU = float(os.getenv("ODUB_WEBCAM_SMOOTH_MATCH_IOU", "0.40"))

# Lightweight webcam temporal state (endpoint is stateless, so we keep state in-process).
_webcam_lock = threading.Lock()
_webcam_frame_counter = 0
_webcam_last_detections = []
_webcam_last_inference_frame_idx = -10


def _get_allowed_class_ids():
    """
    Map allowed class names to YOLO class indices.
    Returns None if no allowed ids are found (fail-open to avoid empty results).
    """
    if not ALLOWED_CLASS_NAMES:
        return None

    names = model.names
    allowed_ids = []

    if isinstance(names, dict):
        items = names.items()
    else:
        # model.names is often a list in some versions
        items = enumerate(names)

    for cls_id, class_name in items:
        if str(class_name).strip().lower() in ALLOWED_CLASS_NAMES:
            allowed_ids.append(int(cls_id))

    return allowed_ids or None


def _iou_xyxy(box_a, box_b):
    """IoU for [x1, y1, x2, y2] boxes."""
    ax1, ay1, ax2, ay2 = box_a
    bx1, by1, bx2, by2 = box_b

    inter_x1 = max(ax1, bx1)
    inter_y1 = max(ay1, by1)
    inter_x2 = min(ax2, bx2)
    inter_y2 = min(ay2, by2)

    inter_w = max(0, inter_x2 - inter_x1)
    inter_h = max(0, inter_y2 - inter_y1)
    inter_area = inter_w * inter_h

    if inter_area <= 0:
        return 0.0

    area_a = max(0, ax2 - ax1) * max(0, ay2 - ay1)
    area_b = max(0, bx2 - bx1) * max(0, by2 - by1)
    union_area = area_a + area_b - inter_area

    if union_area <= 0:
        return 0.0
    return inter_area / float(union_area)


def _box_valid(x1, y1, x2, y2, frame_w, frame_h):
    """Filter out tiny boxes that are usually unreliable."""
    w = x2 - x1
    h = y2 - y1
    if w <= 0 or h <= 0:
        return False
    if w < MIN_BOX_WIDTH_PX or h < MIN_BOX_HEIGHT_PX:
        return False
    area = w * h
    frame_area = max(1, frame_w * frame_h)
    return (area / frame_area) >= MIN_BOX_AREA_RATIO


def _draw_detections_from_list(image, detections):
    """Draw already-filtered detections (used when video frames are skipped)."""
    for det in detections:
        x1, y1, x2, y2 = det["bbox"]
        conf = det["confidence"]
        class_name = det["class_name"]

        cv2.rectangle(image, (x1, y1), (x2, y2), (0, 255, 0), 2)
        label = f"{class_name} {conf:.2f}" if isinstance(conf, (int, float)) else f"{class_name} {conf}"
        cv2.putText(
            image,
            label,
            (max(0, x1), max(15, y1 - 10)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (0, 255, 0),
            2,
        )
    return image


def draw_detections(image, result, min_conf=0.25, allowed_class_ids=None):
    """Draw filtered bounding boxes and labels on an image/frame based on YOLO results."""
    detections = []
    frame_h, frame_w = image.shape[:2]

    boxes = result.boxes
    for box in boxes:
        # Coordinates
        x1, y1, x2, y2 = box.xyxy[0]
        x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)

        # Confidence
        conf = round(float(box.conf[0]), 2)

        # Class name
        cls = int(box.cls[0])
        class_name = model.names[cls]

        if allowed_class_ids is not None and cls not in allowed_class_ids:
            continue
        if conf >= min_conf:
            if not _box_valid(x1, y1, x2, y2, frame_w, frame_h):
                continue

            detections.append({
                "class_name": class_name,
                "confidence": conf,
                "bbox": [x1, y1, x2, y2]
            })

            # Draw box
            cv2.rectangle(image, (x1, y1), (x2, y2), (0, 255, 0), 2)

            # Label
            label = f"{class_name} {conf}"
            cv2.putText(
                image,
                label,
                (max(0, x1), max(15, y1 - 10)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 255, 0),
                2
            )

    return image, detections


def process_image(input_path, output_path):
    image = cv2.imread(input_path)
    if image is None:
        raise ValueError("Failed to read image")

    allowed_class_ids = _get_allowed_class_ids()
    results = model.predict(
        source=image,
        conf=IMAGE_CONFIDENCE,
        iou=IOU_THRESHOLD,
        imgsz=MODEL_IMGSZ,
        verbose=False,
        classes=allowed_class_ids,
    )
    res = results[0]

    annotated_image, detections = draw_detections(
        image.copy(),
        res,
        IMAGE_CONFIDENCE,
        allowed_class_ids=allowed_class_ids,
    )
    cv2.imwrite(output_path, annotated_image)

    return detections


def process_video(input_path, output_path):
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        raise ValueError("Failed to open video")

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)

    if fps == 0 or np.isnan(fps):
        fps = 30.0

    fourcc = cv2.VideoWriter_fourcc(*"VP90")
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))

    total_frames = 0
    total_detections = 0
    detected_classes = set()
    last_detections = []

    allowed_class_ids = _get_allowed_class_ids()
    # Compute frame skipping to target ~VIDEO_TARGET_INFERENCE_FPS inference rate.
    frame_skip = max(1, int(round(fps / max(1e-6, VIDEO_TARGET_INFERENCE_FPS))))
    frame_skip = min(frame_skip, VIDEO_MAX_FRAME_SKIP)

    frame_idx = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        total_frames += 1
        # Ensure frames match expected output size.
        if frame is None:
            frame_idx += 1
            continue

        if frame_idx % frame_skip == 0:
            results = model.predict(
                source=frame,
                conf=VIDEO_CONFIDENCE,
                iou=IOU_THRESHOLD,
                imgsz=MODEL_IMGSZ,
                verbose=False,
                classes=allowed_class_ids,
            )
            res = results[0]

            annotated_frame, detections = draw_detections(
                frame.copy(),
                res,
                VIDEO_CONFIDENCE,
                allowed_class_ids=allowed_class_ids,
            )

            last_detections = detections
            for det in detections:
                detected_classes.add(det["class_name"])
                total_detections += 1
        else:
            # Skip inference for speed, but keep output stable by drawing last detections.
            annotated_frame = frame.copy()
            annotated_frame = _draw_detections_from_list(annotated_frame, last_detections)

        out.write(annotated_frame)
        frame_idx += 1

    cap.release()
    out.release()

    return {
        "total_frames": total_frames,
        "detected_classes": sorted(list(detected_classes)),
        "total_detections": total_detections
    }


def process_webcam_frame(frame_bytes):
    global _webcam_frame_counter, _webcam_last_detections, _webcam_last_inference_frame_idx

    nparr = np.frombuffer(frame_bytes, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if frame is None:
        raise ValueError("Failed to decode frame from bytes")

    allowed_class_ids = _get_allowed_class_ids()

    with _webcam_lock:
        _webcam_frame_counter += 1
        current_frame_idx = _webcam_frame_counter

    # Inference
    results = model.predict(
        source=frame,
        conf=WEBCAM_CONFIDENCE,
        iou=IOU_THRESHOLD,
        imgsz=MODEL_IMGSZ,
        verbose=False,
        classes=allowed_class_ids,
    )
    res = results[0]

    annotated_frame, detections = draw_detections(
        frame.copy(),
        res,
        WEBCAM_CONFIDENCE,
        allowed_class_ids=allowed_class_ids,
    )

    # Temporal smoothing / reuse to prevent empty flicker.
    with _webcam_lock:
        gap = current_frame_idx - _webcam_last_inference_frame_idx

        if not detections and gap <= WEBCAM_REUSE_MAX_GAP_FRAMES:
            # Reuse last detections briefly.
            detections = [dict(d) for d in _webcam_last_detections]
            # Soft-decay confidence for realism.
            decay = max(0.5, 0.9 ** max(0, gap))
            for d in detections:
                d["confidence"] = float(d["confidence"]) * decay
            annotated_frame = frame.copy()
            annotated_frame = _draw_detections_from_list(annotated_frame, detections)
        elif detections:
            # Blend matching boxes with the previous detections to reduce jitter.
            prev_by_class = {d["class_name"]: d for d in _webcam_last_detections}
            blended = []

            for d in detections:
                cls_name = d["class_name"]
                prev = prev_by_class.get(cls_name)
                if not prev:
                    blended.append(d)
                    continue

                prev_box = prev["bbox"]
                cur_box = d["bbox"]
                iou = _iou_xyxy(prev_box, cur_box)
                if iou >= WEBCAM_SMOOTH_MATCH_IOU:
                    prev_conf = float(prev.get("confidence", 0.0))
                    cur_conf = float(d.get("confidence", 0.0))
                    denom = (prev_conf + cur_conf) + 1e-6
                    w_cur = cur_conf / denom
                    w_prev = 1.0 - w_cur

                    x1 = int(round(prev_box[0] * w_prev + cur_box[0] * w_cur))
                    y1 = int(round(prev_box[1] * w_prev + cur_box[1] * w_cur))
                    x2 = int(round(prev_box[2] * w_prev + cur_box[2] * w_cur))
                    y2 = int(round(prev_box[3] * w_prev + cur_box[3] * w_cur))

                    d = dict(d)
                    d["bbox"] = [x1, y1, x2, y2]
                    d["confidence"] = max(cur_conf, prev_conf * 0.98)
                blended.append(d)

            detections = blended
            annotated_frame = frame.copy()
            annotated_frame = _draw_detections_from_list(annotated_frame, detections)

        # Update last detections if we have something real to store.
        if detections:
            _webcam_last_detections = [dict(d) for d in detections]
            _webcam_last_inference_frame_idx = current_frame_idx

    _, buffer = cv2.imencode(".jpg", annotated_frame)
    b64_str = base64.b64encode(buffer).decode("utf-8")

    return detections, b64_str