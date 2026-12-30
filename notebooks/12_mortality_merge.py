import pandas as pd
import numpy as np

mort = pd.read_fwf(
    "data/raw/NHANES_2017_2018_MORT_2019_PUBLIC.dat",
    colspecs=[
        (0, 6),    # SEQN
        (14, 15),  # ELIGSTAT
        (15, 16),  # MORTSTAT
        (42, 45),  # PERMTH_INT (columns 43-45 in the CDC layout)
        (45, 48),  # PERMTH_EXM (columns 46-48)
    ],
    names=["SEQN", "eligstat", "mortstat", "permth_int", "permth_exm"],
    header=None,
    na_values=[" ", "", "."]   # treat "." as NaN this time
)

print("Raw shape:", mort.shape)
print()
print("ELIGSTAT counts:")
print(mort["eligstat"].value_counts(dropna=False))
print()
print("MORTSTAT counts:")
print(mort["mortstat"].value_counts(dropna=False))

# Keep eligible adults only
mort = mort[mort["eligstat"] == 1].copy()

# Force numeric
mort["mortstat"] = pd.to_numeric(mort["mortstat"], errors="coerce")
mort["permth_exm"] = pd.to_numeric(mort["permth_exm"], errors="coerce")

print()
print("After eligible filter:", mort.shape)
print("Deaths in eligible:", int(mort["mortstat"].sum()))

# Merge with clean dataset
df = pd.read_csv("data/processed/clean_dataset.csv")
merged = df.merge(
    mort[["SEQN", "mortstat", "permth_exm"]],
    on="SEQN",
    how="inner"
)

print()
print("After merging with clean dataset:", merged.shape)
print("Deaths in merged cohort:", int(merged["mortstat"].sum()))
print("Alive in merged cohort: ", int((merged["mortstat"] == 0).sum()))
print()
print("Follow-up months summary:")
print(merged["permth_exm"].describe())

# Drop missing survival data
merged = merged.dropna(subset=["permth_exm", "mortstat"])
print()
print("Final shape:", merged.shape)

merged.to_csv("data/processed/mortality_dataset.csv", index=False)
print("Saved to data/processed/mortality_dataset.csv")