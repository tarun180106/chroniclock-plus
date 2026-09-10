import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score

df = pd.read_csv("data/processed/clean_dataset.csv")

# Target = chronological age. Features = everything except ID and target.
y = df["RIDAGEYR"]
X = df.drop(columns=["SEQN", "RIDAGEYR"])

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

print("Train size:", X_train.shape)
print("Test size: ", X_test.shape)
print()

model = LinearRegression()
model.fit(X_train, y_train)

preds = model.predict(X_test)

mae = mean_absolute_error(y_test, preds)
r2 = r2_score(y_test, preds)

print(f"Baseline MAE: {mae:.2f} years")
print(f"Baseline R2:  {r2:.3f}")