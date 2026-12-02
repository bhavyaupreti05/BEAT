import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Heart, Activity, History, AlertCircle, ArrowLeft, BarChart2 } from 'lucide-react';
import DisclaimerBanner from './components/DisclaimerBanner';
import PredictionForm from './components/PredictionForm';
import RiskMeter from './components/RiskMeter';
import ContributingFactors from './components/ContributingFactors';
import HistoryView from './components/HistoryView';

const BACKEND_URL = 'http://localhost:5000/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('form'); // 'form' | 'result' | 'history' | 'about'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentResult, setCurrentResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await axios.get(`${BACKEND_URL}/history`);
      if (res.data && res.data.history) {
        setHistory(res.data.history);
      }
    } catch (err) {
      console.warn('Failed to fetch history:', err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handlePredictSubmit = async (formData) => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${BACKEND_URL}/predict`, formData);
      if (res.data && res.data.data) {
        setCurrentResult(res.data.data);
        setActiveTab('result');
        fetchHistory(); // Refresh history list
      } else {
        throw new Error('Unexpected response structure from backend');
      }
    } catch (err) {
      console.error('Prediction submission failed:', err);
      const msg = err.response?.data?.details
        ? (Array.isArray(err.response.data.details) ? err.response.data.details.join(', ') : JSON.stringify(err.response.data.details))
        : (err.response?.data?.message || err.message || 'Error communicating with server');
      setError(`Evaluation Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Persistent Educational Disclaimer */}
      <DisclaimerBanner />

      {/* Main Navigation Header */}
      <header style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '0.875rem 2rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: '#fee2e2',
              color: '#dc2626',
              padding: '8px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Heart size={24} fill="#dc2626" />
            </div>
            <div>
              <h1 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em' }}>
                CardioPredict AI
              </h1>
              <p style={{ fontSize: '0.75rem', color: '#64748b' }}>
                BTech Final Year Project • Heart Disease Risk Prediction System
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className={`btn-secondary ${activeTab === 'form' ? 'active' : ''}`}
              style={{
                backgroundColor: activeTab === 'form' ? '#2563eb' : '#fff',
                color: activeTab === 'form' ? '#fff' : '#475569',
                borderColor: activeTab === 'form' ? '#2563eb' : '#cbd5e1'
              }}
              onClick={() => setActiveTab('form')}
            >
              <Activity size={16} style={{ marginRight: '4px', display: 'inline' }} />
              Evaluate Patient
            </button>

            {currentResult && (
              <button
                className={`btn-secondary ${activeTab === 'result' ? 'active' : ''}`}
                style={{
                  backgroundColor: activeTab === 'result' ? '#2563eb' : '#fff',
                  color: activeTab === 'result' ? '#fff' : '#475569',
                  borderColor: activeTab === 'result' ? '#2563eb' : '#cbd5e1'
                }}
                onClick={() => setActiveTab('result')}
              >
                Latest Result
              </button>
            )}

            <button
              className={`btn-secondary ${activeTab === 'history' ? 'active' : ''}`}
              style={{
                backgroundColor: activeTab === 'history' ? '#2563eb' : '#fff',
                color: activeTab === 'history' ? '#fff' : '#475569',
                borderColor: activeTab === 'history' ? '#2563eb' : '#cbd5e1'
              }}
              onClick={() => {
                setActiveTab('history');
                fetchHistory();
              }}
            >
              <History size={16} style={{ marginRight: '4px', display: 'inline' }} />
              Assessment History ({history.length})
            </button>

            <button
              className={`btn-secondary ${activeTab === 'about' ? 'active' : ''}`}
              style={{
                backgroundColor: activeTab === 'about' ? '#2563eb' : '#fff',
                color: activeTab === 'about' ? '#fff' : '#475569',
                borderColor: activeTab === 'about' ? '#2563eb' : '#cbd5e1'
              }}
              onClick={() => setActiveTab('about')}
            >
              <BarChart2 size={16} style={{ marginRight: '4px', display: 'inline' }} />
              Model Architecture & Metrics
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main style={{ flex: 1, maxWidth: '1200px', width: '100%', margin: '1.5rem auto', padding: '0 1.25rem' }}>
        {/* Error Alert Banner */}
        {error && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertCircle size={20} />
            <div style={{ flex: 1 }}>{error}</div>
            <button
              onClick={() => setError(null)}
              style={{ background: 'transparent', border: 'none', color: '#991b1b', fontWeight: 'bold' }}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* View: Intake Form */}
        {activeTab === 'form' && (
          <PredictionForm onSubmit={handlePredictSubmit} loading={loading} />
        )}

        {/* View: Prediction Result */}
        {activeTab === 'result' && currentResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                className="btn-secondary"
                onClick={() => setActiveTab('form')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <ArrowLeft size={16} />
                <span>Assess Another Patient</span>
              </button>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                Assessment ID: #{String(currentResult.id).slice(-6)}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {/* Left Column: Animated Risk Meter */}
              <RiskMeter
                probability={currentResult.risk_probability}
                riskLevel={currentResult.risk_level}
                label={currentResult.prediction_label}
              />

              {/* Right Column: SHAP Top Contributing Factors */}
              <ContributingFactors
                factors={currentResult.top_contributing_factors}
              />
            </div>

            {/* Input Summary Snapshot */}
            {currentResult.patientData && (
              <div className="card" style={{ marginTop: '0.5rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#334155', marginBottom: '0.75rem' }}>
                  Evaluated Clinical Profile Summary
                </h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '0.75rem',
                  fontSize: '0.85rem'
                }}>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Age / Sex</span>
                    <strong>{currentResult.patientData.Age} yrs, {currentResult.patientData.Sex === 'M' ? 'Male' : 'Female'}</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Chest Pain</span>
                    <strong>{currentResult.patientData.ChestPainType}</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Resting BP</span>
                    <strong>{currentResult.patientData.RestingBP} mm Hg</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Cholesterol</span>
                    <strong>{currentResult.patientData.Cholesterol ? `${currentResult.patientData.Cholesterol} mg/dL` : 'Unmeasured (Imputed)'}</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Max HR</span>
                    <strong>{currentResult.patientData.MaxHR} bpm</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>ST Slope</span>
                    <strong>{currentResult.patientData.ST_Slope}</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>ST Depression</span>
                    <strong>{currentResult.patientData.Oldpeak} mm</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: '6px' }}>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Ex. Angina</span>
                    <strong>{currentResult.patientData.ExerciseAngina === 'Y' ? 'Yes' : 'No'}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* View: History */}
        {activeTab === 'history' && (
          <HistoryView
            history={history}
            loading={historyLoading}
            onRefresh={fetchHistory}
          />
        )}

        {/* View: Model Card & Project Metrics */}
        {activeTab === 'about' && (
          <div className="card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', marginBottom: '0.5rem' }}>
              System Architecture & Evaluated Metrics
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
              Final BTech Project validation numbers computed on unseen 20% holdout test dataset (N=184).
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Test Accuracy</span>
                <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#2563eb' }}>88.59%</div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>163/184 correct</span>
              </div>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Disease Recall (Sensitivity)</span>
                <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#16a34a' }}>93.14%</div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>95/102 patients detected</span>
              </div>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>ROC-AUC Score</span>
                <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#7c3aed' }}>0.9244</div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Discriminative capacity</span>
              </div>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>F1-Score</span>
                <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#0f172a' }}>90.05%</div>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Harmonic mean</span>
              </div>
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#334155', marginBottom: '0.5rem' }}>
              Microservices Pipeline
            </h3>
            <ul style={{ paddingLeft: '1.25rem', fontSize: '0.875rem', color: '#475569', lineHeight: 1.7 }}>
              <li><strong>ML Engine (FastAPI)</strong>: Python 3.12, scikit-learn Pipeline (median imputation + scaling + OneHotEncoder), tuned XGBoost classifier, SHAP TreeExplainer.</li>
              <li><strong>Backend (Express)</strong>: Node.js gateway with payload validation, resilient MongoDB persistence, and history aggregation.</li>
              <li><strong>Frontend (React + Vite)</strong>: Interactive clinical intake UI, dynamic gauge visualizer, and local factor explanations.</li>
            </ul>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        backgroundColor: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        padding: '1.25rem',
        textAlign: 'center',
        fontSize: '0.8rem',
        color: '#64748b',
        marginTop: 'auto'
      }}>
        CardioPredict AI System • BTech Final Year Project • Educational Demonstration Only (Not Clinical Advice)
      </footer>
    </div>
  );
}
