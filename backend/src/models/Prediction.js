import mongoose from 'mongoose';

const ContributingFactorSchema = new mongoose.Schema({
  feature: { type: String, required: true },
  impact: { type: String, required: true },
  shap_value: { type: Number, required: true },
  description: { type: String, required: true }
}, { _id: false });

const PredictionSchema = new mongoose.Schema({
  patientData: {
    Age: { type: Number, required: true },
    Sex: { type: String, required: true },
    ChestPainType: { type: String, required: true },
    RestingBP: { type: Number, required: true },
    Cholesterol: { type: Number, default: null },
    FastingBS: { type: Number, required: true },
    RestingECG: { type: String, required: true },
    MaxHR: { type: Number, required: true },
    ExerciseAngina: { type: String, required: true },
    Oldpeak: { type: Number, required: true },
    ST_Slope: { type: String, required: true }
  },
  predictionResult: {
    risk_probability: { type: Number, required: true },
    prediction_label: { type: Number, required: true },
    risk_level: { type: String, required: true },
    top_contributing_factors: [ContributingFactorSchema],
    disclaimer: { type: String, default: "Educational project, not a medical diagnosis." }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export const Prediction = mongoose.model('Prediction', PredictionSchema);
