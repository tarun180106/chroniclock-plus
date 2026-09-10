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