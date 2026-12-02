import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function DisclaimerBanner() {
  return (
    <div style={{
      backgroundColor: '#fef3c7',
      borderBottom: '1px solid #fde68a',
      color: '#92400e',
      padding: '0.625rem 1.25rem',
      fontSize: '0.875rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem',
      fontWeight: 500,
      textAlign: 'center'
    }}>
      <AlertTriangle size={18} color="#b45309" />
      <span>
        <strong>Educational project, not a medical diagnosis.</strong> This system is developed for academic demonstration purposes (BTech final year project). Consult qualified healthcare providers for medical advice.
      </span>
    </div>
  );
}
