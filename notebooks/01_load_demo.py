import pandas as pd

demo = pd.read_sas("data/raw/DEMO_J.xpt", format="xport")

print("Shape:", demo.shape)
print()
print("First 5 SEQN values:")
print(demo["SEQN"].head())
print()
print("Age (RIDAGEYR) summary:")
print(demo["RIDAGEYR"].describe())
print()
print("Adults aged 20+:", (demo["RIDAGEYR"] >= 20).sum())