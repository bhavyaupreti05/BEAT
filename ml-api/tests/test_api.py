import sys
import os
import pytest

# Ensure ml-api is on path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app, health_check, predict_heart_disease
from schemas import PatientInput

def test_health_check_endpoint():
    """Verify health endpoint returns healthy status and metadata."""
    res = health_check()
    assert res.status == "healthy"
    assert "XGBoost" in res.model_type

def test_predict_high_risk_patient():
    """Verify prediction for a high-risk cardiac profile."""
    patient = PatientInput(
        Age=62,
        Sex="M",
        ChestPainType="ASY",
        RestingBP=160,
        Cholesterol=290,
        FastingBS=1,
        RestingECG="ST",
        MaxHR=105,
        ExerciseAngina="Y",
        Oldpeak=2.5,
        ST_Slope="Flat"
    )
    result = predict_heart_disease(patient)
    assert result.prediction_label == 1
    assert result.risk_probability > 0.65
    assert result.risk_level == "High Risk"
    assert len(result.top_contributing_factors) == 3
    assert "Educational project" in result.disclaimer

def test_predict_low_risk_patient():
    """Verify prediction for a healthy/low-risk profile."""
    patient = PatientInput(
        Age=32,
        Sex="F",
        ChestPainType="ATA",
        RestingBP=115,
        Cholesterol=190,
        FastingBS=0,
        RestingECG="Normal",
        MaxHR=178,
        ExerciseAngina="N",
        Oldpeak=0.0,
        ST_Slope="Up"
    )
    result = predict_heart_disease(patient)
    assert result.prediction_label == 0
    assert result.risk_probability < 0.40
    assert result.risk_level == "Low Risk"
    assert len(result.top_contributing_factors) == 3

def test_predict_missing_cholesterol():
    """Verify unmeasured/None cholesterol is gracefully handled."""
    patient = PatientInput(
        Age=45,
        Sex="M",
        ChestPainType="NAP",
        RestingBP=125,
        Cholesterol=None,
        FastingBS=0,
        RestingECG="Normal",
        MaxHR=150,
        ExerciseAngina="N",
        Oldpeak=0.5,
        ST_Slope="Up"
    )
    result = predict_heart_disease(patient)
    assert 0.0 <= result.risk_probability <= 1.0

def test_pydantic_validation_boundaries():
    """Verify Pydantic rejects unrealistic clinical values."""
    with pytest.raises(Exception):
        # Age under 18
        PatientInput(
            Age=10,
            Sex="M",
            ChestPainType="ASY",
            RestingBP=120,
            Cholesterol=200,
            FastingBS=0,
            RestingECG="Normal",
            MaxHR=150,
            ExerciseAngina="N",
            Oldpeak=1.0,
            ST_Slope="Up"
        )
    with pytest.raises(Exception):
        # RestingBP under 50
        PatientInput(
            Age=50,
            Sex="M",
            ChestPainType="ASY",
            RestingBP=20,
            Cholesterol=200,
            FastingBS=0,
            RestingECG="Normal",
            MaxHR=150,
            ExerciseAngina="N",
            Oldpeak=1.0,
            ST_Slope="Up"
        )
