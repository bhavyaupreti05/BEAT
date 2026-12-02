import React from 'react';
import { ShieldCheck, AlertCircle, AlertOctagon } from 'lucide-react';

export default function RiskMeter({ probability = 0, riskLevel = "Low Risk", label = 0 }) {
  const percentage = Math.round(probability * 100);

  // Determine theme colors based on risk
  let color = "#10b981"; // green
  let bgColor = "#d1fae5";
  let textColor = "#065f46";
  let icon = <ShieldCheck size={28} color="#10b981" />;

  if (probability >= 0.65) {
    color = "#ef4444"; // red
    bgColor = "#fee2e2";
    textColor = "#991b1b";
    icon = <AlertOctagon size={28} color="#ef4444" />;
  } else if (probability >= 0.35) {
    color = "#f59e0b"; // amber
    bgColor = "#fef3c7";
    textColor = "#92400e";
    icon = <AlertCircle size={28} color="#f59e0b" />;
  }

  // SVG Gauge calculations
  const strokeWidth = 14;
  const radius = 80;
  const circumference = Math.PI * radius; // Semi-circle
  const strokeDashoffset = circumference - (probability * circumference);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
      background: '#fff',
      borderRadius: '16px',
      border: '1px solid #e2e8f0',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
    }}>
      <div style={{ position: 'relative', width: '220px', height: '130px', display: 'flex', justifyContent: 'center' }}>
        <svg width="220" height="130" viewBox="0 0 200 120">
          {/* Background Arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {/* Colored Value Arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease' }}
          />
        </svg>

        <div style={{
          position: 'absolute',
          bottom: '10px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '2.5rem', fontWeight: '800', color: '#1e293b', lineHeight: 1 }}>
            {percentage}%
          </span>
          <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Cardiac Risk Probability
          </span>
        </div>
      </div>

      <div style={{
        marginTop: '0.75rem',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem 1.25rem',
        backgroundColor: bgColor,
        color: textColor,
        borderRadius: '9999px',
        fontWeight: '700',
        fontSize: '0.95rem'
      }}>
        {icon}
        <span>{riskLevel}</span>
      </div>

      <p style={{
        marginTop: '0.75rem',
        fontSize: '0.825rem',
        color: '#64748b',
        textAlign: 'center',
        maxWidth: '300px'
      }}>
        {label === 1
          ? "Predicted high likelihood of cardiovascular disease pattern based on stress test metrics."
          : "Clinical profile demonstrates lower risk characteristics consistent with negative cardiac findings."}
      </p>
    </div>
  );
}
