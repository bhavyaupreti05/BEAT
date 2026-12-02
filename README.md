# CardioPredict AI: Heart Disease Prediction System

> **DISCLAIMER: Educational Use Only (BTech Final Year Project). Not a Medical Diagnosis.**  
> *This system is developed strictly for educational, academic, and research demonstration purposes. It is not a clinical medical device and must never be used as a substitute for professional medical consultation, diagnostic tests, or clinical judgement.*

---

## 1. Project Overview & System Architecture

CardioPredict AI is an end-to-end clinical machine learning decision-support system designed to assess cardiovascular disease risk using non-invasive patient vitals and exercise stress test metrics. The system bridges an interpretable machine learning pipeline (built in Python with Scikit-Learn, XGBoost, and SHAP) to a full-stack web application (Express, MongoDB, and React with Vite).

```mermaid
flowchart TD
    subgraph Client ["Client Tier (React + Vite)"]
        UI_Form["Patient Intake Form\n(Validated Vitals & Dropdowns)"]
        UI_Meter["Animated Risk Meter\n(0-100% Probability Gauge)"]
        UI_SHAP["SHAP Feature Cards\n(Top 3 Clinical Drivers)"]
        UI_Hist["Assessment History\n(Audit Table)"]
    end

    subgraph Gateway ["Backend API Gateway (Node.js / Express)"]
        Exp_Router["Express Router (/api)"]
        Validator["Input Bounds Validator\n(Clinical Ranges)"]
        DB_Layer["Mongoose ORM / Fallback Store"]
    end

    subgraph ML_Microservice ["ML Microservice (FastAPI + Uvicorn)"]
        FastAPI_App["FastAPI Service (Port 8000)"]
        Pydantic["Pydantic Schema Validator"]
        Pipeline["Production Pipeline\n(heart_model.joblib)"]
        TreeSHAP["TreeSHAP Explainer\n(Local Attributions)"]
    end

    subgraph Database ["Persistence Tier"]
        MongoDB[("MongoDB / History Log")]
    end

    UI_Form -->|POST /api/predict| Exp_Router
    Exp_Router --> Validator -->|Forward Payload| FastAPI_App
    FastAPI_App --> Pydantic --> Pipeline --> TreeSHAP
    TreeSHAP -->|Prob, Label, Top 3 SHAP Drivers| FastAPI_App
    FastAPI_App -->|Inference JSON Response| Exp_Router
    Exp_Router --> DB_Layer --> MongoDB
    Exp_Router -->|Formatted Result| UI_Meter & UI_SHAP
    UI_Hist -->|GET /api/history| Exp_Router
```

---

## 2. Real Model Performance & Benchmark Metrics

All figures below are computed from the actual training and holdout test runs on the cleaned Kaggle Heart Failure Prediction dataset (917 rows, 13 columns after refinement).

### 5-Fold Stratified Cross-Validation (Training Split, N=733)
| Model Architecture | CV Accuracy | CV Precision | CV Recall | CV F1-Score | CV ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Logistic Regression** | $0.8527 \pm 0.020$ | $0.8685 \pm 0.045$ | $0.8691 \pm 0.029$ | $0.8674 \pm 0.014$ | $0.9248 \pm 0.022$ |
| **Random Forest** | $0.8663 \pm 0.023$ | $0.8713 \pm 0.044$ | $0.8938 \pm 0.018$ | $0.8813 \pm 0.016$ | $\mathbf{0.9308 \pm 0.019}$ |
| **XGBoost (Baseline)** | $\mathbf{0.8677 \pm 0.018}$ | $\mathbf{0.8787 \pm 0.040}$ | $0.8864 \pm 0.039$ | $\mathbf{0.8810 \pm 0.015}$ | $0.9293 \pm 0.011$ |

### Final Holdout Test Set Evaluation (Unseen 20%, N=184)
| Metric | Score | Clinical Interpretation |
| :--- | :---: | :--- |
| **Recall (Sensitivity)** | **93.14%** | Successfully identified **95 out of 102** true heart disease patients (only 7 false negatives). |
| **F1-Score** | **90.05%** | Harmonic mean of precision and sensitivity. |
| **Accuracy** | **88.59%** | 163 out of 184 holdout patients correctly classified. |
| **Precision** | **87.16%** | Low false alarm rate for individuals flagged as positive. |
| **ROC-AUC** | **0.9244** | High discriminative power across all operational classification thresholds. |

> **Why Disease Recall is Prioritized:**  
> In cardiovascular screening, a **False Negative** (diagnosing a diseased individual as healthy) is life-threatening because the patient is denied critical preventive interventions or cardiology referral. Conversely, a **False Positive** merely leads to non-invasive confirmatory testing (e.g., stress echocardiogram, coronary CT). Therefore, tuning optimized for **Recall on Class 1** to maximize patient safety.

---

## 3. Data Leakage Prevention Protocol

