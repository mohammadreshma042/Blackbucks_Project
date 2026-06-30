import os
import uuid
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from detect import process_image, process_video, process_webcam_frame

# Ensure directories exist
os.makedirs("uploads", exist_ok=True)
os.makedirs("outputs", exist_ok=True)
os.makedirs("static", exist_ok=True)

app = FastAPI(title="YOLOv8 Object Detection API")

# Setup CORS to allow existing React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount outputs directory as static to serve processed files
app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")

@app.get("/health")
def health_check():
    """Check whether backend is running."""
    return {"status": "Backend is running"}

@app.post("/detect-image")
async def detect_image(file: UploadFile = File(...)):
    """Accept an uploaded image, run YOLOv8 detection, save and return results."""
    try:
        # Generate unique filenames
        file_id = str(uuid.uuid4())
        ext = file.filename.split('.')[-1]
        input_filename = f"image_{file_id}.{ext}"
        output_filename = f"result_{file_id}.jpg"
        
        input_path = os.path.join("uploads", input_filename)
        output_path = os.path.join("outputs", output_filename)
        
        # Save uploaded file
        with open(input_path, "wb") as f:
            f.write(await file.read())
            
        # Process image using detect.py
        detections = process_image(input_path, output_path)
        
        return {
            "success": True,
            "message": "Image processed successfully",
            "output_image_url": f"/outputs/{output_filename}",
            "detections": detections
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"success": False, "message": str(e)})

@app.post("/detect-video")
async def detect_video(file: UploadFile = File(...)):
    """Accept an uploaded video, run YOLOv8 detection frame by frame, save and return summary."""
    try:
        file_id = str(uuid.uuid4())
        ext = file.filename.split('.')[-1]
        input_filename = f"video_{file_id}.{ext}"
        output_filename = f"result_{file_id}.webm"
        
        input_path = os.path.join("uploads", input_filename)
        output_path = os.path.join("outputs", output_filename)
        
        # Save uploaded video
        with open(input_path, "wb") as f:
            f.write(await file.read())
            
        # Process video using detect.py
        summary = process_video(input_path, output_path)
        
        return {
            "success": True,
            "message": "Video processed successfully",
            "output_video_url": f"/outputs/{output_filename}",
            "summary": summary
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"success": False, "message": str(e)})

@app.post("/detect-webcam-frame")
async def detect_webcam_frame(file: UploadFile = File(...)):
    """Accept a single image frame, run YOLOv8 detection, and return base64 annotated frame."""
    try:
        frame_bytes = await file.read()
        
        # Process webcam frame
        detections, b64_str = process_webcam_frame(frame_bytes)
        
        return {
            "success": True,
            "detections": detections,
            "annotated_image_base64": b64_str
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"success": False, "message": str(e)})
