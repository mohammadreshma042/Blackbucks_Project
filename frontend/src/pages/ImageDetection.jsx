import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, Image as ImageIcon, Loader, Scan } from 'lucide-react';
import { detectImage } from '../services/api';
import DetectionResults from '../components/DetectionResults';

const ImageDetection = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  /** Monotonically increased so only the latest /detect-image response is applied */
  const detectionRequestIdRef = useRef(0);

  /** Revoke blob URL when preview changes or on unmount to avoid leaks and stale previews */
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const applyNewImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    /** Invalidate any in-flight detection so stale responses do not apply */
    detectionRequestIdRef.current += 1;
    setIsProcessing(false);
    setSelectedImage(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setResult(null);
    setError(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) applyNewImageFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) applyNewImageFile(file);
  };

  const handleDetect = async () => {
    if (!selectedImage) return;

    const requestId = ++detectionRequestIdRef.current;

    setIsProcessing(true);
    setError(null);
    setResult(null);

    try {
      const response = await detectImage(selectedImage);

      if (requestId !== detectionRequestIdRef.current) return;

      const detections = Array.isArray(response.detections)
        ? response.detections.map((d) => ({ ...d }))
        : [];

      setResult({
        ...response,
        detections,
        timestamp: new Date().toISOString(),
        resultId: `${Date.now()}-${requestId}`,
      });
    } catch (err) {
      if (requestId !== detectionRequestIdRef.current) return;
      console.error('Detection failed:', err);
      setError(err.message || 'Image detection failed. Please try again.');
    } finally {
      if (requestId === detectionRequestIdRef.current) {
        setIsProcessing(false);
      }
    }
  };

  const openFilePicker = () => {
    resetFileInput();
    fileInputRef.current?.click();
  };

  const outputImageSrc = result?.processedImageUrl ?? null;
  const showInputPreview = Boolean(previewUrl);

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <header className="mb-8 text-center">
        <h1 className="text-gradient">Image Detection Engine</h1>
        <p className="text-muted">Upload an image to deploy YOLOv8 analysis for instant object localization.</p>
      </header>

      {error && (
        <div className="card glass mb-6" style={{ padding: '0.75rem 1rem', borderLeft: '4px solid var(--danger)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
        </div>
      )}

      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        {/* Upload Section */}
        <div className="upload-section card glass">
          <h3 className="mb-4 flex items-center gap-2">
            <ImageIcon className="text-primary" /> Input Source
          </h3>
          
          <div 
            className="dropzone"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={openFilePicker}
            style={{
              border: '2px dashed var(--card-border)',
              borderRadius: '0.75rem',
              padding: '3rem 2rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'rgba(0,0,0,0.2)',
              transition: 'all var(--transition-fast)'
            }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--card-border)'}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageChange} 
              accept="image/*" 
              style={{ display: 'none' }} 
            />
            <UploadCloud size={48} className="text-muted mx-auto mb-4" />
            <p>Drag & drop an image here, or <strong>click to browse</strong></p>
            <p className="text-muted mt-2" style={{ fontSize: '0.85rem' }}>Supports JPG, PNG, WEBP (Max 10MB)</p>
          </div>

          {previewUrl && (
            <div className="mt-6 text-center">
              <button 
                onClick={handleDetect} 
                disabled={isProcessing}
                className="btn btn-primary w-full"
              >
                {isProcessing ? (
                  <>
                    <Loader size={20} className="animate-pulse" />
                    Processing with YOLOv8...
                  </>
                ) : (
                  <>
                    <Scan size={20} />
                    Execute Detection
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Preview & Output: input vs backend output (separate so cache/state never mix) */}
        <div className="output-section card glass">
          <h3 className="mb-4">Preview & Output</h3>
          <div 
            className="preview-container"
            style={{ position: 'relative', minHeight: '300px', display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            {!showInputPreview ? (
              <p className="text-muted italic text-center">No input matrix provided.</p>
            ) : (
              <>
                <div>
                  <p className="text-muted text-sm mb-2">Uploaded input</p>
                  <div 
                    className="flex items-center justify-center relative"
                    style={{ 
                      background: 'rgba(0,0,0,0.3)', 
                      borderRadius: '0.5rem',
                      overflow: 'hidden',
                      minHeight: '180px'
                    }}
                  >
                    <img 
                      src={previewUrl} 
                      alt="Uploaded input" 
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '280px', 
                        objectFit: 'contain',
                        filter: isProcessing ? 'blur(2px) grayscale(40%)' : 'none',
                        transition: 'filter 0.3s'
                      }} 
                    />
                  </div>
                </div>

                <div>
                  <p className="text-muted text-sm mb-2">Processed output (YOLOv8)</p>
                  <div 
                    className="flex items-center justify-center relative"
                    style={{ 
                      background: 'rgba(0,0,0,0.3)', 
                      borderRadius: '0.5rem',
                      overflow: 'hidden',
                      minHeight: '180px'
                    }}
                  >
                    {!outputImageSrc && !isProcessing && (
                      <p className="text-muted italic">Run detection to see annotated output.</p>
                    )}
                    {outputImageSrc && (
                      <img 
                        key={outputImageSrc}
                        src={outputImageSrc} 
                        alt="Processed output" 
                        style={{ 
                          maxWidth: '100%', 
                          maxHeight: '280px', 
                          objectFit: 'contain',
                          filter: isProcessing ? 'blur(4px) grayscale(50%)' : 'none',
                          transition: 'filter 0.3s'
                        }} 
                      />
                    )}
                  </div>
                </div>
              </>
            )}
            
            {isProcessing && (
              <div className="absolute inset-0 flex items-center justify-center flex-col" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <div className="animate-pulse mb-4">
                  <Scan size={48} className="text-primary" />
                </div>
                <p className="text-white font-bold tracking-widest uppercase">Analyzing Frame</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {result && (
        <DetectionResults 
          key={result.resultId} 
          results={result.detections} 
          timestamp={result.timestamp} 
        />
      )}
    </div>
  );
};

export default ImageDetection;
