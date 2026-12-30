import pandas as pd
import numpy as np
import joblib
import sys
from sklearn.linear_model import LinearRegression

sys.path.append("src")
from dimensions import DIMENSIONS
from predict import is_quick

dimension_models = joblib.load("models/dimension_models.pkl")
quick_dimension_models = joblib.load("models/quick_models.pkl")["dimensions"]
_reference_df = pd.read_csv("data/processed/clean_dataset.csv")

NUMERIC_DIMENSIONS = {"metabolic"}
RELATIVE_DIMENSIONS = {"haematological", "immune", "inflammatory"}

AGE_BINS = [20, 30, 40, 50, 60, 70, 81]  # 20s, 30s, ..., 70-80


def _age_bin(age):
    for i in range(len(AGE_BINS) - 1):
        if AGE_BINS[i] <= age < AGE_BINS[i + 1]:
            return i
    return len(AGE_BINS) - 2


def _fit_reference_stats(models):
    """Returns (correctors, bin_residuals), both keyed by dimension name."""
    correctors = {}
    bin_residuals = {}  # dim_name -> {bin_index: array of residuals}
    y_true = _reference_df["RIDAGEYR"]
    age_bins = y_true.apply(_age_bin)

    for dim_name, model in models.items():
        X = _reference_df[model.feature_name_]
        raw_preds = model.predict(X)

        if dim_name in NUMERIC_DIMENSIONS:
            corrector = LinearRegression()
            corrector.fit(raw_preds.reshape(-1, 1), y_true)
            correctors[dim_name] = corrector
        else:
            residuals = raw_preds - y_true.values
            bins_here = {}
            for b in sorted(set(age_bins)):
                bins_here[b] = residuals[age_bins == b]
            bin_residuals[dim_name] = bins_here

    return correctors, bin_residuals


_full_stats = _fit_reference_stats(dimension_models)
_quick_stats = _fit_reference_stats(quick_dimension_models)


def _relative_label(residuals_by_bin: dict, residual: float, chrono_age: float) -> str:
    """Compares this residual to people of a similar age, not the whole population."""
    b = _age_bin(chrono_age)
    peer_residuals = residuals_by_bin.get(b)
    if peer_residuals is None or len(peer_residuals) < 10:
        return "typical aging"  # not enough peers in this bin, stay conservative

    percentile = (peer_residuals < residual).mean() * 100

    if percentile >= 70:
        return "faster aging than typical"
    elif percentile <= 30:
        return "slower aging than typical"
    else:
        return "typical aging"


def predict_dimensions(biomarkers: dict) -> dict:
    """With only the short panel, dimensions it cannot cover are left out."""
    quick = is_quick(biomarkers)
    models = quick_dimension_models if quick else dimension_models
    correctors, bin_residuals = _quick_stats if quick else _full_stats
    chrono_age = biomarkers["chronological_age"]
    results = {}

    for dim_name, model in models.items():
        row = {col: biomarkers[col] for col in model.feature_name_}
        X = pd.DataFrame([row])
        raw_pred = model.predict(X)[0]

        if dim_name in NUMERIC_DIMENSIONS:
            corrected_pred = correctors[dim_name].predict([[raw_pred]])[0]
            gap = corrected_pred - chrono_age
            results[dim_name] = {
                "age": round(float(corrected_pred), 1),
                "gap": round(float(gap), 1),
            }
        else:
            residual = raw_pred - chrono_age
            label = _relative_label(bin_residuals[dim_name], residual, chrono_age)
            results[dim_name] = {
                "label": label,
                "gap": round(float(residual), 1),
            }

    return results


if __name__ == "__main__":
    df = pd.read_csv("data/processed/clean_dataset.csv")
    sample = df.iloc[0]

    all_features = set()
    for feats in DIMENSIONS.values():
        all_features.update(feats)

    test_input = {col: sample[col] for col in all_features}
    test_input["chronological_age"] = sample["RIDAGEYR"]

    result = predict_dimensions(test_input)
    print("Chronological age:", sample["RIDAGEYR"])
    print()
    for dim, r in result.items():
        print(f"{dim:15} {r}")