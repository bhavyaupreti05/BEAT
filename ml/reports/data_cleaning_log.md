# Data Cleaning and Refinement Log

- **Initial Raw Dataset**: `ml/data/raw/heart.csv` (918 rows, 12 columns)
- **Final Refined Dataset**: `ml/data/processed/heart_clean.csv` (917 rows, 13 columns)
- **Date**: 2026-11-14

---

## Transformation Summary Table

| Step | Issue | Rows Affected | Action Taken | Clinical & Technical Rationale | Rows Before -> After |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Deduplication** | Potential duplicate records | 0 rows | Scanned and confirmed 0 exact duplicates | Prevent duplicate sample bias | 918 -> 918 |
| **2. Impossible Blood Pressure** | `RestingBP == 0` | 1 row (Index 449) | Dropped the entire row | Resting blood pressure of 0 mm Hg is physiologically fatal; cannot be measured in an ambulatory patient undergoing exercise testing. | 918 -> 917 |
| **3. Cholesterol Missingness Flag** | Structural missingness in lipid recording | 171 rows | Created engineered binary feature `Cholesterol_missing` (1 if 0/NaN, 0 otherwise) | Preserves informativeness of missingness pattern (different medical clinics omitted lipid tests) without corrupting statistical models. | 917 -> 917 |
| **4. Impossible Zero Cholesterol** | `Cholesterol == 0` | 171 rows | Replaced `0` with `NaN` | Human serum cholesterol cannot be 0 mg/dL. Replacing with NaN allows downstream scikit-learn Pipeline `SimpleImputer` to perform median imputation without leakage. | 917 -> 917 |
| **5. Categorical Standardization** | Potential leading/trailing whitespace | All categorical columns | Applied `.str.strip()` across `Sex`, `ChestPainType`, `RestingECG`, `ExerciseAngina`, `ST_Slope` | Ensures exact matching during One-Hot Encoding and API inference payloads. | 917 -> 917 |

---

## Leakage Prevention Protocol
1. **No Imputation at File Level**: Neither mean, median, nor KNN imputation was applied in `heart_clean.csv`. Imputation values must strictly be fit on training folds and transformed on validation/test folds during cross-validation in Phase 2.
2. **No Scaling at File Level**: Features retain their raw clinical units (e.g., mm Hg, mg/dL, bpm). Normalization and standardization (`StandardScaler`) will be confined within `scikit-learn.pipeline.Pipeline`.

---

## Generated Diagnostic Plots in `ml/reports/`
1. `plot1_cholesterol_distribution.png`: Raw spike at 0 vs. realistic distribution with NaN masking.
2. `plot2_restingbp_comparison.png`: Eradication of the 0 mm Hg anomaly.
3. `plot3_numeric_boxplots.png`: Spread and physiological ranges for all numerical features.
4. `plot4_target_balance.png`: Stable class balance before (55.3%) and after (55.3%).
5. `plot5_cholesterol_missing_indicator.png`: Cross-tabulation of `Cholesterol_missing` flag vs. disease outcome.
