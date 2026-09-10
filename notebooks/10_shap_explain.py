import pandas as pd
import joblib
import shap
import matplotlib.pyplot as plt

model = joblib.load("models/main_model.pkl")
df = pd.read_csv("data/processed/clean_dataset.csv")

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

# Build the explainer once — this is what predict_explain.py will reuse
explainer = shap.TreeExplainer(model)

# Explain one sample person (first row) as a test
sample_X = X.iloc[[0]]
shap_values = explainer(sample_X)

print("Chronological age of test person:", df.iloc[0]["RIDAGEYR"])
print()
print("SHAP values (impact on prediction, in years):")
for feat, val in zip(FEATURE_COLUMNS, shap_values.values[0]):
    print(f"  {feat:12} {val:+.2f}")

# Save the explainer for reuse in the app
joblib.dump(explainer, "models/shap_explainer.pkl")
print("\nSaved explainer to models/shap_explainer.pkl")

# Save a summary bar chart (global feature importance via SHAP)
shap_values_all = explainer(X)
plt.figure()
shap.summary_plot(shap_values_all, X, plot_type="bar", show=False)
plt.tight_layout()
plt.savefig("models/shap_summary.png", dpi=150)
print("Saved summary plot to models/shap_summary.png")