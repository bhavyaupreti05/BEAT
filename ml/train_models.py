"""
Phase 2: Model Training, Evaluation, and Interpretability
---------------------------------------------------------
This script adheres strictly to final year project standards:
1. Reads exclusively from ml/data/processed/heart_clean.csv.
2. Performs a Stratified 80/20 train/test split (random_state=42).
3. Builds an end-to-end scikit-learn Pipeline with ColumnTransformer:
   - Numerical: Median Imputer (fits ONLY on train fold) + StandardScaler
   - Categorical: OneHotEncoder(handle_unknown='ignore', sparse_output=False)
   - Binary/Flags: Passthrough
4. Evaluates Logistic Regression, Random Forest, and XGBoost using Stratified 5-Fold Cross Validation.
5. Computes Accuracy, Precision, Recall, F1, and ROC-AUC.
6. Prioritizes Recall for the HeartDisease class (to avoid deadly false negatives).
7. Lightly tunes hyperparameters for the best model using GridSearchCV.
8. Serializes the full production pipeline to ml/models/heart_model.joblib.
9. Computes SHAP values and exports plots (Confusion Matrix, ROC Curve, SHAP summary).
"""
import os
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_validate, GridSearchCV
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score, roc_auc_score,
    confusion_matrix, ConfusionMatrixDisplay, roc_curve, auc
)
import shap

# Set plotting aesthetics
sns.set_theme(style="whitegrid", palette="muted")
plt.rcParams.update({'font.sans-serif': 'DejaVu Sans', 'font.size': 10})

data_path = "ml/data/processed/heart_clean.csv"
models_dir = "ml/models"
reports_dir = "ml/reports"
os.makedirs(models_dir, exist_ok=True)
os.makedirs(reports_dir, exist_ok=True)

# 1. Load Clean Dataset
df = pd.read_csv(data_path)
print(f"Loaded clean dataset: {df.shape[0]} rows, {df.shape[1]} columns")

X = df.drop(columns=['HeartDisease'])
y = df['HeartDisease']

# 2. Stratified Train/Test Split (80% Train, 20% Test)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42, stratify=y
)
print(f"Train set: {X_train.shape[0]} samples | Test set: {X_test.shape[0]} samples")
print(f"Train disease ratio: {y_train.mean():.4f} | Test disease ratio: {y_test.mean():.4f}")

# 3. Define Feature Groups for ColumnTransformer
numeric_features = ['Age', 'RestingBP', 'Cholesterol', 'MaxHR', 'Oldpeak']
categorical_features = ['Sex', 'ChestPainType', 'RestingECG', 'ExerciseAngina', 'ST_Slope']
binary_features = ['FastingBS', 'Cholesterol_missing']

# Preprocessing Pipeline (Guaranteed No Data Leakage)
preprocessor = ColumnTransformer(
    transformers=[
        ('num', Pipeline([
            ('imputer', SimpleImputer(strategy='median')),
            ('scaler', StandardScaler())
        ]), numeric_features),
        ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), categorical_features),
        ('bin', 'passthrough', binary_features)
    ]
)

# 4. Define Candidate Baseline Models
models = {
    "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42, class_weight='balanced'),
    "Random Forest": RandomForestClassifier(n_estimators=150, random_state=42, class_weight='balanced'),
    "XGBoost": XGBClassifier(
        n_estimators=150,
        learning_rate=0.05,
        max_depth=4,
        eval_metric='logloss',
        random_state=42,
        scale_pos_weight=1.0
    )
}

# 5. Stratified 5-Fold Cross Validation
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
scoring = {
    'accuracy': 'accuracy',
    'precision': 'precision',
    'recall': 'recall',
    'f1': 'f1',
    'roc_auc': 'roc_auc'
}

cv_results_summary = []
fitted_pipelines = {}

print("\n" + "=" * 70)
print("5-FOLD STRATIFIED CROSS-VALIDATION RESULTS (TRAIN SET ONLY)")
print("=" * 70)

