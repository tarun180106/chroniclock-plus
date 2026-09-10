import pandas as pd
import numpy as np
import joblib
from scipy.stats import pearsonr
import matplotlib.pyplot as plt

# Load clean dataset and the phenoage reference you just created
df = pd.read_csv("data/processed/clean_dataset.csv")
pheno = pd.read_csv("data/processed/phenoage_reference.csv")

model = joblib.load("models/main_model.pkl")

FEATURE_COLUMNS = [
    "RIAGENDR", "RIDRETH3",
    "LBXWBCSI", "LBXLYPCT", "LBXNEPCT", "LBXMOPCT",
    "LBXRBCSI", "LBXHGB", "LBXMCVSI", "LBXRDW", "LBXPLTSI",
    "LBXSAL", "LBXSCR", "LBXSGL", "LBXSAPSI",
    "LBXSATSI", "LBXSASSI", "LBXSTB", "LBXSUA", "LBXSTP",
    "LBXHSCRP", "LBXGH", "BMXBMI", "BMXWAIST"
]
CATEGORICAL_COLUMNS = ["RIAGENDR", "RIDRETH3"]

X = df[FEATURE_COLUMNS].copy()
for col in CATEGORICAL_COLUMNS:
    X[col] = X[col].astype("category")

df["chroniclock_bioage"] = model.predict(X)

# Merge on SEQN to line up rows correctly
merged = df[["SEQN", "RIDAGEYR", "chroniclock_bioage"]].merge(
    pheno[["SEQN", "phenoage"]], on="SEQN"
)

r_models, _ = pearsonr(merged["chroniclock_bioage"], merged["phenoage"])
print(f"ChroniClock+ vs PhenoAge correlation: r = {r_models:.3f}")

plt.figure(figsize=(7, 7))
plt.scatter(merged["phenoage"], merged["chroniclock_bioage"], alpha=0.4, s=15, color="teal")
lims = [merged["phenoage"].min(), merged["phenoage"].max()]
plt.plot(lims, lims, "r--", label="Perfect agreement")
plt.xlabel("PhenoAge (Levine et al., 2018)")
plt.ylabel("ChroniClock+ Biological Age")
plt.title(f"Model Agreement — r = {r_models:.3f}")
plt.legend()
plt.tight_layout()
plt.savefig("models/phenoage_comparison_plot.png", dpi=150)
print("Saved to models/phenoage_comparison_plot.png")
plt.show()