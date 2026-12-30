"""
Mortality ratio for one person, from the Cox model in notebooks/13_cox_mortality.py.

It is a hazard ratio: 1.3 means a 30% higher rate of death from any cause than a
typical person of the same age and sex in the study.
"""
import json
import math

from predict import is_quick

with open("models/mortality_model.json") as f:
    MORTALITY_MODEL = json.load(f)


def reference_terms(age: float, male: float) -> list:
    """Inputs of the regression that gives the typical gap for an age and sex."""
    return [1.0, age, age ** 2, male]


def mortality_ratio(biomarkers: dict, prediction: dict) -> dict:
    m = MORTALITY_MODEL["quick" if is_quick(biomarkers) else "full"]
    age = biomarkers["chronological_age"]
    male = float(biomarkers["RIAGENDR"] == 1)

    typical_gap = sum(c * t for c, t in zip(m["reference"], reference_terms(age, male)))
    z = (prediction["aging_gap"] - typical_gap) / m["sd_years"]
    capped = min(max(z, m["z_min"]), m["z_max"])
    low, high = sorted(math.exp((m["coef"] + s * 1.96 * m["se"]) * capped) for s in (-1, 1))
    return {
        "ratio": round(math.exp(m["coef"] * capped), 2),
        "ci_lower": round(low, 2),
        "ci_upper": round(high, 2),
        "typical_biological_age": round(age + typical_gap, 1),
        "capped": capped != z,
    }
