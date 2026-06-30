import React, { useState, useRef } from 'react';
import { UploadCloud, Video, Loader, Zap } from 'lucide-react';
import { detectVideo } from '../services/api';

const VideoDetection = () => {
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
   const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedVideo(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
    }
  };

  const handleDetect = async () => {
    if (!selectedVideo) return;
    
    setIsProcessing(true);
    setError(null);
    try {
      const response = await detectVideo(selectedVideo);
      setResult(response);
    } catch (error) {
      console.error("Detection failed:", error);
      setError(error.message || 'Video detection failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <header className="mb-8 text-center">
        <h1 className="text-gradient">Video Event Detection</h1>
        <p className="text-muted">Upload a video sequence to perform continuous object tracking using YOLOv8.</p>
      </header>

      {error && (
        <div className="card glass mb-6" style={{ padding: '0.75rem 1rem', borderLeft: '4px solid var(--danger)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
        </div>
      )}

      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        <div className="upload-section card glass">
          <h3 className="mb-4 flex items-center gap-2">
            <Video className="text-secondary" /> Video Stream Input
          </h3>
          
          <div 
            className="dropzone"
            onClick={() => fileInputRef.current.click()}
            style={{
              border: '2px dashed var(--card-border)',
              borderRadius: '0.75rem',
              padding: '3rem 2rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'rgba(0,0,0,0.2)',
            }}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleVideoChange} 
              accept="video/mp4,video/x-m4v,video/*" 
              style={{ display: 'none' }} 
            />
            <UploadCloud size={48} className="text-muted mx-auto mb-4" />
            <p>Click to browse or drop a video file here</p>
            <p className="text-muted mt-2" style={{ fontSize: '0.85rem' }}>Supports MP4, AVI, MKV (Max 50MB for prototype)</p>
          </div>

          {previewUrl && (
            <div className="mt-6 text-center">
              <button 
                onClick={handleDetect} 
                disabled={isProcessing}
                className="btn btn-primary w-full"
                style={{ background: 'linear-gradient(to right, var(--secondary), var(--primary))', border: 'none' }}
              >
                {isProcessing ? (
                  <>
                    <Loader size={20} className="animate-pulse" />
                    Processing Video Sequence...
                  </>
                ) : (
                  <>
                    <Zap size={20} />
                    Initiate Video Analysis
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <div className="output-section card glass">
          <h3 className="mb-4">Video Output</h3>
          <div 
            className="preview-container flex items-center justify-center relative"
            style={{ 
              minHeight: '300px', 
              background: 'rgba(0,0,0,0.3)', 
              borderRadius: '0.5rem',
              overflow: 'hidden' 
            }}
          >
            {!previewUrl ? (
              <p className="text-muted italic">Awaiting video stream.</p>
            ) : (
              <video 
                src={result && result.processedVideoUrl ? result.processedVideoUrl : previewUrl} 
                controls 
                style={{ 
                  width: '100%', 
                  maxHeight: '400px',
                  opacity: isProcessing ? 0.3 : 1
                }} 
              />
            )}
            
            {isProcessing && (
              <div className="absolute inset-0 flex items-center justify-center flex-col" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <div className="animate-pulse mb-4">
                  <Video size={48} className="text-secondary" />
                </div>
                <p className="text-white font-bold tracking-widest uppercase">Processing Frames M-N</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {result && (
        <div className="mt-8 card glass animate-fade-in">
          <h3 className="text-gradient mb-4">Video Analysis Summary</h3>
          <div className="flex gap-4 flex-wrap">
            <div className="stat-box" style={{ flex: 1, minWidth: '150px', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '0.5rem' }}>
              <p className="text-muted text-sm mb-1">Total Frames Evaluated</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.summary?.total_frames ?? '-'}</p>
            </div>
            <div className="stat-box" style={{ flex: 1, minWidth: '150px', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '0.5rem' }}>
              <p className="text-muted text-sm mb-1">Total Detections</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.summary?.total_detections ?? '-'}</p>
            </div>
            <div className="stat-box" style={{ flex: 2, minWidth: '200px', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '0.5rem' }}>
              <p className="text-muted text-sm mb-1">Detected Classes</p>
              <div className="flex gap-2 flex-wrap mt-2">
                {(result.summary?.detected_classes || []).map((obj, i) => (
                  <span key={i} className="badge">{obj}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoDetection;
