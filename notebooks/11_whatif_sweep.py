import pandas as pd
import sys

sys.path.append("src")
from predict import predict, FEATURE_COLUMNS

df = pd.read_csv("data/processed/clean_dataset.csv")
sample = df.iloc[0]

test_input = {col: sample[col] for col in FEATURE_COLUMNS}
test_input["chronological_age"] = sample["RIDAGEYR"]

print("Sweeping LBXGH (HbA1c) from 5.0 to 7.0:\n")
for gh in [5.0, 5.3, 5.5, 5.7, 5.9, 6.0, 6.2, 6.5, 6.8, 7.0]:
    modified = test_input.copy()
    modified["LBXGH"] = gh
    result = predict(modified)
    print(f"HbA1c={gh:.1f}  ->  biological age: {result['biological_age']}")