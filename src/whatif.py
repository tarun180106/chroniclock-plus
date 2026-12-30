import pandas as pd
import numpy as np
import sys

sys.path.append("src")
from predict import predict

# Max distance a slider may move from the person's actual value.
# Keeps counterfactuals near the training data distribution.
SLIDER_BOUNDS = {
    "LBXGH":    {"label": "HbA1c (%)",                "delta": 0.5,  "step": 0.1},
    "BMXBMI":   {"label": "BMI",                      "delta": 3.0,  "step": 0.5},
    "BMXWAIST": {"label": "Waist circumference (cm)", "delta": 8.0,  "step": 1.0},
    "LBXHSCRP": {"label": "CRP (mg/L)",               "delta": 1.0,  "step": 0.1},
    "LBXSGL":   {"label": "Glucose (mg/dL)",          "delta": 15.0, "step": 5.0},
    "LBXSCR":   {"label": "Creatinine (mg/dL)",       "delta": 0.2,  "step": 0.1},
}


def get_slider_range(biomarkers: dict, feature: str) -> dict:
    """Returns the allowed slider range for this person and feature."""
    bounds = SLIDER_BOUNDS[feature]
    current = float(biomarkers[feature])
    # No biomarker can go below zero. Whole steps keep the slider on `current`.
    down = bounds["step"] * int(min(bounds["delta"], current) / bounds["step"] + 1e-9)
    return {
        "label": bounds["label"],
        "current": current,
        "min": round(current - down, 2),
        "max": round(current + bounds["delta"], 2),
        "step": bounds["step"],
    }


def _smoothed_prediction(biomarkers: dict, feature: str, value: float) -> float:
    """
    Averages predictions across a small neighbourhood around `value`
    to smooth out LightGBM's step-function noise.
    """
    step = SLIDER_BOUNDS[feature]["step"]
    offsets = [-step, 0.0, step]
    preds = []
    for off in offsets:
        modified = biomarkers.copy()
        modified[feature] = value + off
        preds.append(predict(modified)["biological_age"])
    return float(np.mean(preds))


def whatif(biomarkers: dict, changed_feature: str, new_value: float) -> dict:
    if changed_feature not in SLIDER_BOUNDS:
        raise ValueError(f"{changed_feature} is not a supported what-if slider")

    rng = get_slider_range(biomarkers, changed_feature)
    clamped = max(rng["min"], min(rng["max"], float(new_value)))
    was_clamped = abs(clamped - float(new_value)) > 1e-9

    original_age = _smoothed_prediction(
        biomarkers, changed_feature, float(biomarkers[changed_feature])
    )
    new_age = _smoothed_prediction(biomarkers, changed_feature, clamped)
    change = new_age - original_age

    return {
        "changed_feature": changed_feature,
        "label": rng["label"],
        "original_value": round(float(biomarkers[changed_feature]), 2),
        "new_value": round(clamped, 2),
        "clamped": was_clamped,
        "original_biological_age": round(original_age, 1),
        "new_biological_age": round(new_age, 1),
        "age_change": round(change, 1),
        "caveat": (
            "Directional estimate only. Assumes all other biomarkers stay "
            "fixed, which is unrealistic in practice — magnitudes should not "
            "be read as precise predictions."
        ),
    }


if __name__ == "__main__":
    df = pd.read_csv("data/processed/clean_dataset.csv")
    sample = df.iloc[0]

    from predict import FEATURE_COLUMNS
    test_input = {col: sample[col] for col in FEATURE_COLUMNS}
    test_input["chronological_age"] = sample["RIDAGEYR"]

    rng = get_slider_range(test_input, "LBXGH")
    print(f"Slider range for {rng['label']}: "
          f"{rng['min']} to {rng['max']} (current {rng['current']})")
    print()

    result = whatif(test_input, "LBXGH", rng["min"])
    print(f"{result['label']}: {result['original_value']} -> {result['new_value']}")
    print(f"Biological age: {result['original_biological_age']} -> "
          f"{result['new_biological_age']} "
          f"({result['age_change']:+.1f} years)")