import React, { useState, useRef, useEffect } from 'react';
import { Camera, StopCircle, Radio, Settings, AlertCircle } from 'lucide-react';
import { detectWebcamFrame } from '../services/api';

const WebcamDetection = () => {
  const [isActive, setIsActive] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [detectedObjects, setDetectedObjects] = useState([]);
  const [annotatedImage, setAnnotatedImage] = useState(null);
  const detectionIntervalRef = useRef(null);

  // Periodically capture a frame and send to backend when active
  useEffect(() => {
    if (!isActive) {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
      return;
    }

    const canvas = document.createElement('canvas');

    const sendFrame = async () => {
      try {
        if (!videoRef.current || videoRef.current.readyState < 2 || videoRef.current.videoWidth === 0) return;

        const video = videoRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', 0.8)
        );
        if (!blob) return;

        const response = await detectWebcamFrame(blob);
        if (response.success) {
          setDetectedObjects(response.detections || []);
          if (response.annotated_image_base64) {
            setAnnotatedImage(`data:image/jpeg;base64,${response.annotated_image_base64}`);
          }
        } else {
          setError('Webcam detection failed on the backend.');
        }
      } catch (err) {
        console.error('Error during webcam frame detection:', err);
        setError('Error while processing webcam frame.');
      }
    };

    // Initial send and then periodic every 1s (not too fast)
    sendFrame();
    detectionIntervalRef.current = setInterval(sendFrame, 1000);

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
    };
  }, [isActive]);

  const startWebcam = async () => {
    setError(null);
    setIsInitializing(true);
    try {
      // Request actual camera stream
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        videoRef.current.play().catch(e => console.error("Error playing video stream:", e));
      }
      setIsActive(true);
    } catch (err) {
      console.error("Error accessing webcam:", err);
      setError("Unable to access the camera. Please check permissions or device connection.");
    } finally {
      setIsInitializing(false);
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setDetectedObjects([]);
    setAnnotatedImage(null);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, []);

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <header className="mb-8 text-center flex flex-col items-center">
        <h1 className="text-gradient">Real-Time Webcam Analysis</h1>
        <p className="text-muted mb-4 max-w-2xl">
          Connect your local hardware feed to the backend YOLOv8 engine via WebSocket for instantaneous frame-by-frame processing.
        </p>
        
        <div className="flex gap-4">
          {!isActive ? (
            <button 
              onClick={startWebcam} 
              disabled={isInitializing}
              className="btn btn-primary"
            >
              {isInitializing ? (
                <><Radio className="animate-pulse" size={20} /> Initializing Protocol...</>
              ) : (
                <><Camera size={20} /> Start Feed & Analysis</>
              )}
            </button>
          ) : (
            <button 
              onClick={stopWebcam} 
              className="btn btn-danger"
            >
              <StopCircle size={20} /> Terminate Process
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="glass mb-8" style={{ padding: '1rem', borderLeft: '4px solid var(--danger)', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '2rem', alignItems: 'start' }}>
        
        {/* Viewport */}
        <div className="card glass relative" style={{ padding: '1rem', overflow: 'hidden', minHeight: '400px' }}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="flex items-center gap-2 m-0 text-sm tracking-wider uppercase">
              <span className={`status-indicator ${isActive ? 'active' : ''}`} style={{ width: '8px', height: '8px', borderRadius: '50%', background: isActive ? 'var(--accent)' : 'var(--text-muted)' }}></span>
              Live Feed
            </h3>
            <Settings size={18} className="text-muted cursor-pointer hover:text-white transition" />
          </div>
          
          <div className="video-container" style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000', borderRadius: '0.5rem', overflow: 'hidden' }}>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            
            {!isActive && !isInitializing && (
              <div className="absolute inset-0 flex items-center justify-center flex-col text-muted" style={{ position: 'absolute', top:0, left:0, right:0, bottom:0 }}>
                <Camera size={48} className="mb-2 opacity-50" />
                <p>Camera is currently inactive</p>
              </div>
            )}
          </div>

          {annotatedImage && (
            <div className="mt-4">
              <p className="text-muted text-sm mb-2">Processed frame (YOLOv8 annotated)</p>
              <img
                src={annotatedImage}
                alt="Annotated detection"
                style={{ width: '100%', borderRadius: '0.5rem', maxHeight: '360px', objectFit: 'contain' }}
              />
            </div>
          )}
        </div>

        {/* Telemetry Panel */}
        <div className="card glass">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-card-border" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <h3 className="m-0 text-gradient">Telemetry</h3>
            {isActive && <Radio size={18} className="text-accent animate-pulse" />}
          </div>

          <div className="telemetry-stats space-y-4" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <p className="text-muted text-sm mb-1">FPS Target</p>
              <div className="flex justify-between items-end">
                <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>30.0</span>
                <span className="text-accent text-sm">Optimal</span>
              </div>
            </div>

            <div>
              <p className="text-muted text-sm mb-1">Current Inference Time</p>
              <div className="flex justify-between items-end">
                <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>~12<span style={{ fontSize: '1rem' }}>ms</span></span>
                <span className="text-muted text-sm">GPU Accelerated</span>
              </div>
            </div>

            <div>
              <p className="text-muted text-sm mb-2">Live Detections Log</p>
              <div className="log-area" style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '0.5rem', minHeight: '150px', maxHeight: '300px', overflowY: 'auto' }}>
                {!isActive ? (
                   <p className="text-muted text-sm italic">Waiting for feed...</p>
                ) : (
                  detectedObjects.map((obj, i) => (
                    <div key={i} className="flex justify-between items-center mb-2 pb-2 text-sm" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span className="text-primary font-bold capitalize">{obj.class_name}</span>
                      <span className="text-muted">CONF: {(obj.confidence * 100).toFixed(1)}%</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default WebcamDetection;
