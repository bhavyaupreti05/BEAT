import React, { useState } from 'react';
import { Activity, Sparkles, Send, RotateCcw } from 'lucide-react';

const PRESETS = {
  highRisk: {
    Age: 63,
    Sex: 'M',
    ChestPainType: 'ASY',
    RestingBP: 165,
    Cholesterol: 285,
    FastingBS: 1,
    RestingECG: 'ST',
    MaxHR: 108,
    ExerciseAngina: 'Y',
    Oldpeak: 2.8,
    ST_Slope: 'Flat'
  },
  lowRisk: {
    Age: 35,
    Sex: 'F',
    ChestPainType: 'ATA',
    RestingBP: 118,
    Cholesterol: 195,
    FastingBS: 0,
    RestingECG: 'Normal',
    MaxHR: 172,
    ExerciseAngina: 'N',
    Oldpeak: 0.0,
    ST_Slope: 'Up'
  },
  unmeasuredCholesterol: {
    Age: 52,
    Sex: 'M',
    ChestPainType: 'NAP',
    RestingBP: 135,
    Cholesterol: '', // Missing
    FastingBS: 0,
    RestingECG: 'Normal',
    MaxHR: 145,
    ExerciseAngina: 'N',
    Oldpeak: 0.6,
    ST_Slope: 'Flat'
  }
};

