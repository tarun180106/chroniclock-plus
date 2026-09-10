import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib

df = pd.read_csv("data/processed/clean_dataset.csv")

y = df["RIDAGEYR"]
X = df.drop(columns=["SEQN", "RIDAGEYR"])

# Tell LightGBM which columns are categorical, not continuous
categorical_cols = ["RIAGENDR", "RIDRETH3"]
for col in categorical_cols:
    X[col] = X[col].astype("category")

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

print("Train size:", X_train.shape)
print("Test size: ", X_test.shape)
print()

model = lgb.LGBMRegressor(
    n_estimators=300,
    learning_rate=0.05,
    max_depth=5,
    random_state=42
)

model.fit(
    X_train, y_train,
    categorical_feature=categorical_cols
)

preds = model.predict(X_test)

mae = mean_absolute_error(y_test, preds)
r2 = r2_score(y_test, preds)

print(f"LightGBM MAE: {mae:.2f} years")
print(f"LightGBM R2:  {r2:.3f}")
print()

# Save the model — this is what predict.py will load later
joblib.dump(model, "models/main_model.pkl")
print("Model saved to models/main_model.pkl")

# Save feature importance — useful for your methodology slide
importance = pd.DataFrame({
    "feature": X.columns,
    "importance": model.feature_importances_
}).sort_values("importance", ascending=False)

print()
print("Top 10 most important features:")
print(importance.head(10).to_string(index=False))