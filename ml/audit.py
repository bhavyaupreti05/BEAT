"""
Phase 1: Exploratory Data Audit Script (Read-Only)
Reads raw dataset ml/data/raw/heart.csv and prints exact computed metrics:
- Shape and column data types
- Missing values (nulls)
- Duplicate rows
- Class balance (HeartDisease 0 vs 1)
- Impossible values:
    * Cholesterol == 0
    * RestingBP == 0
    * Oldpeak < 0
- Outliers by Interquartile Range (IQR = Q3 - Q1, bounds [Q1 - 1.5*IQR, Q3 + 1.5*IQR])
"""
import pandas as pd
import numpy as np

raw_path = "ml/data/raw/heart.csv"
df = pd.read_csv(raw_path)

print("=" * 60)
print("1. SHAPE & COLUMNS")
print(f"Rows: {df.shape[0]}, Columns: {df.shape[1]}")
print("\nColumn Data Types:")
print(df.dtypes)

print("=" * 60)
print("2. HEAD PREVIEW")
print(df.head(3))

print("=" * 60)
print("3. MISSING VALUES (EXPLICIT NULLS)")
nulls = df.isnull().sum()
print(nulls[nulls > 0] if nulls.sum() > 0 else "Zero explicit null values found in raw CSV.")

print("=" * 60)
print("4. DUPLICATE ROWS")
dups = df.duplicated().sum()
print(f"Exact duplicate rows: {dups}")

print("=" * 60)
print("5. CLASS BALANCE (TARGET: HeartDisease)")
counts = df['HeartDisease'].value_counts()
pcts = df['HeartDisease'].value_counts(normalize=True) * 100
for val in counts.index:
    print(f"Class {val}: {counts[val]} rows ({pcts[val]:.2f}%)")

print("=" * 60)
print("6. IMPOSSIBLE / CLINICALLY ANOMALOUS VALUES")
chol_zero = (df['Cholesterol'] == 0).sum()
bp_zero = (df['RestingBP'] == 0).sum()
oldpeak_neg = (df['Oldpeak'] < 0).sum()
print(f"Cholesterol == 0: {chol_zero} rows ({(chol_zero/len(df))*100:.2f}%)")
print(f"RestingBP == 0:   {bp_zero} rows ({(bp_zero/len(df))*100:.2f}%)")
print(f"Oldpeak < 0:      {oldpeak_neg} rows ({(oldpeak_neg/len(df))*100:.2f}%)")

if oldpeak_neg > 0:
    print(f"Oldpeak negative values preview: {df[df['Oldpeak'] < 0]['Oldpeak'].tolist()[:10]}")

print("=" * 60)
print("7. OUTLIER ANALYSIS (IQR METHOD: [Q1 - 1.5*IQR, Q3 + 1.5*IQR])")
numeric_cols = ['Age', 'RestingBP', 'Cholesterol', 'MaxHR', 'Oldpeak']
for col in numeric_cols:
    q1 = df[col].quantile(0.25)
    q3 = df[col].quantile(0.75)
    iqr = q3 - q1
    lower_bound = q1 - 1.5 * iqr
    upper_bound = q3 + 1.5 * iqr
    outliers = df[(df[col] < lower_bound) | (df[col] > upper_bound)]
    print(f"{col:12s} | Q1={q1:6.1f}, Q3={q3:6.1f}, IQR={iqr:6.1f} | Bounds: [{lower_bound:6.1f}, {upper_bound:6.1f}] | Outliers: {len(outliers):3d} ({len(outliers)/len(df)*100:.2f}%)")

print("=" * 60)
print("8. CATEGORICAL VALUE DISTRIBUTIONS")
cat_cols = ['Sex', 'ChestPainType', 'RestingECG', 'ExerciseAngina', 'ST_Slope']
for col in cat_cols:
    print(f"{col}: {dict(df[col].value_counts())}")
