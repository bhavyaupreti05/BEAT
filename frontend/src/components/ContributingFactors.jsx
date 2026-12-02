import React from 'react';
import { TrendingUp, TrendingDown, Info } from 'lucide-react';

export default function ContributingFactors({ factors = [] }) {
  if (!factors || factors.length === 0) {
    return null;
  }

  return (
    <div style={{
      background: '#fff',
      borderRadius: '16px',
      border: '1px solid #e2e8f0',
      padding: '1.5rem',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <Info size={20} color="#2563eb" />
        <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1e293b' }}>
          Top Clinical Risk Drivers (SHAP Explainability)
        </h3>
      </div>
      <p style={{ fontSize: '0.825rem', color: '#64748b', marginBottom: '1.25rem' }}>
        Local feature attributions derived from TreeSHAP indicate which physiological indicators most influenced this specific assessment.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {factors.map((factor, index) => {
          const isRisk = factor.shap_value > 0;
          return (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.875rem',
                padding: '1rem',
                borderRadius: '10px',
                border: '1px solid',
                borderColor: isRisk ? '#fecaca' : '#bbf7d0',
                backgroundColor: isRisk ? '#fff5f5' : '#f0fdf4'
              }}
            >
              <div style={{
                marginTop: '2px',
                padding: '6px',
                borderRadius: '8px',
                backgroundColor: isRisk ? '#fee2e2' : '#dcfce7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {isRisk ? (
                  <TrendingUp size={20} color="#dc2626" />
                ) : (
                  <TrendingDown size={20} color="#16a34a" />
                )}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: '700', fontSize: '0.95rem', color: '#1e293b' }}>
                    {factor.feature}
                  </span>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px',
                    backgroundColor: isRisk ? '#fecaca' : '#bbf7d0',
                    color: isRisk ? '#991b1b' : '#166534'
                  }}>
                    {isRisk ? 'Elevates Risk' : 'Protective'} ({factor.shap_value > 0 ? `+${factor.shap_value}` : factor.shap_value})
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.4 }}>
                  {factor.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