for name, clf in models.items():
    pipe = Pipeline([
        ('preprocessor', preprocessor),
        ('classifier', clf)
    ])
    
    cv_res = cross_validate(pipe, X_train, y_train, cv=cv, scoring=scoring, return_train_score=False)
    
    # Store means and standard deviations
    row = {
        "Model": name,
        "CV Accuracy": f"{cv_res['test_accuracy'].mean():.4f} +/- {cv_res['test_accuracy'].std():.3f}",
        "CV Precision": f"{cv_res['test_precision'].mean():.4f} +/- {cv_res['test_precision'].std():.3f}",
        "CV Recall": f"{cv_res['test_recall'].mean():.4f} +/- {cv_res['test_recall'].std():.3f}",
        "CV F1-Score": f"{cv_res['test_f1'].mean():.4f} +/- {cv_res['test_f1'].std():.3f}",
        "CV ROC-AUC": f"{cv_res['test_roc_auc'].mean():.4f} +/- {cv_res['test_roc_auc'].std():.3f}",
        "_raw_recall": cv_res['test_recall'].mean(),
        "_raw_roc_auc": cv_res['test_roc_auc'].mean()
    }
    cv_results_summary.append(row)
    
    # Fit on entire training set for test set evaluation
    pipe.fit(X_train, y_train)
    fitted_pipelines[name] = pipe

cv_df = pd.DataFrame(cv_results_summary)
print(cv_df[["Model", "CV Accuracy", "CV Precision", "CV Recall", "CV F1-Score", "CV ROC-AUC"]].to_string(index=False))

# 6. Evaluate Baseline Models on Holdout Test Set
test_results_summary = []
print("\n" + "=" * 70)
print("HOLDOUT TEST SET EVALUATION (20% UNSEEN TEST DATA)")
print("=" * 70)

for name, pipe in fitted_pipelines.items():
    y_pred = pipe.predict(X_test)
    y_prob = pipe.predict_proba(X_test)[:, 1]
    
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred)
    rec = recall_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred)
    roc = roc_auc_score(y_test, y_prob)
    
    # Rule 5 Leakage Watchdog Check
    if acc > 0.95 or roc > 0.95:
        print(f"WARNING: Leakage alert! {name} scored >95% (Accuracy: {acc:.4f}, ROC-AUC: {roc:.4f}). Investigating...")

    test_results_summary.append({
        "Model": name,
        "Accuracy": acc,
        "Precision": prec,
        "Recall": rec,
        "F1-Score": f1,
        "ROC-AUC": roc
    })

test_df = pd.DataFrame(test_results_summary)
print(test_df.to_string(index=False))

# 7. Hyperparameter Tuning for Best Model (Optimizing Recall & ROC-AUC)
# Random Forest and XGBoost both perform well, let's tune XGBoost / Random Forest
print("\n" + "=" * 70)
print("HYPERPARAMETER TUNING VIA GRIDSEARCH (PRIORITIZING RECALL)")
print("=" * 70)

xgb_pipe = Pipeline([
    ('preprocessor', preprocessor),
    ('classifier', XGBClassifier(random_state=42, eval_metric='logloss'))
])

param_grid = {
    'classifier__n_estimators': [100, 150, 200],
    'classifier__max_depth': [3, 4, 5],
    'classifier__learning_rate': [0.03, 0.05, 0.1],
    'classifier__subsample': [0.8, 1.0],
    'classifier__scale_pos_weight': [1.0, 1.1] # slight boost to disease class recall
}

grid_search = GridSearchCV(
    xgb_pipe,
    param_grid,
    cv=cv,
    scoring='recall', # Clinical priority: Recall
    n_jobs=-1,
    refit=True
)

grid_search.fit(X_train, y_train)
best_model = grid_search.best_estimator_
print(f"Best XGBoost Hyperparameters: {grid_search.best_params_}")
print(f"Best CV Recall Score: {grid_search.best_score_:.4f}")

# Final Test Set Evaluation of Tuned Model
y_test_pred = best_model.predict(X_test)
y_test_prob = best_model.predict_proba(X_test)[:, 1]

final_acc = accuracy_score(y_test, y_test_pred)
final_prec = precision_score(y_test, y_test_pred)
final_rec = recall_score(y_test, y_test_pred)
final_f1 = f1_score(y_test, y_test_pred)
final_roc = roc_auc_score(y_test, y_test_prob)

