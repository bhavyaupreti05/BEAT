import React from 'react';
import { History, RefreshCw, AlertTriangle } from 'lucide-react';

export default function HistoryView({ history = [], loading, onRefresh }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <History size={22} color="#2563eb" />
            Historical Patient Assessments
          </h2>
          <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
            Audit log of previously evaluated patient records stored via Express & MongoDB.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={onRefresh}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <RefreshCw size={14} className={loading ? 'pulse' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {history.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
          <AlertTriangle size={32} color="#cbd5e1" style={{ marginBottom: '0.75rem' }} />
          <p style={{ fontWeight: '500' }}>No patient evaluations recorded yet.</p>
          <p style={{ fontSize: '0.825rem' }}>Submit an assessment from the "Evaluate Patient" tab to populate history.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '0.75rem 0.5rem' }}>Date/Time</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Patient Profile</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Chest Pain</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Vitals (BP/HR)</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>ECG / ST Slope</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Risk Score</th>
                <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item, idx) => {
                const p = item.patientData || {};
                const res = item.predictionResult || {};
                const prob = res.risk_probability !== undefined ? Math.round(res.risk_probability * 100) : '--';
                const riskLevel = res.risk_level || (res.prediction_label === 1 ? 'High Risk' : 'Low Risk');
                const isHigh = res.risk_probability >= 0.65 || res.prediction_label === 1;
                const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Recent';

                return (
                  <tr key={item._id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.75rem 0.5rem', color: '#64748b', fontSize: '0.8rem' }}>
                      {dateStr}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: '600' }}>
                      {p.Age || '--'} yrs, {p.Sex === 'M' ? 'Male' : 'Female'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      {p.ChestPainType || '--'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      {p.RestingBP || '--'} / {p.MaxHR || '--'} bpm
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      {p.RestingECG || 'Normal'} / {p.ST_Slope || 'Up'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>
                      {prob}%
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span className={`badge ${isHigh ? 'badge-high' : 'badge-low'}`}>
                        {riskLevel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
