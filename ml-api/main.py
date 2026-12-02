from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from schemas import PatientInput, PredictionResponse, HealthResponse
from predictor import predictor

app = FastAPI(
    title="Heart Disease Prediction API",
    description="Machine Learning Microservice for Heart Disease Risk Assessment (Educational / Research Use Only)",
    version="1.0.0"
)

# Enable CORS for local cross-origin development (Express backend and Vite React frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    """Health status and model metadata check."""
    return HealthResponse(
        status="healthy",
        model_name="HeartFailurePredictionPipeline",
        model_type="XGBoost Classifier + Scikit-Learn Pipeline",
        version="1.0.0"
    )

@app.post("/predict", response_model=PredictionResponse, status_code=status.HTTP_200_OK, tags=["Inference"])
def predict_heart_disease(patient: PatientInput):
    """
    Evaluates patient cardiac clinical metrics.
    Returns:
    - risk_probability (0.0 to 1.0)
    - prediction_label (0: Normal, 1: Heart Disease)
    - risk_level (Low, Moderate, High)
    - top_contributing_factors (Top 3 SHAP drivers with clinical interpretations)
    - educational disclaimer
    """
    try:
        response = predictor.predict(patient)
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
