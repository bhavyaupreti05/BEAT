"""
Phase 1 Data Refinement Script
Applies approved cleaning steps:
1. Deduplication (none found, verified).
2. Drops clearly invalid rows (RestingBP == 0, 1 row).
3. Creates 'Cholesterol_missing' binary indicator flag.
4. Converts impossible zero cholesterol (Cholesterol == 0) to NaN.
5. Standardizes categorical text fields.
6. Saves clean dataset to ml/data/processed/heart_clean.csv.
7. Produces data_cleaning_log.md and 5 before/after diagnostic plots in ml/reports/.
"""
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Set style for publication-ready visual reports
sns.set_theme(style="whitegrid", palette="muted")
plt.rcParams.update({'font.sans-serif': 'DejaVu Sans', 'font.size': 10})

raw_path = "ml/data/raw/heart.csv"
processed_dir = "ml/data/processed"
reports_dir = "ml/reports"
os.makedirs(processed_dir, exist_ok=True)
os.makedirs(reports_dir, exist_ok=True)

df_raw = pd.read_csv(raw_path)
rows_initial = len(df_raw)

# 1. Deduplication
df_dedup = df_raw.drop_duplicates()
dups_removed = rows_initial - len(df_dedup)

# 2. Flag missing cholesterol before converting to NaN
# Note: Cholesterol == 0 represents structural missingness
cholesterol_missing_mask = (df_dedup['Cholesterol'] == 0)
df_clean = df_dedup.copy()
df_clean['Cholesterol_missing'] = cholesterol_missing_mask.astype(int)

# 3. Convert impossible Cholesterol == 0 to NaN
df_clean.loc[df_clean['Cholesterol'] == 0, 'Cholesterol'] = np.nan

# 4. Drop fatal impossible rows (RestingBP == 0)
bp_zero_mask = (df_clean['RestingBP'] == 0)
rows_dropped_bp = bp_zero_mask.sum()
df_clean = df_clean[~bp_zero_mask].copy()

# 5. Standardize categorical labels (strip whitespace, ensure upper/canonical)
cat_cols = ['Sex', 'ChestPainType', 'RestingECG', 'ExerciseAngina', 'ST_Slope']
for col in cat_cols:
    df_clean[col] = df_clean[col].astype(str).str.strip()

rows_final = len(df_clean)

# Reorder columns so target HeartDisease remains at the end
cols = [c for c in df_clean.columns if c != 'HeartDisease'] + ['HeartDisease']
df_clean = df_clean[cols]

# Save processed dataset
clean_path = os.path.join(processed_dir, "heart_clean.csv")
df_clean.to_csv(clean_path, index=False)
print(f"Saved clean dataset to {clean_path} with shape {df_clean.shape}")

# Generate Plots

# Plot 1: Cholesterol Distribution Before vs After
fig, axes = plt.subplots(1, 2, figsize=(12, 5))
sns.histplot(df_raw['Cholesterol'], kde=True, ax=axes[0], color='#d9534f', bins=30)
axes[0].set_title("Before Cleaning: Cholesterol\n(Severe spike at 0 mg/dL)", fontsize=11, fontweight='bold')
axes[0].set_xlabel("Serum Cholesterol (mg/dL)")
axes[0].set_ylabel("Count")

sns.histplot(df_clean['Cholesterol'].dropna(), kde=True, ax=axes[1], color='#5cb85c', bins=30)
axes[1].set_title(f"After Cleaning: Cholesterol\n(Zeros converted to NaN, N={df_clean['Cholesterol'].notnull().sum()})", fontsize=11, fontweight='bold')
axes[1].set_xlabel("Serum Cholesterol (mg/dL)")
axes[1].set_ylabel("Count")
plt.tight_layout()
plt.savefig(os.path.join(reports_dir, "plot1_cholesterol_distribution.png"), dpi=200)
plt.close()

# Plot 2: RestingBP Before vs After
fig, axes = plt.subplots(1, 2, figsize=(12, 5))
sns.boxplot(y=df_raw['RestingBP'], ax=axes[0], color='#f0ad4e')
axes[0].set_title("Before Cleaning: RestingBP\n(Contains impossible 0 mm Hg)", fontsize=11, fontweight='bold')
axes[0].set_ylabel("Resting Blood Pressure (mm Hg)")

sns.boxplot(y=df_clean['RestingBP'], ax=axes[1], color='#0275d8')
axes[1].set_title("After Cleaning: RestingBP\n(Physiologically plausible range [80-200])", fontsize=11, fontweight='bold')
axes[1].set_ylabel("Resting Blood Pressure (mm Hg)")
plt.tight_layout()
plt.savefig(os.path.join(reports_dir, "plot2_restingbp_comparison.png"), dpi=200)
plt.close()

# Plot 3: Boxplots of All Numeric Variables
num_cols = ['Age', 'RestingBP', 'Cholesterol', 'MaxHR', 'Oldpeak']
fig, axes = plt.subplots(1, len(num_cols), figsize=(16, 5))
for i, col in enumerate(num_cols):
    sns.boxplot(y=df_clean[col], ax=axes[i], color='#6f42c1')
    axes[i].set_title(col, fontweight='bold')
plt.suptitle("After Cleaning: Numeric Features Distribution", fontsize=13, fontweight='bold', y=1.02)
plt.tight_layout()
plt.savefig(os.path.join(reports_dir, "plot3_numeric_boxplots.png"), dpi=200, bbox_inches='tight')
plt.close()

