import express from 'express';
import axios from 'axios';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Prediction } from '../models/Prediction.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FALLBACK_HISTORY_PATH = path.join(__dirname, '..', '..', 'history_fallback.json');

const router = express.Router();
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

// Helper to read fallback history if MongoDB is not connected
function readFallbackHistory() {
  try {
    if (fs.existsSync(FALLBACK_HISTORY_PATH)) {
      const data = fs.readFileSync(FALLBACK_HISTORY_PATH, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading fallback history:', err.message);
  }
  return [];
}

// Helper to save to fallback history
function saveFallbackHistory(record) {
  try {
    const list = readFallbackHistory();
    list.unshift(record);
    // Keep last 100
    if (list.length > 100) list.length = 100;
    fs.writeFileSync(FALLBACK_HISTORY_PATH, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing fallback history:', err.message);
  }
}

// Validation middleware for incoming patient data
function validatePatientPayload(req, res, next) {
  const {
    Age, Sex, ChestPainType, RestingBP, Cholesterol,
    FastingBS, RestingECG, MaxHR, ExerciseAngina, Oldpeak, ST_Slope
  } = req.body;

  const errors = [];
  if (Age === undefined || Age === null || Age < 18 || Age > 120) {
    errors.push('Age must be between 18 and 120.');
  }
  if (!['M', 'F'].includes(Sex)) {
    errors.push("Sex must be 'M' or 'F'.");
  }
  if (!['ASY', 'NAP', 'ATA', 'TA'].includes(ChestPainType)) {
    errors.push("ChestPainType must be one of ['ASY', 'NAP', 'ATA', 'TA'].");
  }
  if (RestingBP === undefined || RestingBP === null || RestingBP < 50 || RestingBP > 250) {
    errors.push('RestingBP must be between 50 and 250 mm Hg.');
  }
  if (FastingBS !== 0 && FastingBS !== 1) {
    errors.push('FastingBS must be either 0 or 1.');
  }
  if (!['Normal', 'LVH', 'ST'].includes(RestingECG)) {
    errors.push("RestingECG must be one of ['Normal', 'LVH', 'ST'].");
  }
  if (MaxHR === undefined || MaxHR === null || MaxHR < 50 || MaxHR > 230) {
    errors.push('MaxHR must be between 50 and 230 bpm.');
  }
  if (!['Y', 'N'].includes(ExerciseAngina)) {
    errors.push("ExerciseAngina must be 'Y' or 'N'.");
  }
  if (Oldpeak === undefined || Oldpeak === null || Oldpeak < -3.0 || Oldpeak > 10.0) {
    errors.push('Oldpeak must be between -3.0 and 10.0 mm.');
  }
  if (!['Up', 'Flat', 'Down'].includes(ST_Slope)) {
    errors.push("ST_Slope must be one of ['Up', 'Flat', 'Down'].");
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Error', details: errors });
  }

  next();
}

/**
 * POST /api/predict
 * Validates input, proxies to FastAPI inference engine, persists record, returns result.
 */
router.post('/predict', validatePatientPayload, async (req, res) => {
  try {
    const payload = {
      Age: Number(req.body.Age),
      Sex: req.body.Sex,
      ChestPainType: req.body.ChestPainType,
      RestingBP: Number(req.body.RestingBP),
      Cholesterol: req.body.Cholesterol !== undefined && req.body.Cholesterol !== null && req.body.Cholesterol !== ''
        ? Number(req.body.Cholesterol)
        : null,
      FastingBS: Number(req.body.FastingBS),
      RestingECG: req.body.RestingECG,
      MaxHR: Number(req.body.MaxHR),
      ExerciseAngina: req.body.ExerciseAngina,
      Oldpeak: Number(req.body.Oldpeak),
      ST_Slope: req.body.ST_Slope
    };

    // Call FastAPI service
    const fastApiResponse = await axios.post(`${FASTAPI_URL}/predict`, payload, {
      timeout: 10000
    });

    const predictionResult = fastApiResponse.data;

    // Persist to MongoDB (or fallback store if DB is offline)
    const isMongoConnected = mongoose.connection.readyState === 1;
    let savedRecord = null;

    if (isMongoConnected) {
      try {
        const doc = new Prediction({
          patientData: payload,
          predictionResult
        });
        savedRecord = await doc.save();
      } catch (dbErr) {
        console.warn('MongoDB save error, falling back to local storage:', dbErr.message);
        saveFallbackHistory({
          _id: new Date().getTime().toString(),
          patientData: payload,
          predictionResult,
          createdAt: new Date().toISOString()
        });
      }
    } else {
      saveFallbackHistory({
        _id: new Date().getTime().toString(),
        patientData: payload,
        predictionResult,
        createdAt: new Date().toISOString()
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: savedRecord ? savedRecord._id : new Date().getTime(),
        ...predictionResult,
        patientData: payload
      }
    });

  } catch (err) {
    console.error('Error during prediction handling:', err.message);
    if (err.response) {
      return res.status(err.response.status).json({
        error: 'FastAPI Microservice Error',
        details: err.response.data
      });
    }
    return res.status(503).json({
      error: 'Inference Service Unavailable',
      message: 'Could not connect to FastAPI engine on ' + FASTAPI_URL
    });
  }
});

/**
 * GET /api/history
 * Returns historical patient evaluations.
 */
router.get('/history', async (req, res) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;

    if (isMongoConnected) {
      const records = await Prediction.find()
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      return res.status(200).json({ success: true, count: records.length, history: records });
    } else {
      const fallbackList = readFallbackHistory();
      return res.status(200).json({
        success: true,
        source: 'local-store',
        count: fallbackList.length,
        history: fallbackList
      });
    }
  } catch (err) {
    console.error('Error fetching prediction history:', err.message);
    return res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

export default router;
