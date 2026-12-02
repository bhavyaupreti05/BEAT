import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import predictRoutes from './routes/predict.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/heart_disease_db';

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api', predictRoutes);

// Health Endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Heart Disease Prediction Express Gateway',
    mongo_connected: mongoose.connection.readyState === 1
  });
});

// Database connection attempt with non-blocking resilience
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 2000
})
.then(() => {
  console.log(`[Database] Successfully connected to MongoDB at ${MONGO_URI}`);
})
.catch((err) => {
  console.warn(`[Database Notice] MongoDB connection not available (${err.message}). Gateway is operating in resilient local storage mode.`);
});

// Start Server
const server = app.listen(PORT, () => {
  console.log(`[Express Gateway] Server running on http://localhost:${PORT}`);
});

export { app, server };
