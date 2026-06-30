import React from 'react';
import { Network, Database, Layers, Zap, CheckCircle2 } from 'lucide-react';

const About = () => {
  return (
    <div className="animate-fade-in" style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '4rem' }}>
      <header className="mb-12 text-center">
        <h1 className="text-gradient mb-4" style={{ fontSize: '2.5rem' }}>About The Project</h1>
        <p className="text-muted" style={{ fontSize: '1.1rem' }}>Multi-Object Detection: A Computer Vision Approach for Efficient Object Localization and Recognition</p>
      </header>

      <section className="mt-8">
        <div className="card glass mb-8">
          <h2 className="flex items-center gap-3 mb-4 text-primary">
            <Zap size={24} /> Problem Statement
          </h2>
          <p className="text-muted leading-relaxed" style={{ lineHeight: '1.7' }}>
            In modern computer vision, accurately identifying and localizing multiple distinct objects within entirely complex and cluttered visual environments 
            remains a challenging task. Traditional approaches often suffer from high latency, making them unsuitable for real-time applications, or they lack the 
            robustness needed to detect varying object scales reliably. This project addresses the critical need for a high-efficiency algorithmic pipeline 
            that provides instant, reliable localization capable of serving demanding, real-world deployment scenarios.
          </p>
        </div>

        <div className="card glass mb-8">
          <h2 className="flex items-center gap-3 mb-4 text-secondary">
            <TargetIcon /> Project Objective
          </h2>
          <p className="text-muted leading-relaxed" style={{ lineHeight: '1.7' }}>
            The primary objective is to engineer a robust, real-time object detection application integrating state-of-the-art YOLOv8 architecture 
            with a high-performance FastAPI Python backend. This frontend serves as a premium, intuitive control surface allowing users to seamlessly interact 
            with the underlying AI model through various mediums: static images, dynamic video sequences, and live hardware camera feeds. The ultimate goal 
            is achieving an optimal balance between maximal detection accuracy and minimal processing delay.
          </p>
        </div>
      </section>

      <div className="grid mt-8" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card glass">
           <h3 className="mb-6 flex items-center gap-2 border-b pb-4" style={{ borderColor: 'var(--card-border)' }}>
             <Layers className="text-accent" /> Deep Tech Stack
           </h3>
           <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
             {[
               { tech: 'React', context: 'Frontend UI framework' },
               { tech: 'YOLOv8', context: 'State-of-the-art CNN architecture' },
               { tech: 'Python', context: 'Core analytical logic' },
               { tech: 'FastAPI', context: 'High-throughput async backend' },
               { tech: 'OpenCV', context: 'Matrix operations & stream manipulation' }
             ].map((item, idx) => (
               <li key={idx} className="mb-4 flex items-start gap-3">
                 <CheckCircle2 size={18} className="text-accent mt-1 flex-shrink-0" />
                 <div>
                   <strong style={{ display: 'block' }}>{item.tech}</strong>
                   <span className="text-muted text-sm">{item.context}</span>
                 </div>
               </li>
             ))}
           </ul>
        </div>

        <div className="card glass">
           <h3 className="mb-6 flex items-center gap-2 border-b pb-4" style={{ borderColor: 'var(--card-border)' }}>
             <Network className="text-primary" /> Core Use Cases
           </h3>
           <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
             {[
               { title: 'Advanced Surveillance', desc: 'Continuous monitoring for anomalous activity.' },
               { title: 'Smart City Traffic', desc: 'Real-time vehicle counting and flow analysis.' },
               { title: 'Automated Security Systems', desc: 'Perimeter defense and intrusion detection.' },
               { title: 'Quality Assurance', desc: 'Industrial defect detection down pipelines.' }
             ].map((item, idx) => (
               <li key={idx} className="mb-4 flex flex-col">
                 <strong className="text-primary mb-1">&#x2022; {item.title}</strong>
                 <span className="text-muted text-sm pl-4">{item.desc}</span>
               </li>
             ))}
           </ul>
        </div>
      </div>
    </div>
  );
};

// Helper target icon since we didn't import Target above
const TargetIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);

export default About;
