import pandas as pd

# Load each file, keeping only SEQN + the variables we actually need
demo = pd.read_sas("data/raw/DEMO_J.xpt", format="xport")[
    ["SEQN", "RIDAGEYR", "RIAGENDR", "RIDRETH3", "RIDEXPRG"]
]

cbc = pd.read_sas("data/raw/CBC_J.xpt", format="xport")[
    ["SEQN", "LBXWBCSI", "LBXLYPCT", "LBXNEPCT", "LBXMOPCT",
     "LBXRBCSI", "LBXHGB", "LBXMCVSI", "LBXRDW", "LBXPLTSI"]
]

biopro = pd.read_sas("data/raw/BIOPRO_J.xpt", format="xport")[
    ["SEQN", "LBXSAL", "LBXSCR", "LBXSGL", "LBXSAPSI",
     "LBXSATSI", "LBXSASSI", "LBXSTB", "LBXSUA", "LBXSTP"]
]

hscrp = pd.read_sas("data/raw/HSCRP_J.xpt", format="xport")[
    ["SEQN", "LBXHSCRP"]
]

ghb = pd.read_sas("data/raw/GHB_J.xpt", format="xport")[
    ["SEQN", "LBXGH"]
]

bmx = pd.read_sas("data/raw/BMX_J.xpt", format="xport")[
    ["SEQN", "BMXBMI", "BMXWAIST"]
]

# Merge step by step, printing the shape after each join
merged = demo.merge(cbc, on="SEQN", how="inner")
print("After DEMO + CBC:", merged.shape)

merged = merged.merge(biopro, on="SEQN", how="inner")
print("After + BIOPRO:  ", merged.shape)

merged = merged.merge(hscrp, on="SEQN", how="inner")
print("After + HSCRP:   ", merged.shape)

merged = merged.merge(ghb, on="SEQN", how="inner")
print("After + GHB:     ", merged.shape)

merged = merged.merge(bmx, on="SEQN", how="inner")
print("After + BMX:     ", merged.shape)

# Keep adults only, exclude pregnant participants (biomarkers shift in pregnancy)
merged = merged[merged["RIDAGEYR"] >= 20]
merged = merged[merged["RIDEXPRG"] != 1]

print()
print("Final shape (adults, not pregnant):", merged.shape)
print()
print(merged.head())

merged.to_csv("data/processed/raw_merged.csv", index=False)
print()
print("Saved to data/processed/raw_merged.csv")