print(f"\nFinal Tuned Model Test Results:")
print(f"  Accuracy:  {final_acc:.4f}")
print(f"  Precision: {final_prec:.4f}")
print(f"  Recall:    {final_rec:.4f} (Disease Sensitivity)")
print(f"  F1-Score:  {final_f1:.4f}")
print(f"  ROC-AUC:   {final_roc:.4f}")

# 8. Save the Full End-to-End Pipeline
model_save_path = os.path.join(models_dir, "heart_model.joblib")
joblib.dump(best_model, model_save_path)
print(f"\nSaved full trained pipeline to {model_save_path}")

# 9. Generate Diagnostic Visualizations

# A. Confusion Matrix
fig, ax = plt.subplots(figsize=(6, 5))
cm = confusion_matrix(y_test, y_test_pred)
disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=['No Disease (0)', 'Disease (1)'])
disp.plot(cmap='Blues', ax=ax, values_format='d')
ax.set_title("Confusion Matrix — Tuned Model (Test Set)", fontweight='bold', fontsize=11)
plt.tight_layout()
cm_path = os.path.join(reports_dir, "confusion_matrix.png")
plt.savefig(cm_path, dpi=200)
plt.close()
print(f"Saved Confusion Matrix to {cm_path}")

# B. ROC Curve
fig, ax = plt.subplots(figsize=(6, 5))
fpr, tpr, _ = roc_curve(y_test, y_test_prob)
roc_auc_val = auc(fpr, tpr)
ax.plot(fpr, tpr, color='#0275d8', lw=2.5, label=f'XGBoost (AUC = {roc_auc_val:.3f})')
ax.plot([0, 1], [0, 1], color='gray', lw=1.5, linestyle='--', label='Random Chance')
ax.set_xlim([0.0, 1.0])
ax.set_ylim([0.0, 1.05])
ax.set_xlabel('False Positive Rate (1 - Specificity)')
ax.set_ylabel('True Positive Rate (Sensitivity / Recall)')
ax.set_title('Receiver Operating Characteristic (ROC) Curve', fontweight='bold', fontsize=11)
ax.legend(loc="lower right")
plt.tight_layout()
roc_path = os.path.join(reports_dir, "roc_curve.png")
plt.savefig(roc_path, dpi=200)
plt.close()
print(f"Saved ROC Curve to {roc_path}")

# C. SHAP Feature Importance
print("\nComputing SHAP values for model explainability...")
# Extract transformed feature names
prep = best_model.named_steps['preprocessor']
cat_ohe = prep.named_transformers_['cat']
cat_feature_names = cat_ohe.get_feature_names_out(categorical_features).tolist()
all_feature_names = numeric_features + cat_feature_names + binary_features

X_test_transformed = prep.transform(X_test)
xgb_clf = best_model.named_steps['classifier']

explainer = shap.TreeExplainer(xgb_clf)
shap_values = explainer(X_test_transformed)
shap_values.feature_names = all_feature_names

fig = plt.figure(figsize=(9, 6))
shap.summary_plot(shap_values, X_test_transformed, feature_names=all_feature_names, show=False)
plt.title("SHAP Feature Importance (Beeswarm Summary)", fontweight='bold', fontsize=11, pad=15)
plt.tight_layout()
shap_path = os.path.join(reports_dir, "shap_importance.png")
plt.savefig(shap_path, dpi=200, bbox_inches='tight')
plt.close()
print(f"Saved SHAP summary to {shap_path}")

# Also output the test metrics as a JSON or text file for Phase 6 README accuracy
metrics_summary = {
    "cv_results": cv_results_summary,
    "test_results": test_results_summary,
    "tuned_model": {
        "best_params": grid_search.best_params_,
        "test_accuracy": float(final_acc),
        "test_precision": float(final_prec),
        "test_recall": float(final_rec),
        "test_f1": float(final_f1),
        "test_roc_auc": float(final_roc)
    }
}
joblib.dump(metrics_summary, os.path.join(reports_dir, "metrics_summary.joblib"))
print("Saved metrics summary successfully.")