1. **No Pre-Split Imputation**: Raw zero values in `Cholesterol` (171 rows) were converted to `NaN` and supplemented with a `Cholesterol_missing` indicator flag. Imputation (median) was strictly encapsulated inside `sklearn.compose.ColumnTransformer`.
2. **No Global Scaling**: Standard scaling was fit strictly on training folds and transformed on validation/test folds.
3. **Plausibility Audit**: No model exceeded 95% accuracy/AUC, confirming the absence of target contamination, duplicate leakage, or synthetic over-optimism.

---

## 4. Repository Structure

```
Beat/
├── ml/                               # ML Training & Analysis
│   ├── data/
│   │   ├── raw/heart.csv             # Raw Kaggle dataset (unmodified)
│   │   └── processed/heart_clean.csv # Cleaned dataset (917 rows)
│   ├── models/
│   │   └── heart_model.joblib        # Serialized pipeline + XGBoost
│   ├── reports/                      # Visual artifacts & logs
│   │   ├── confusion_matrix.png
│   │   ├── roc_curve.png
│   │   ├── shap_importance.png
│   │   └── data_cleaning_log.md
│   ├── audit.py                      # Phase 1 Exploratory Audit script
│   ├── clean_data.py                 # Phase 1 Data Refinement script
│   └── train_models.py               # Phase 2 Cross-validation & Tuning script
├── ml-api/                           # ML Microservice (FastAPI)
│   ├── main.py                       # FastAPI application & CORS
│   ├── schemas.py                    # Pydantic input/output schemas
│   ├── predictor.py                  # Pipeline loader & TreeSHAP engine
│   └── tests/
│       └── test_api.py               # Pytest automated test suite
├── backend/                          # Backend Gateway (Node.js / Express)
│   ├── src/
│   │   ├── server.js                 # Express server entrypoint
│   │   ├── models/Prediction.js      # Mongoose schema
│   │   └── routes/predict.js         # API routes & resilient persistence
│   ├── .env                          # Backend environment configuration
│   └── package.json
└── frontend/                         # Frontend Application (React + Vite)
    ├── src/
    │   ├── App.jsx                   # Main layout & navigation
    │   ├── components/
    │   │   ├── DisclaimerBanner.jsx  # Mandatory educational disclaimer
    │   │   ├── PredictionForm.jsx    # Validated clinical input form
    │   │   ├── RiskMeter.jsx         # Animated radial gauge
    │   │   ├── ContributingFactors.jsx # SHAP factor attribution cards
    │   │   └── HistoryView.jsx       # Historical patient log table
    │   └── index.css
    └── package.json
```

---

## 5. Step-by-Step Setup & Execution

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- (Optional) Local MongoDB instance running on `localhost:27017` (a zero-setup fallback store activates automatically if MongoDB is offline).

---

### Step 1: ML Microservice (FastAPI)
```bash
# 1. Activate the Python virtual environment
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

# 2. Run the automated test suite
python -m pytest ml-api/tests/ -v

# 3. Start the FastAPI server on port 8000
python -m uvicorn main:app --app-dir ml-api --host 127.0.0.1 --port 8000 --reload
```
*Health Check*: Open [http://localhost:8000/health](http://localhost:8000/health) or Swagger docs at [http://localhost:8000/docs](http://localhost:8000/docs).

---

### Step 2: Backend Gateway (Express)
```bash
# Open a new terminal
cd backend

# Install dependencies (if not already installed)
npm install

# Start the Express server on port 5000
npm start
```
*Gateway Health*: Open [http://localhost:5000/health](http://localhost:5000/health).

---

### Step 3: Frontend UI (React + Vite)
```bash
# Open a third terminal
cd frontend

# Install dependencies (if not already installed)
npm install

# Start the Vite development server on port 5173
npm run dev
```
*Open in Browser*: Navigate to [http://localhost:5173](http://localhost:5173).

---

## 6. Clinical & Technical Limitations

1. **Cohort Sample Size**: The model was trained on 917 retrospective patient records aggregated across five clinical centers (Cleveland, Hungarian, Switzerland, Long Beach VA, and St. Vitus). While robust for academic modeling, large-scale generalizability requires tens of thousands of contemporary patients.
2. **Missing Lipid Panels (Cholesterol Imputation)**: Approximately 18.7% of the cohort lacked serum cholesterol measurements (coded as 0 in raw data). While median imputation and a missingness indicator flag avoided biasing, prospective models should rely on complete blood panels.
3. **Cross-Sectional Stress Test Bias**: The dataset primarily contains patients referred for exercise treadmill tests with suspected coronary artery disease. It may not generalize equally well to asymptomatic screening in younger or low-risk populations.
4. **Binary Outcome Simplification**: The target variable represents presence vs. absence of significant coronary artery disease ($\ge 50\%$ diameter stenosis). Real-world cardiology assesses disease along a continuous anatomical and functional spectrum (e.g. fractional flow reserve, coronary calcium scoring).
5. **Regulatory Status**: This software is an educational prototype and has **not** been cleared or reviewed by the FDA, CE, CDSCO, or any medical regulatory authority.
