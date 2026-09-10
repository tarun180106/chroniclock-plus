import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib
import sys

sys.path.append("src")
from dimensions import DIMENSIONS

df = pd.read_csv("data/processed/clean_dataset.csv")
y = df["RIDAGEYR"]

results = {}
models = {}

for dim_name, features in DIMENSIONS.items():
    print(f"\n=== Training: {dim_name} ===")
    print("Features:", features)

    X = df[features].copy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = lgb.LGBMRegressor(
        n_estimators=200,
        learning_rate=0.05,
        max_depth=4,
        random_state=42,
        verbosity=-1
    )
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    r2 = r2_score(y_test, preds)

    print(f"{dim_name} — MAE: {mae:.2f} years, R2: {r2:.3f}")

    results[dim_name] = {"mae": mae, "r2": r2}
    models[dim_name] = model

# Save all four models in one file
joblib.dump(models, "models/dimension_models.pkl")
print("\nSaved all dimension models to models/dimension_models.pkl")

print("\n=== Summary ===")
for dim_name, r in results.items():
    print(f"{dim_name:15} MAE: {r['mae']:.2f}   R2: {r['r2']:.3f}")