"""
Cox regression: does the aging gap predict death from any cause?

The gap is measured against people of the same age and sex, because the age
model estimates low for older people and high for younger ones. It is then
expressed in standard deviations (SD), so 0 is typical and +1 is one SD older.

The Cox models use out-of-fold predictions: each person's biological age comes
from a model that never saw them. The app's own model was trained on most of
these people, which would overstate the result.

Saves models/mortality_model.json, read by src/mortality.py.
"""
import json
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from lifelines import CoxPHFitter, KaplanMeierFitter
from lifelines.statistics import proportional_hazard_test
from sklearn.base import clone
from sklearn.model_selection import KFold, cross_val_predict

sys.path.append("src")
import predict as p
from mortality import reference_terms

clean = pd.read_csv("data/processed/clean_dataset.csv")
survival = pd.read_csv("data/processed/mortality_dataset.csv")[["SEQN", "mortstat", "permth_exm"]]
age = clean["RIDAGEYR"].to_numpy()
male = (clean["RIAGENDR"] == 1).to_numpy(dtype=float)
terms = np.array([reference_terms(a, m) for a, m in zip(age, male)])


def fit_reference(gap):
    """Typical gap for each age and sex, and the spread around it."""
    coef, *_ = np.linalg.lstsq(terms, gap, rcond=None)
    return coef, float((gap - terms @ coef).std())


def fit_cox(z, months_excluded=0):
    df = clean[["SEQN"]].assign(z=z, age=age, male=male).merge(survival, on="SEQN")
    df = df[df["permth_exm"] >= months_excluded].drop(columns="SEQN")
    return CoxPHFitter().fit(df, "permth_exm", "mortstat"), df


def hazard_ratio(cox):
    row = cox.summary.loc["z"]
    return tuple(round(float(np.exp(row[c])), 3) for c in ("coef", "coef lower 95%", "coef upper 95%"))


output = {}
for panel, model, corrector in [
    ("full", p.model, p._bias_corrector),
    ("quick", p.quick_model, p._quick_bias_corrector),
]:
    X = clean[model.feature_name_].copy()
    for col in p.CATEGORICAL_COLUMNS:
        X[col] = X[col].astype("category")

    unseen = cross_val_predict(clone(model), X, age, cv=KFold(5, shuffle=True, random_state=42))
    unseen_gap = corrector.predict(unseen.reshape(-1, 1)) - age
    unseen_coef, unseen_sd = fit_reference(unseen_gap)
    z = (unseen_gap - terms @ unseen_coef) / unseen_sd

    # The app uses the full panel only for dataset participants, whose gaps come
    # from the shipped model, and the short panel only for new, unseen patients.
    if panel == "full":
        coef, sd = fit_reference(corrector.predict(model.predict(X).reshape(-1, 1)) - age)
    else:
        coef, sd = unseen_coef, unseen_sd

    cox, df = fit_cox(z)
    late, late_df = fit_cox(z, months_excluded=6)
    hr, lower, upper = hazard_ratio(cox)
    row = cox.summary.loc["z"]
    print(f"\n=== {panel} panel ===")
    cox.print_summary()
    print("Proportional hazards test, p-values:")
    print(proportional_hazard_test(cox, df, time_transform="rank").summary["p"])
    print("Hazard ratio after dropping the first 6 months:", hazard_ratio(late),
          "deaths:", int(late_df["mortstat"].sum()))

    output[panel] = {
        "coef": float(row["coef"]),
        "se": float(row["se(coef)"]),
        "reference": [float(c) for c in coef],
        "sd_years": sd,
        # Beyond the middle 98% of people there is too little data to extrapolate
        "z_min": float(np.percentile(z, 1)),
        "z_max": float(np.percentile(z, 99)),
        "n_total": len(df),
        "n_deaths": int(df["mortstat"].sum()),
        "mean_months": round(float(df["permth_exm"].mean()), 1),
        "hazard_ratio": hr,
        "ci_lower": lower,
        "ci_upper": upper,
        "p_value": float(row["p"]),
        "concordance": round(float(cox.concordance_index_), 3),
        "hazard_ratio_after_6_months": hazard_ratio(late),
    }

    if panel == "full":
        base = CoxPHFitter().fit(df.drop(columns="z"), "permth_exm", "mortstat")
        output["concordance_age_sex_only"] = round(float(base.concordance_index_), 3)

        plt.figure(figsize=(8, 5))
        groups = pd.qcut(df["z"], 3, labels=["Lowest third", "Middle third", "Highest third"])
        for color, (label, group) in zip(["green", "blue", "red"], df.groupby(groups, observed=True)):
            KaplanMeierFitter().fit(group["permth_exm"], group["mortstat"], label=f"{label} of aging gap") \
                .plot_survival_function(ax=plt.gca(), color=color)
        plt.title("Survival by aging gap, relative to people of the same age and sex")
        plt.xlabel("Months of follow-up")
        plt.ylabel("Survival probability")
        plt.tight_layout()
        plt.savefig("models/survival_plot.png", dpi=150)

with open("models/mortality_model.json", "w") as f:
    json.dump(output, f, indent=2)

columns = ["n_total", "n_deaths", "mean_months", "hazard_ratio", "ci_lower", "ci_upper", "p_value", "concordance"]
pd.DataFrame([{"panel": k, **{c: output[k][c] for c in columns}} for k in ("full", "quick")]) \
    .to_csv("models/cox_results.csv", index=False)
print("\nSaved models/mortality_model.json, cox_results.csv and survival_plot.png")
