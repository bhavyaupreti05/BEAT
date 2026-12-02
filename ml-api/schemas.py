from typing import Optional, Literal, List
from pydantic import BaseModel, Field

class PatientInput(BaseModel):
    Age: int = Field(..., ge=18, le=120, description="Patient age in years (18 to 120)")
    Sex: Literal["M", "F"] = Field(..., description="Biological sex: M (Male) or F (Female)")
    ChestPainType: Literal["ASY", "NAP", "ATA", "TA"] = Field(
        ..., description="Chest pain type: ASY (Asymptomatic), NAP (Non-Anginal), ATA (Atypical), TA (Typical)"
    )
    RestingBP: float = Field(..., ge=50, le=250, description="Resting blood pressure in mm Hg (50 to 250)")
    Cholesterol: Optional[float] = Field(
        default=None, ge=0, le=650, description="Serum cholesterol in mg/dL (0 or None indicates unmeasured/missing)"
    )
    FastingBS: Literal[0, 1] = Field(
        ..., description="Fasting blood sugar: 1 if > 120 mg/dl, 0 otherwise"
    )
    RestingECG: Literal["Normal", "LVH", "ST"] = Field(
        ..., description="Resting ECG: Normal, LVH (left ventricular hypertrophy), or ST (ST-T wave abnormality)"
    )
    MaxHR: int = Field(..., ge=50, le=230, description="Maximum heart rate achieved in bpm (50 to 230)")
    ExerciseAngina: Literal["Y", "N"] = Field(
        ..., description="Exercise-induced angina: Y (Yes) or N (No)"
    )
    Oldpeak: float = Field(
        ..., ge=-3.0, le=10.0, description="ST depression/elevation relative to rest in mm (-3.0 to 10.0)"
    )
    ST_Slope: Literal["Up", "Flat", "Down"] = Field(
        ..., description="Slope of peak exercise ST segment: Up (Upsloping), Flat, or Down (Downsloping)"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "Age": 54,
                "Sex": "M",
                "ChestPainType": "ASY",
                "RestingBP": 130,
                "Cholesterol": 240,
                "FastingBS": 0,
                "RestingECG": "Normal",
                "MaxHR": 140,
                "ExerciseAngina": "Y",
                "Oldpeak": 1.5,
                "ST_Slope": "Flat"
            }
        }

class ContributingFactor(BaseModel):
    feature: str
    impact: str
    shap_value: float
    description: str

class PredictionResponse(BaseModel):
    risk_probability: float
    prediction_label: int
    risk_level: str
    top_contributing_factors: List[ContributingFactor]
    disclaimer: str = "Educational project, not a medical diagnosis."

class HealthResponse(BaseModel):
    status: str
    model_name: str
    model_type: str
    version: str
