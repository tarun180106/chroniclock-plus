"""
Trains the short-panel models used when a new patient is entered by hand.

QUICK_BIOMARKERS are the 10 biomarkers with the largest mean |SHAP| in the
main model (ranked on the training split). Test MAE by panel size:
    5 -> 10.25   8 -> 9.76   10 -> 9.38   12 -> 9.32   16 -> 9.14   22 -> 8.94
Beyond 10, each extra lab test buys very little accuracy.
"""
import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib
import sys

sys.path.append("src")
from dimensions import DIMENSIONS, QUICK_BIOMARKERS, QUICK_DIMENSIONS

CATEGORICAL_COLUMNS = ["RIAGENDR", "RIDRETH3"]

df = pd.read_csv("data/processed/clean_dataset.csv")
y = df["RIDAGEYR"]


def train(name, features, **params):
    X = df[features].copy()
    for col in CATEGORICAL_COLUMNS:
        if col in X:
            X[col] = X[col].astype("category")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    model = lgb.LGBMRegressor(
        learning_rate=0.05, random_state=42, verbosity=-1, **params
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    print(f"{name:15} MAE: {mean_absolute_error(y_test, preds):.2f}   "
          f"R2: {r2_score(y_test, preds):.3f}   {features}")
    return model


# Same hyperparameters as the full models (05 and 09)
main = train("main", CATEGORICAL_COLUMNS + QUICK_BIOMARKERS,
             n_estimators=300, max_depth=5)
dimensions = {
    name: train(name, [f for f in DIMENSIONS[name] if f in QUICK_BIOMARKERS],
                n_estimators=200, max_depth=4)
    for name in QUICK_DIMENSIONS
}

joblib.dump({"main": main, "dimensions": dimensions}, "models/quick_models.pkl")
print("Saved to models/quick_models.pkl")
