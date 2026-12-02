import os
import joblib
import numpy as np
import pandas as pd
import shap
from schemas import PatientInput, PredictionResponse, ContributingFactor

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "ml", "models", "heart_model.joblib")

class HeartDiseasePredictor:
    def __init__(self, model_path: str = MODEL_PATH):
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Trained model not found at {model_path}. Run Phase 2 training first.")
        
        self.model = joblib.load(model_path)
        self.preprocessor = self.model.named_steps['preprocessor']
        self.classifier = self.model.named_steps['classifier']
        
        # Initialize SHAP explainer
        self.explainer = shap.TreeExplainer(self.classifier)
        
        # Build transformed feature names
        numeric_features = ['Age', 'RestingBP', 'Cholesterol', 'MaxHR', 'Oldpeak']
        categorical_features = ['Sex', 'ChestPainType', 'RestingECG', 'ExerciseAngina', 'ST_Slope']
        binary_features = ['FastingBS', 'Cholesterol_missing']
        
        cat_ohe = self.preprocessor.named_transformers_['cat']
        cat_feature_names = cat_ohe.get_feature_names_out(categorical_features).tolist()
        self.feature_names = numeric_features + cat_feature_names + binary_features

    def _format_factor_name_and_desc(self, raw_name: str, shap_val: float, raw_inputs: dict) -> tuple[str, str, str]:
        """Translates technical one-hot feature names and SHAP values into clinician-friendly text."""
        impact = "Increases Risk" if shap_val > 0 else "Protective Factor (Decreases Risk)"
        
        # Mapping for descriptions
        if "ST_Slope_Flat" in raw_name:
            label = "ST Segment Slope: Flat"
            desc = "A flat ST segment during exercise stress indicates delayed cardiac repolarization, strongly correlating with coronary ischemia."
        elif "ST_Slope_Up" in raw_name:
            label = "ST Segment Slope: Upsloping"
            desc = "An upsloping ST segment is a physiologically reassuring sign indicative of healthy coronary reserve."
        elif "ST_Slope_Down" in raw_name:
            label = "ST Segment Slope: Downsloping"
            desc = "Downsloping ST segment suggests severe myocardial ischemia during exertion."
        elif "ExerciseAngina" in raw_name:
            val = raw_inputs.get("ExerciseAngina", "N")
            label = f"Exercise-Induced Angina ({val})"
            desc = "Chest pain induced during exertion reflects temporary coronary artery hypoperfusion."
        elif "ChestPainType_ASY" in raw_name:
            label = "Chest Pain: Asymptomatic (ASY)"
            desc = "Asymptomatic presentation in at-risk cardiac patients often masks 'silent ischemia', increasing diagnostic risk."
        elif "ChestPainType_ATA" in raw_name or "ChestPainType_NAP" in raw_name:
            label = f"Chest Pain: Non-Typical ({raw_inputs.get('ChestPainType')})"
            desc = "Non-anginal or atypical pain patterns generally decrease the likelihood of obstructive coronary disease."
        elif "Oldpeak" in raw_name:
            val = raw_inputs.get("Oldpeak", 0.0)
            label = f"ST Depression: {val:.1f} mm"
            desc = f"Measured ST depression of {val:.1f} mm reflects ischemic stress on ventricular myocardium."
        elif "Age" in raw_name:
            val = raw_inputs.get("Age")
            label = f"Patient Age: {val} yrs"
            desc = f"Patient age of {val} years directly influences baseline cardiovascular vulnerability."
        elif "MaxHR" in raw_name:
            val = raw_inputs.get("MaxHR")
            label = f"Max Heart Rate: {val} bpm"
            desc = f"Max exercise heart rate of {val} bpm indicates autonomic chronotropic competency."
        elif "Cholesterol" in raw_name:
            val = raw_inputs.get("Cholesterol")
            if val is None or val == 0:
                label = "Serum Cholesterol: Unmeasured/Imputed"
                desc = "Lipid panel was omitted; median imputation used without biasing risk assessment."
            else:
                label = f"Serum Cholesterol: {val:.0f} mg/dL"
                desc = f"Circulating serum cholesterol of {val:.0f} mg/dL contributes to vascular atherosclerotic plaque assessment."
        elif "RestingBP" in raw_name:
            val = raw_inputs.get("RestingBP")
            label = f"Resting BP: {val:.0f} mm Hg"
            desc = f"Resting blood pressure of {val:.0f} mm Hg contributes to systemic arterial load."
        elif "Sex_M" in raw_name:
            label = "Sex: Male"
            desc = "Epidemiological data shows elevated incidence of early-onset coronary artery disease in males."
        elif "FastingBS" in raw_name:
            val = raw_inputs.get("FastingBS")
            label = "Fasting Blood Sugar > 120 mg/dL" if val == 1 else "Normal Fasting Blood Sugar"
            desc = "Elevated fasting glucose points to metabolic dysfunction/diabetes, a recognized cardiac risk accelerator."
        else:
            label = raw_name
            desc = f"Contributes {shap_val:+.3f} to log-odds prediction."
            
        return label, impact, desc

    def predict(self, patient: PatientInput) -> PredictionResponse:
        data_dict = patient.model_dump()
        
        # Prepare DataFrame with Cholesterol handling
        chol_raw = data_dict['Cholesterol']
        if chol_raw is None or chol_raw == 0:
            chol_val = np.nan
            chol_missing = 1
        else:
            chol_val = float(chol_raw)
            chol_missing = 0
            
        row_dict = {
            'Age': data_dict['Age'],
            'Sex': data_dict['Sex'],
            'ChestPainType': data_dict['ChestPainType'],
            'RestingBP': float(data_dict['RestingBP']),
            'Cholesterol': chol_val,
            'FastingBS': int(data_dict['FastingBS']),
            'RestingECG': data_dict['RestingECG'],
            'MaxHR': int(data_dict['MaxHR']),
            'ExerciseAngina': data_dict['ExerciseAngina'],
            'Oldpeak': float(data_dict['Oldpeak']),
            'ST_Slope': data_dict['ST_Slope'],
            'Cholesterol_missing': chol_missing
        }
        
        df_input = pd.DataFrame([row_dict])
        
        # Predict probability
        prob = float(self.model.predict_proba(df_input)[:, 1][0])
        label = int(prob >= 0.50)
        
        if prob < 0.35:
            risk_level = "Low Risk"
        elif prob < 0.65:
            risk_level = "Moderate Risk"
        else:
            risk_level = "High Risk"
            
        # Transform through preprocessor to extract SHAP attributions
        transformed_row = self.preprocessor.transform(df_input)
        shap_vals = self.explainer(transformed_row).values[0]
        
        # Sort factors by absolute magnitude of SHAP attribution
        top_indices = np.argsort(np.abs(shap_vals))[::-1][:3]
        
        top_factors: list[ContributingFactor] = []
        for idx in top_indices:
            feat_name = self.feature_names[idx]
            shap_val = float(shap_vals[idx])
            name, impact, desc = self._format_factor_name_and_desc(feat_name, shap_val, data_dict)
            top_factors.append(ContributingFactor(
                feature=name,
                impact=impact,
                shap_value=round(shap_val, 4),
                description=desc
            ))
            
        return PredictionResponse(
            risk_probability=round(prob, 4),
            prediction_label=label,
            risk_level=risk_level,
            top_contributing_factors=top_factors,
            disclaimer="Educational project, not a medical diagnosis."
        )

# Singleton instance
predictor = HeartDiseasePredictor()
