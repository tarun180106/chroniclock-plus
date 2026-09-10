import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import matplotlib.pyplot as plt

df = pd.read_csv("data/processed/clean_dataset.csv")

y = df["RIDAGEYR"]
X = df.drop(columns=["SEQN", "RIDAGEYR"])

categorical_cols = ["RIAGENDR", "RIDRETH3"]
for col in categorical_cols:
    X[col] = X[col].astype("category")

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

model = lgb.LGBMRegressor(
    n_estimators=300, learning_rate=0.05, max_depth=5, random_state=42
)
model.fit(X_train, y_train, categorical_feature=categorical_cols)

preds = model.predict(X_test)
mae = mean_absolute_error(y_test, preds)
r2 = r2_score(y_test, preds)

plt.figure(figsize=(7, 7))
plt.scatter(y_test, preds, alpha=0.4, s=15)
plt.plot([0, 80], [0, 80], "r--", label="Perfect prediction")
plt.xlabel("Chronological Age (actual)")
plt.ylabel("Predicted Biological Age")
plt.title(f"ChroniClock+ Model — MAE: {mae:.2f} yrs, R²: {r2:.3f}")
plt.legend()
plt.tight_layout()
plt.savefig("models/evaluation_plot.png", dpi=150)
print("Saved to models/evaluation_plot.png")
plt.show()