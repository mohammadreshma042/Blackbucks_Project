// api.js - FastAPI backend integration helpers

const API_BASE_URL = 'http://127.0.0.1:8000';

/**
 * Uploads an image for object detection
 * @param {File} imageFile 
 * @returns {Promise<Object>} Detection results from backend
 */
export const detectImage = async (imageFile) => {
  const formData = new FormData();
  formData.append('file', imageFile);

  const response = await fetch(`${API_BASE_URL}/detect-image`, {
    method: 'POST',
    body: formData,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Image detection failed with status ${response.status}`);
  }

  if (!response.ok) {
    const msg = data?.detail || data?.message || `Request failed (${response.status})`;
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }

  if (data.success === false) {
    throw new Error(data.message || 'Image detection was not successful');
  }

  // Shape expected from backend:
  // {
  //   success,
  //   message,
  //   output_image_url,
  //   detections: [{ class_name, confidence, bbox }]
  // }

  // Cache-bust: same path (e.g. /outputs/result.jpg) would otherwise reuse a cached image in the browser.
  const cacheBust = `t=${Date.now()}`;
  const processedImageUrl = data.output_image_url
    ? `${API_BASE_URL}${data.output_image_url}${data.output_image_url.includes('?') ? '&' : '?'}${cacheBust}`
    : null;

  return {
    ...data,
    processedImageUrl,
  };
};

/**
 * Uploads a video for object detection
 * @param {File} videoFile 
 * @returns {Promise<Object>} Video detection results from backend
 */
export const detectVideo = async (videoFile) => {
  const formData = new FormData();
  formData.append('file', videoFile);

  const response = await fetch(`${API_BASE_URL}/detect-video`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Video detection failed with status ${response.status}`);
  }

  const data = await response.json();

  // Shape expected from backend:
  // {
  //   success,
  //   message,
  //   output_video_url,
  //   summary: { total_frames, detected_classes, total_detections }
  // }

  return {
    ...data,
    processedVideoUrl: data.output_video_url
      ? `${API_BASE_URL}${data.output_video_url}`
      : null,
  };
};

/**
 * Sends a single webcam frame for detection.
 * Accepts a Blob or File representing a JPEG frame.
 */
export const detectWebcamFrame = async (frameBlob) => {
  const formData = new FormData();
  formData.append('file', frameBlob);

  const response = await fetch(`${API_BASE_URL}/detect-webcam-frame`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Webcam frame detection failed with status ${response.status}`);
  }

  // Expected backend response:
  // {
  //   success: true,
  //   detections: [{ class_name, confidence, bbox }],
  //   annotated_image_base64: "..."
  // }
  return response.json();
};

/**
 * Simple health check helper (optional usage in UI if needed)
 */
export const checkHealth = async () => {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error('Backend health check failed');
  }
  return response.json();
};
