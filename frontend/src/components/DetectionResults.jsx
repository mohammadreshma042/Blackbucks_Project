import React from 'react';
import { Layers, Target, Clock, Activity } from 'lucide-react';

const DetectionResults = ({ results, timestamp }) => {
  if (!results || results.length === 0) return null;

  const totalObjects = results.length;
  const uniqueClasses = [...new Set(results.map(r => r.class_name))];
  const avgConfidence = (results.reduce((acc, curr) => acc + curr.confidence, 0) / totalObjects) * 100;

  return (
    <div className="detection-dashboard animate-fade-in mt-8">
      <h3 className="mb-4 text-gradient">Detection Dashboard</h3>
      
      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '1rem' }}>
        
        {/* Total Objects Card */}
        <div className="card glass flex items-center gap-4" style={{ minWidth: 0 }}>
          <div className="icon-wrapper" style={{ padding: '0.75rem', borderRadius: '0.5rem', flexShrink: 0, background: 'rgba(59,130,246,0.1)' }}>
            <Layers size={24} className="text-primary" />
          </div>
          <div style={{ minWidth: 0 }}>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>Total Objects</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{totalObjects}</p>
          </div>
        </div>

        {/* Classes Detected Card */}
        <div className="card glass flex items-center gap-4" style={{ minWidth: 0 }}>
          <div className="icon-wrapper" style={{ padding: '0.75rem', borderRadius: '0.5rem', flexShrink: 0, background: 'rgba(139,92,246,0.1)' }}>
            <Target size={24} className="text-secondary" />
          </div>
          <div style={{ minWidth: 0, width: '100%' }}>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>Classes Detected</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{uniqueClasses.length}</p>
            <p className="text-muted" style={{ fontSize: '0.75rem', wordBreak: 'break-word', whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{uniqueClasses.join(', ')}</p>
          </div>
        </div>

        {/* Avg Confidence Card */}
        <div className="card glass flex items-center gap-4" style={{ minWidth: 0 }}>
          <div className="icon-wrapper" style={{ padding: '0.75rem', borderRadius: '0.5rem', flexShrink: 0, background: 'rgba(45,212,191,0.1)' }}>
            <Activity size={24} className="text-accent" />
          </div>
          <div style={{ minWidth: 0 }}>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>Avg Confidence</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{avgConfidence.toFixed(1)}%</p>
          </div>
        </div>

        {/* Timestamp Card */}
        <div className="card glass flex items-center gap-4" style={{ minWidth: 0 }}>
          <div className="icon-wrapper" style={{ padding: '0.75rem', borderRadius: '0.5rem', flexShrink: 0, background: 'rgba(239,68,68,0.1)' }}>
            <Clock size={24} className="text-danger" />
          </div>
          <div style={{ minWidth: 0 }}>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>Session Time</p>
            <p style={{ fontSize: '1rem', fontWeight: 'bold' }}>{new Date(timestamp).toLocaleTimeString()}</p>
          </div>
        </div>

      </div>

      <div className="mt-8 card glass">
        <h4 className="mb-4">Detailed Detections</h4>
        <div className="table-wrapper" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '0.75rem' }}>Object Class</th>
                <th style={{ padding: '0.75rem' }}>Confidence Level</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem', textTransform: 'capitalize' }}>
                    <span className="badge">{result.class_name}</span>
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    <div className="flex items-center gap-2">
                       <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${result.confidence * 100}%`, height: '100%', background: 'linear-gradient(to right, var(--primary), var(--secondary))' }}></div>
                       </div>
                       <span style={{ fontSize: '0.85rem' }}>{(result.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DetectionResults;
