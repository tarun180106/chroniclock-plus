import pandas as pd
import joblib
import numpy as np
from sklearn.linear_model import LinearRegression

# Load once at import time
model = joblib.load("models/main_model.pkl")
quick_model = joblib.load("models/quick_models.pkl")["main"]

# Feature order must match training exactly
FEATURE_COLUMNS = [
    "RIAGENDR", "RIDRETH3",
    "LBXWBCSI", "LBXLYPCT", "LBXNEPCT", "LBXMOPCT",
    "LBXRBCSI", "LBXHGB", "LBXMCVSI", "LBXRDW", "LBXPLTSI",
    "LBXSAL", "LBXSCR", "LBXSGL", "LBXSAPSI",
    "LBXSATSI", "LBXSASSI", "LBXSTB", "LBXSUA", "LBXSTP",
    "LBXHSCRP", "LBXGH", "BMXBMI", "BMXWAIST"
]

CATEGORICAL_COLUMNS = ["RIAGENDR", "RIDRETH3"]


def is_quick(biomarkers: dict) -> bool:
    """True if only the short panel is available, so the quick models apply."""
    return any(col not in biomarkers for col in FEATURE_COLUMNS)


def _fit_bias_correction(model):
    """
    Fits a linear correction for regression-to-the-mean bias.
    Trains a small LinearRegression: predicted_age -> actual_age,
    using the same data the model was trained on.
    """
    df = pd.read_csv("data/processed/clean_dataset.csv")
    X = df[model.feature_name_].copy()
    for col in CATEGORICAL_COLUMNS:
        X[col] = X[col].astype("category")
    y_true = df["RIDAGEYR"]

    y_pred_raw = model.predict(X)

    corrector = LinearRegression()
    corrector.fit(y_pred_raw.reshape(-1, 1), y_true)
    return corrector


# Fit the correction once at import time
_bias_corrector = _fit_bias_correction(model)
_quick_bias_corrector = _fit_bias_correction(quick_model)


def predict(biomarkers: dict) -> dict:
    """
    Takes a dict of biomarker values for one person, returns
    predicted biological age and aging gap.

    Required keys in `biomarkers`: "chronological_age" (the person's real
    age, for the gap), gender, ethnicity and the short panel. The full model
    is used when every name in FEATURE_COLUMNS is present.
    """
    quick = is_quick(biomarkers)
    active_model = quick_model if quick else model
    corrector = _quick_bias_corrector if quick else _bias_corrector
    chrono_age = biomarkers["chronological_age"]

    row = {col: biomarkers[col] for col in active_model.feature_name_}
    X = pd.DataFrame([row])
    for col in CATEGORICAL_COLUMNS:
        X[col] = X[col].astype("category")

    raw_pred = active_model.predict(X)[0]
    corrected_pred = corrector.predict([[raw_pred]])[0]

    gap = corrected_pred - chrono_age

    return {
        "chronological_age": float(chrono_age),
        "biological_age_raw": round(float(raw_pred), 1),
        "biological_age": round(float(corrected_pred), 1),
        "aging_gap": round(float(gap), 1),
        "interpretation": (
            "accelerated" if gap > 2 else
            "decelerated" if gap < -2 else
            "typical"
        )
    }


if __name__ == "__main__":
    # Quick manual test using one real row from the dataset
    df = pd.read_csv("data/processed/clean_dataset.csv")
    sample = df.iloc[0]

    test_input = {col: sample[col] for col in FEATURE_COLUMNS}
    test_input["chronological_age"] = sample["RIDAGEYR"]

    result = predict(test_input)
    print("Test input chronological age:", sample["RIDAGEYR"])
    print()
    print("Result:", result)