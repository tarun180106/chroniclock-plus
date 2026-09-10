import pandas as pd

merged = pd.read_csv("data/processed/raw_merged.csv")

print("Starting shape:", merged.shape)
print()

# 1. Missing value count per column
print("Missing values per column:")
print(merged.isnull().sum().sort_values(ascending=False))
print()

# 2. Drop rows missing the target variable (can't train without it)
merged = merged.dropna(subset=["RIDAGEYR"])

# 3. Drop rows with more than 20% of biomarker fields missing
#    (keeps people with a couple of gaps, drops the mostly-empty ones)
biomarker_cols = [c for c in merged.columns if c not in
                   ["SEQN", "RIDAGEYR", "RIAGENDR", "RIDRETH3", "RIDEXPRG"]]
missing_frac = merged[biomarker_cols].isnull().mean(axis=1)
merged = merged[missing_frac <= 0.20]

print("After dropping high-missingness rows:", merged.shape)

# 4. For any remaining scattered gaps, impute with the column median
#    (robust to outliers, standard practice for biomarker data)
for col in biomarker_cols:
    if merged[col].isnull().sum() > 0:
        median_val = merged[col].median()
        merged[col] = merged[col].fillna(median_val)

print("Missing values after imputation:", merged[biomarker_cols].isnull().sum().sum())
print()

# 5. Drop the pregnancy flag now — it's done its job, not needed for modeling
merged = merged.drop(columns=["RIDEXPRG"])

# 6. Sanity check for impossible values (e.g. biomarker = 0 where impossible)
print("Quick sanity check — describe():")
print(merged.describe())

merged.to_csv("data/processed/clean_dataset.csv", index=False)
print()
print("Final clean shape:", merged.shape)
print("Saved to data/processed/clean_dataset.csv")