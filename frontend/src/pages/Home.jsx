import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ImageIcon, Video, Camera, Cpu, Zap, Shield, Scan } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="home-container animate-fade-in">
      {/* Hero Section */}
      <section className="hero-section text-center" style={{ padding: '4rem 1rem' }}>
        <div className="hero-badge badge mb-8 mx-auto w-max" style={{ margin: '0 auto 2rem' }}>
          <Zap size={14} className="mr-2" />
          <span>v8.0 Powered Detection Engine</span>
        </div>

        <h1 className="text-gradient" style={{ fontSize: '3rem', maxWidth: '900px', margin: '0 auto 1.5rem', lineHeight: '1.2' }}>
          Multi-Object Detection: A Computer Vision Approach for Efficient Object Localization and Recognition
        </h1>

        <p className="subtitle text-muted" style={{ fontSize: '1.25rem', maxWidth: '700px', margin: '0 auto 3rem' }}>
          Real-time object detection using Python and YOLOv8
        </p>

        <div className="flex justify-center gap-6 flex-wrap mt-8">
          <button onClick={() => navigate('/image-detection')} className="btn btn-primary" style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
            <ImageIcon size={20} />
            Upload Image
          </button>

          <button onClick={() => navigate('/video-detection')} className="btn btn-secondary" style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
            <Video size={20} />
            Upload Video
          </button>

          <button onClick={() => navigate('/webcam-detection')} className="btn btn-secondary" style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
            <Camera size={20} />
            Use Webcam
          </button>
        </div>
      </section>

      {/* Features Overview */}
      <section className="features-section mt-8" style={{ padding: '4rem 0' }}>
        <h2 className="text-center mb-8">Project Overview</h2>
        <div className="flex gap-6 justify-center" style={{ flexWrap: 'wrap' }}>

          <div className="card glass text-center" style={{ flex: '1', minWidth: '300px', maxWidth: '380px' }}>
            <div className="icon-wrapper mb-4" style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: 'rgba(59,130,246,0.1)', color: 'var(--primary)' }}>
              <Cpu size={32} />
            </div>
            <h3>High Efficiency</h3>
            <p className="text-muted">Utilizing State-of-the-Art YOLOv8 models to achieve high frame rates and precise localization with minimal latency.</p>
          </div>

          <div className="card glass text-center" style={{ flex: '1', minWidth: '300px', maxWidth: '380px' }}>
            <div className="icon-wrapper mb-4" style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: 'rgba(139,92,246,0.1)', color: 'var(--secondary)' }}>
              <Scan size={32} />
            </div>
            <h3>80+ Object Classes</h3>
            <p className="text-muted">Pre-trained on COCO dataset, capable of detecting and recognizing a vast array of common objects in diverse environments.</p>
          </div>

          <div className="card glass text-center" style={{ flex: '1', minWidth: '300px', maxWidth: '380px' }}>
            <div className="icon-wrapper mb-4" style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: 'rgba(45,212,191,0.1)', color: 'var(--accent)' }}>
              <Shield size={32} />
            </div>
            <h3>Versatile Applications</h3>
            <p className="text-muted">Designed for practical deployment in surveillance, smart city traffic monitoring, and advanced security systems.</p>
          </div>

        </div>
      </section>
    </div>
  );
};

export default Home;