export default function PredictionForm({ onSubmit, loading }) {
  const [formData, setFormData] = useState({
    Age: 54,
    Sex: 'M',
    ChestPainType: 'ASY',
    RestingBP: 130,
    Cholesterol: 240,
    FastingBS: 0,
    RestingECG: 'Normal',
    MaxHR: 140,
    ExerciseAngina: 'Y',
    Oldpeak: 1.5,
    ST_Slope: 'Flat'
  });

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : parseFloat(value)) : value
    }));
  };

  const applyPreset = (presetKey) => {
    setFormData(PRESETS[presetKey]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={22} color="#2563eb" />
            Patient Clinical Evaluation Intake
          </h2>
          <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
            Enter non-invasive exercise stress test findings and clinical history.
          </p>
        </div>

        {/* Quick Demo Presets */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => applyPreset('highRisk')}
            title="Load high risk cardiac sample"
          >
            <Sparkles size={14} style={{ marginRight: '4px', display: 'inline' }} />
            High Risk Sample
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => applyPreset('lowRisk')}
            title="Load low risk healthy sample"
          >
            Healthy Sample
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => applyPreset('unmeasuredCholesterol')}
            title="Test missing cholesterol imputation"
          >
            Missing Lipid Sample
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          {/* Age */}
          <div className="form-group">
            <label htmlFor="Age">
              Patient Age
              <span className="form-hint">(18 - 120 yrs)</span>
            </label>
            <input
              type="number"
              id="Age"
              name="Age"
              min="18"
              max="120"
              required
              className="form-control"
              value={formData.Age}
              onChange={handleChange}
            />
          </div>

          {/* Biological Sex */}
          <div className="form-group">
            <label htmlFor="Sex">Biological Sex</label>
            <select
              id="Sex"
              name="Sex"
              className="form-control"
              value={formData.Sex}
              onChange={handleChange}
              required
            >
              <option value="M">Male (M)</option>
              <option value="F">Female (F)</option>
            </select>
          </div>

          {/* Chest Pain Type */}
          <div className="form-group">
            <label htmlFor="ChestPainType">Chest Pain Type</label>
            <select
              id="ChestPainType"
              name="ChestPainType"
              className="form-control"
              value={formData.ChestPainType}
              onChange={handleChange}
              required
            >
              <option value="ASY">ASY: Asymptomatic (Silent Ischemia)</option>
              <option value="NAP">NAP: Non-Anginal Pain</option>
              <option value="ATA">ATA: Atypical Angina</option>
              <option value="TA">TA: Typical Angina</option>
            </select>
          </div>

          {/* Resting Blood Pressure */}
          <div className="form-group">
            <label htmlFor="RestingBP">
              Resting BP
              <span className="form-hint">(50 - 250 mm Hg)</span>
            </label>
            <input
              type="number"
              id="RestingBP"
              name="RestingBP"
              min="50"
              max="250"
              required
              className="form-control"
              value={formData.RestingBP}
              onChange={handleChange}
            />
          </div>

          {/* Serum Cholesterol */}
          <div className="form-group">
            <label htmlFor="Cholesterol">
              Serum Cholesterol
              <span className="form-hint">Optional / 0-650 mg/dL</span>
            </label>
            <input
              type="number"
              id="Cholesterol"
              name="Cholesterol"
              min="0"
              max="650"
              placeholder="Leave blank or 0 if unmeasured"
              className="form-control"
              value={formData.Cholesterol}
              onChange={handleChange}
            />
          </div>

          {/* Fasting Blood Sugar */}
          <div className="form-group">
            <label htmlFor="FastingBS">Fasting Blood Sugar</label>
            <select
              id="FastingBS"
              name="FastingBS"
              className="form-control"
              value={formData.FastingBS}
              onChange={(e) => setFormData(prev => ({ ...prev, FastingBS: parseInt(e.target.value) }))}
              required
            >
              <option value="0">Normal (≤ 120 mg/dl)</option>
              <option value="1">Elevated (&gt; 120 mg/dl - Diabetic Indicator)</option>
            </select>
          </div>

          {/* Resting ECG */}
          <div className="form-group">
            <label htmlFor="RestingECG">Resting ECG Results</label>
            <select
              id="RestingECG"
              name="RestingECG"
              className="form-control"
              value={formData.RestingECG}
              onChange={handleChange}
              required
            >
              <option value="Normal">Normal</option>
              <option value="LVH">LVH: Left Ventricular Hypertrophy</option>
              <option value="ST">ST: ST-T Wave Abnormality</option>
            </select>
          </div>

          {/* Maximum Heart Rate */}
          <div className="form-group">
            <label htmlFor="MaxHR">
              Max Exercise HR
              <span className="form-hint">(50 - 230 bpm)</span>
            </label>
            <input
              type="number"
              id="MaxHR"
              name="MaxHR"
              min="50"
              max="230"
              required
              className="form-control"
              value={formData.MaxHR}
              onChange={handleChange}
            />
          </div>

          {/* Exercise Angina */}
          <div className="form-group">
            <label htmlFor="ExerciseAngina">Exercise-Induced Angina</label>
            <select
              id="ExerciseAngina"
              name="ExerciseAngina"
              className="form-control"
              value={formData.ExerciseAngina}
              onChange={handleChange}
              required
            >
              <option value="N">No (N)</option>
              <option value="Y">Yes (Y)</option>
            </select>
          </div>

          {/* Oldpeak ST Depression */}
          <div className="form-group">
            <label htmlFor="Oldpeak">
              ST Depression (Oldpeak)
              <span className="form-hint">(-3.0 to 10.0 mm)</span>
            </label>
            <input
              type="number"
              step="0.1"
              id="Oldpeak"
              name="Oldpeak"
              min="-3.0"
              max="10.0"
              required
              className="form-control"
              value={formData.Oldpeak}
              onChange={handleChange}
            />
          </div>

          {/* ST Slope */}
          <div className="form-group">
            <label htmlFor="ST_Slope">Peak Exercise ST Slope</label>
            <select
              id="ST_Slope"
              name="ST_Slope"
              className="form-control"
              value={formData.ST_Slope}
              onChange={handleChange}
              required
            >
              <option value="Up">Upsloping (Physiologically Normal)</option>
              <option value="Flat">Flat (Ischemic Indicator)</option>
              <option value="Down">Downsloping (Severe Ischemia)</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop: '1.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ minWidth: '220px' }}
          >
            {loading ? (
              <span>Analyzing Clinical Metrics...</span>
            ) : (
              <>
                <Send size={18} />
                <span>Compute Risk Prediction</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
