import pandas as pd
import numpy as np
import joblib
import sys
from lifelines import CoxPHFitter
from lifelines.statistics import proportional_hazard_test
import matplotlib.pyplot as plt

sys.path.append("src")
from predict import FEATURE_COLUMNS, CATEGORICAL_COLUMNS

# Load mortality dataset
df = pd.read_csv("data/processed/mortality_dataset.csv")
print("Dataset shape:", df.shape)
print("Deaths:", int(df["mortstat"].sum()))
print()

# Generate predictions using the main model
model = joblib.load("models/main_model.pkl")
X = df[FEATURE_COLUMNS].copy()
for col in CATEGORICAL_COLUMNS:
    X[col] = X[col].astype("category")

df["bio_age_raw"] = model.predict(X)

# Apply bias correction (same as predict.py)
from sklearn.linear_model import LinearRegression
clean = pd.read_csv("data/processed/clean_dataset.csv")
X_clean = clean[FEATURE_COLUMNS].copy()
for col in CATEGORICAL_COLUMNS:
    X_clean[col] = X_clean[col].astype("category")
raw_preds = model.predict(X_clean)
corrector = LinearRegression()
corrector.fit(raw_preds.reshape(-1, 1), clean["RIDAGEYR"])
df["bio_age"] = corrector.predict(df["bio_age_raw"].values.reshape(-1, 1))

# Aging gap = biological age - chronological age
df["aging_gap"] = df["bio_age"] - df["RIDAGEYR"]

print("Aging gap summary:")
print(df["aging_gap"].describe())
print()

# Standardise the gap (so HR is per 1 SD, easier to interpret)
gap_std = df["aging_gap"].std()
df["aging_gap_std"] = df["aging_gap"] / gap_std
print(f"1 SD of aging gap = {gap_std:.2f} years")
print()

# --- Model 1: Gap alone ---
cox1 = CoxPHFitter()
cox1.fit(
    df[["permth_exm", "mortstat", "aging_gap_std"]],
    duration_col="permth_exm",
    event_col="mortstat"
)
print("=== Model 1: Aging gap alone ===")
cox1.print_summary()
print()

# --- Model 2: Gap + chronological age (the key model) ---
cox2 = CoxPHFitter()
cox2.fit(
    df[["permth_exm", "mortstat", "aging_gap_std", "RIDAGEYR"]],
    duration_col="permth_exm",
    event_col="mortstat"
)
print("=== Model 2: Aging gap + chronological age ===")
cox2.print_summary()
print()

# Extract key numbers
summary = cox2.summary
gap_row = summary.loc["aging_gap_std"]
print("=== Key result ===")
print(f"Hazard Ratio for aging gap (per 1 SD = {gap_std:.1f} years): "
      f"{np.exp(gap_row['coef']):.3f}")
print(f"95% CI: {np.exp(gap_row['coef lower 95%']):.3f} – "
      f"{np.exp(gap_row['coef upper 95%']):.3f}")
print(f"p-value: {gap_row['p']:.4f}")

# Survival plot by aging group
df["gap_group"] = pd.cut(
    df["aging_gap"],
    bins=[-999, -5, 5, 999],
    labels=["Decelerated (< -5 yrs)", "Typical (-5 to +5 yrs)", "Accelerated (> +5 yrs)"]
)

from lifelines import KaplanMeierFitter
plt.figure(figsize=(8, 5))
colors = ["green", "blue", "red"]
for color, (label, group) in zip(colors, df.groupby("gap_group", observed=True)):
    kmf = KaplanMeierFitter()
    kmf.fit(group["permth_exm"], group["mortstat"], label=str(label))
    kmf.plot_survival_function(ax=plt.gca(), color=color)

plt.title("Survival by ChroniClock+ Aging Group")
plt.xlabel("Months of follow-up")
plt.ylabel("Survival probability")
plt.tight_layout()
plt.savefig("models/survival_plot.png", dpi=150)
print()
print("Saved survival plot to models/survival_plot.png")
plt.show()

# Save results summary
results = {
    "n_total": len(df),
    "n_deaths": int(df["mortstat"].sum()),
    "gap_sd_years": round(gap_std, 2),
    "hazard_ratio": round(float(np.exp(gap_row["coef"])), 3),
    "ci_lower": round(float(np.exp(gap_row["coef lower 95%"])), 3),
    "ci_upper": round(float(np.exp(gap_row["coef upper 95%"])), 3),
    "p_value": round(float(gap_row["p"]), 4),
}
pd.DataFrame([results]).to_csv("models/cox_results.csv", index=False)
print("Saved results to models/cox_results.csv")