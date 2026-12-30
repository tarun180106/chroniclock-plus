"""
Defines which biomarkers belong to each ChroniClock+ aging dimension.
Shared reference — used by training scripts and the app.
"""

DIMENSIONS = {
    "haematological": ["LBXWBCSI", "LBXRBCSI", "LBXHGB", "LBXMCVSI", "LBXRDW", "LBXPLTSI"],
    "immune": ["LBXLYPCT", "LBXNEPCT", "LBXMOPCT", "LBXWBCSI"],
    "inflammatory": ["LBXHSCRP", "LBXSTP", "LBXSAL"],
    "metabolic": ["LBXSGL", "LBXGH", "BMXBMI", "BMXWAIST", "LBXSCR",
                  "LBXSUA", "LBXSAPSI", "LBXSATSI", "LBXSASSI", "LBXSTB"],
}

# Short panel for patients entered by hand: the biomarkers that contribute most
# to the main model. Selection is documented in notebooks/14_train_quick_model.py.
QUICK_BIOMARKERS = [
    "LBXGH", "BMXWAIST", "BMXBMI", "LBXSATSI", "LBXMCVSI",
    "LBXSASSI", "LBXSCR", "LBXSGL", "LBXRDW", "LBXPLTSI",
]

# Dimensions the short panel still covers well enough to score.
QUICK_DIMENSIONS = ["haematological", "metabolic"]
