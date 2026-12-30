import pandas as pd
import joblib
import shap
import sys

sys.path.append("src")
from predict import is_quick, quick_model

explainer = joblib.load("models/shap_explainer.pkl")
quick_explainer = shap.TreeExplainer(quick_model)

FEATURE_COLUMNS = [
    "RIAGENDR", "RIDRETH3",
    "LBXWBCSI", "LBXLYPCT", "LBXNEPCT", "LBXMOPCT",
    "LBXRBCSI", "LBXHGB", "LBXMCVSI", "LBXRDW", "LBXPLTSI",
    "LBXSAL", "LBXSCR", "LBXSGL", "LBXSAPSI",
    "LBXSATSI", "LBXSASSI", "LBXSTB", "LBXSUA", "LBXSTP",
    "LBXHSCRP", "LBXGH", "BMXBMI", "BMXWAIST"
]
CATEGORICAL_COLUMNS = ["RIAGENDR", "RIDRETH3"]

# Human-readable labels for the app / demo
FEATURE_LABELS = {
    "RIAGENDR": "Gender", "RIDRETH3": "Ethnicity",
    "LBXWBCSI": "White blood cell count", "LBXLYPCT": "Lymphocyte %",
    "LBXNEPCT": "Neutrophil %", "LBXMOPCT": "Monocyte %",
    "LBXRBCSI": "Red blood cell count", "LBXHGB": "Hemoglobin",
    "LBXMCVSI": "Mean cell volume", "LBXRDW": "Red cell distribution width",
    "LBXPLTSI": "Platelet count", "LBXSAL": "Albumin",
    "LBXSCR": "Creatinine", "LBXSGL": "Glucose",
    "LBXSAPSI": "Alkaline phosphatase", "LBXSATSI": "ALT (liver enzyme)",
    "LBXSASSI": "AST (liver enzyme)", "LBXSTB": "Bilirubin",
    "LBXSUA": "Uric acid", "LBXSTP": "Total protein",
    "LBXHSCRP": "C-reactive protein (CRP)", "LBXGH": "HbA1c (blood sugar)",
    "BMXBMI": "BMI", "BMXWAIST": "Waist circumference",
}


def explain(biomarkers: dict, top_n: int = 5) -> list:
    """
    Returns the top N biomarkers driving this person's prediction,
    sorted by absolute impact, as a list of dicts ready for a bar chart.
    """
    quick = is_quick(biomarkers)
    features = quick_model.feature_name_ if quick else FEATURE_COLUMNS
    row = {col: biomarkers[col] for col in features}
    X = pd.DataFrame([row])
    for col in CATEGORICAL_COLUMNS:
        X[col] = X[col].astype("category")

    shap_values = (quick_explainer if quick else explainer)(X)
    values = shap_values.values[0]

    impacts = [
        {
            "feature": features[i],
            "label": FEATURE_LABELS[features[i]],
            "impact_years": round(float(values[i]), 2),
        }
        for i in range(len(features))
    ]

    impacts.sort(key=lambda x: abs(x["impact_years"]), reverse=True)
    return impacts[:top_n]


if __name__ == "__main__":
    df = pd.read_csv("data/processed/clean_dataset.csv")
    sample = df.iloc[0]

    test_input = {col: sample[col] for col in FEATURE_COLUMNS}
    test_input["chronological_age"] = sample["RIDAGEYR"]

    result = explain(test_input, top_n=5)
    print("Top 5 contributing factors:")
    for r in result:
        direction = "increases" if r["impact_years"] > 0 else "decreases"
        print(f"  {r['label']:28} {direction} predicted age by {abs(r['impact_years'])} years")