import pandas as pd
import numpy as np
from scipy.stats import pearsonr
import matplotlib.pyplot as plt

df = pd.read_csv("data/processed/clean_dataset.csv")

# --- Unit conversions (NHANES units -> PhenoAge's expected units) ---
albumin_gL   = df["LBXSAL"] * 10          # g/dL -> g/L
creat_umolL  = df["LBXSCR"] * 88.4        # mg/dL -> umol/L
glucose_mmol = df["LBXSGL"] * 0.0555      # mg/dL -> mmol/L
crp_log      = np.log(df["LBXHSCRP"].clip(lower=0.01))  # log CRP, avoid log(0)
lymph_pct    = df["LBXLYPCT"]
mcv          = df["LBXMCVSI"]
rdw          = df["LBXRDW"]
alp          = df["LBXSAPSI"]
wbc          = df["LBXWBCSI"]
age          = df["RIDAGEYR"]

# --- Levine et al. 2018 linear combination (xb) ---
xb = (
    -19.907
    - 0.0336 * albumin_gL
    + 0.0095 * creat_umolL
    + 0.1953 * glucose_mmol
    + 0.0954 * crp_log
    - 0.0120 * lymph_pct
    + 0.0268 * mcv
    + 0.3306 * rdw
    + 0.00188 * alp
    + 0.0554 * wbc
    + 0.0804 * age
)

# --- Convert linear score to Mortality Score (10-year), then to PhenoAge ---
gamma = 0.0077
mortality_score = 1 - np.exp(-np.exp(xb) * (np.exp(120 * gamma) - 1) / gamma)

# Guard against log(0) for anyone with mortality_score essentially 0 or 1
mortality_score = mortality_score.clip(1e-6, 1 - 1e-6)

phenoage = (
    141.50225 + np.log(-0.00553 * np.log(1 - mortality_score)) / 0.09165
)

df["phenoage"] = phenoage

# --- Correlate with chronological age (sanity check — should be strong) ---
r_age, _ = pearsonr(df["phenoage"], df["RIDAGEYR"])
print(f"PhenoAge vs chronological age correlation: r = {r_age:.3f}")

# --- Save for comparison against your model's predictions ---
df[["SEQN", "RIDAGEYR", "phenoage"]].to_csv(
    "data/processed/phenoage_reference.csv", index=False
)
print("Saved to data/processed/phenoage_reference.csv")

# --- Quick plot ---
plt.figure(figsize=(7, 7))
plt.scatter(df["RIDAGEYR"], df["phenoage"], alpha=0.4, s=15, color="darkorange")
plt.plot([0, 80], [0, 80], "r--", label="Perfect agreement")
plt.xlabel("Chronological Age")
plt.ylabel("PhenoAge (Levine et al., 2018)")
plt.title(f"PhenoAge Benchmark — r = {r_age:.3f}")
plt.legend()
plt.tight_layout()
plt.savefig("models/phenoage_plot.png", dpi=150)
print("Saved to models/phenoage_plot.png")
plt.show()