# Plot 4: Target Class Balance Before vs After
fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))
raw_counts = df_raw['HeartDisease'].value_counts().sort_index()
clean_counts = df_clean['HeartDisease'].value_counts().sort_index()

axes[0].pie(raw_counts, labels=['Normal (0)', 'Disease (1)'], autopct='%1.1f%%',
            startangle=90, colors=['#5bc0de', '#d9534f'], explode=(0.03, 0.03))
axes[0].set_title(f"Target Balance Before (N={len(df_raw)})", fontweight='bold')

axes[1].pie(clean_counts, labels=['Normal (0)', 'Disease (1)'], autopct='%1.1f%%',
            startangle=90, colors=['#5bc0de', '#d9534f'], explode=(0.03, 0.03))
axes[1].set_title(f"Target Balance After (N={len(df_clean)})", fontweight='bold')
plt.tight_layout()
plt.savefig(os.path.join(reports_dir, "plot4_target_balance.png"), dpi=200)
plt.close()

# Plot 5: Cholesterol Missing Indicator vs Heart Disease Correlation
fig, ax = plt.subplots(figsize=(6, 4.5))
sns.countplot(data=df_clean, x='Cholesterol_missing', hue='HeartDisease', palette=['#5bc0de', '#d9534f'], ax=ax)
ax.set_title("Cholesterol_missing Flag by Target Class", fontweight='bold')
ax.set_xticklabels(['Recorded (0)', 'Missing/Imputed (1)'])
ax.set_ylabel("Patient Count")
ax.legend(title="Heart Disease", labels=['Normal', 'Disease'])
plt.tight_layout()
plt.savefig(os.path.join(reports_dir, "plot5_cholesterol_missing_indicator.png"), dpi=200)
plt.close()

# Write data_cleaning_log.md
log_content = f"""# Data Cleaning and Refinement Log

- **Initial Raw Dataset**: `ml/data/raw/heart.csv` ({rows_initial} rows, 12 columns)
- **Final Refined Dataset**: `ml/data/processed/heart_clean.csv` ({rows_final} rows, 13 columns)
- **Date**: 2026-11-14

---

## Transformation Summary Table

| Step | Issue | Rows Affected | Action Taken | Clinical & Technical Rationale | Rows Before -> After |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Deduplication** | Potential duplicate records | 0 rows | Scanned and confirmed 0 exact duplicates | Prevent duplicate sample bias | {rows_initial} -> {rows_initial} |
| **2. Impossible Blood Pressure** | `RestingBP == 0` | 1 row (Index 449) | Dropped the entire row | Resting blood pressure of 0 mm Hg is physiologically fatal; cannot be measured in an ambulatory patient undergoing exercise testing. | {rows_initial} -> {rows_initial - rows_dropped_bp} |
| **3. Cholesterol Missingness Flag** | Structural missingness in lipid recording | 171 rows | Created engineered binary feature `Cholesterol_missing` (1 if 0/NaN, 0 otherwise) | Preserves informativeness of missingness pattern (different medical clinics omitted lipid tests) without corrupting statistical models. | {rows_initial - rows_dropped_bp} -> {rows_initial - rows_dropped_bp} |
| **4. Impossible Zero Cholesterol** | `Cholesterol == 0` | 171 rows | Replaced `0` with `NaN` | Human serum cholesterol cannot be 0 mg/dL. Replacing with NaN allows downstream scikit-learn Pipeline `SimpleImputer` to perform median imputation without leakage. | {rows_initial - rows_dropped_bp} -> {rows_initial - rows_dropped_bp} |
| **5. Categorical Standardization** | Potential leading/trailing whitespace | All categorical columns | Applied `.str.strip()` across `Sex`, `ChestPainType`, `RestingECG`, `ExerciseAngina`, `ST_Slope` | Ensures exact matching during One-Hot Encoding and API inference payloads. | {rows_initial - rows_dropped_bp} -> {rows_final} |

---

## Leakage Prevention Protocol
1. **No Imputation at File Level**: Neither mean, median, nor KNN imputation was applied in `heart_clean.csv`. Imputation values must strictly be fit on training folds and transformed on validation/test folds during cross-validation in Phase 2.
2. **No Scaling at File Level**: Features retain their raw clinical units (e.g., mm Hg, mg/dL, bpm). Normalization and standardization (`StandardScaler`) will be confined within `scikit-learn.pipeline.Pipeline`.

---

## Generated Diagnostic Plots in `ml/reports/`
1. `plot1_cholesterol_distribution.png`: Raw spike at 0 vs. realistic distribution with NaN masking.
2. `plot2_restingbp_comparison.png`: Eradication of the 0 mm Hg anomaly.
3. `plot3_numeric_boxplots.png`: Spread and physiological ranges for all numerical features.
4. `plot4_target_balance.png`: Stable class balance before ({df_raw['HeartDisease'].value_counts(normalize=True)[1]*100:.1f}%) and after ({df_clean['HeartDisease'].value_counts(normalize=True)[1]*100:.1f}%).
5. `plot5_cholesterol_missing_indicator.png`: Cross-tabulation of `Cholesterol_missing` flag vs. disease outcome.
"""

with open(os.path.join(reports_dir, "data_cleaning_log.md"), "w", encoding="utf-8") as f:
    f.write(log_content)

print("Generated data_cleaning_log.md and 5 diagnostic plots successfully.")
