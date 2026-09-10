from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import sys
import os
import copy

sys.path.append("src")
from predict import predict, FEATURE_COLUMNS
from predict_dimensions import predict_dimensions
from explain import explain
from whatif import whatif, get_slider_range, SLIDER_BOUNDS

app = FastAPI(title="ChroniClock+ API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class BiomarkerInput(BaseModel):
    chronological_age: float
    RIAGENDR: float
    RIDRETH3: float
    LBXWBCSI: float
    LBXLYPCT: float
    LBXNEPCT: float
    LBXMOPCT: float
    LBXRBCSI: float
    LBXHGB: float
    LBXMCVSI: float
    LBXRDW: float
    LBXPLTSI: float
    LBXSAL: float
    LBXSCR: float
    LBXSGL: float
    LBXSAPSI: float
    LBXSATSI: float
    LBXSASSI: float
    LBXSTB: float
    LBXSUA: float
    LBXSTP: float
    LBXHSCRP: float
    LBXGH: float
    BMXBMI: float
    BMXWAIST: float

class WhatIfInput(BaseModel):
    biomarkers: BiomarkerInput
    feature: str
    new_value: float

def input_to_dict(inp: BiomarkerInput) -> dict:
    return inp.model_dump()


@app.get("/")
def root():
    return FileResponse("frontend/index.html")


@app.get("/api/sample/{idx}")
def get_sample(idx: int):
    import pandas as pd
    df = pd.read_csv("data/processed/clean_dataset.csv")
    idx = max(0, min(idx, len(df) - 1))
    row = df.iloc[idx]
    result = {col: float(row[col]) for col in FEATURE_COLUMNS}
    result["chronological_age"] = float(row["RIDAGEYR"])
    result["total_samples"] = len(df)
    return result


@app.post("/api/predict")
def run_predict(inp: BiomarkerInput):
    biomarkers = input_to_dict(inp)
    result = predict(biomarkers)
    dims = predict_dimensions(biomarkers)
    factors = explain(biomarkers, top_n=6)
    return {
        "prediction": result,
        "dimensions": dims,
        "shap": factors,
    }


@app.post("/api/whatif")
def run_whatif(inp: WhatIfInput):
    biomarkers = input_to_dict(inp.biomarkers)
    result = whatif(biomarkers, inp.feature, inp.new_value)
    return result


@app.get("/api/slider-range/{feature}")
def slider_range(feature: str, current_value: float):
    biomarkers = {f: 0.0 for f in FEATURE_COLUMNS}
    biomarkers[feature] = current_value
    biomarkers["chronological_age"] = 50.0
    rng = get_slider_range(biomarkers, feature)
    return rng


@app.get("/api/whatif-features")
def whatif_features():
    return [
        {"key": k, "label": v["label"]}
        for k, v in SLIDER_BOUNDS.items()
    ]


@app.get("/api/supplements")
def get_supplements():
    return [
        {
            "id": "nad_precursor",
            "name": "NAD+ Precursor (NMN/NR)",
            "description": "Nicotinamide mononucleotide - supports cellular NAD+ levels",
            "mechanism": "NAD+ precursors support mitochondrial function and sirtuin activity. Meta-analysis evidence suggests anti-inflammatory effects via CRP reduction.",
            "evidence": "45 RCTs, n=9256 (Springer Nutrition and Metabolism, 2024)",
            "evidence_level": "Moderate",
            "typical_dose": "250-500 mg/day",
            "duration": "12+ weeks",
            "biomarker_changes": {
                "LBXHSCRP": -0.93,
                "LBXSGL": 2.17,
                "LBXGH": 0.11
            },
            "notes": "CRP reduction is the most consistent finding. Glucose and HbA1c effects are mixed across trials.",
            "color": "#7C6FF7"
        },
        {
            "id": "resveratrol",
            "name": "Trans-Resveratrol",
            "description": "Polyphenol found in red grapes - activates sirtuin pathways",
            "mechanism": "Resveratrol activates SIRT1 and AMPK, reducing NF-kB-mediated inflammation. Most consistent effect is reduction of CRP.",
            "evidence": "35 RCTs meta-analysis (PubMed, 2021); 15 meta-analyses pooled (2022)",
            "evidence_level": "Moderate",
            "typical_dose": "500+ mg/day",
            "duration": "10+ weeks",
            "biomarker_changes": {
                "LBXHSCRP": -0.40,
                "LBXSGL": -3.5
            },
            "notes": "CRP and hs-CRP reduction is well-supported. Glucose effects are more variable.",
            "color": "#34D399"
        },
        {
            "id": "ala",
            "name": "Alpha-Lipoic Acid (ALA)",
            "description": "Potent antioxidant involved in glucose and energy metabolism",
            "mechanism": "ALA enhances insulin signalling, reduces oxidative stress, and suppresses pro-inflammatory cytokines including CRP.",
            "evidence": "41 RCTs meta-analysis (ScienceDirect, 2019); 63 RCTs (ScienceDirect, 2025)",
            "evidence_level": "Moderate-Strong",
            "typical_dose": "300-600 mg/day",
            "duration": "8+ weeks",
            "biomarker_changes": {
                "LBXGH": -0.35,
                "LBXSGL": -6.57,
                "LBXHSCRP": -0.31,
                "BMXBMI": -0.5
            },
            "notes": "Strongest evidence for HbA1c and fasting glucose reduction among these compounds.",
            "color": "#F87171"
        },
        {
            "id": "b_complex",
            "name": "B-Complex (B6, B9, B12)",
            "description": "Essential vitamins supporting methylation and haematological function",
            "mechanism": "B vitamins reduce homocysteine via the methionine cycle. Folate supports RBC production; B12 affects MCV and RDW.",
            "evidence": "13 RCTs, n=14539 (PMC, 2025); 8 RCTs, n=8513 (PMC, 2021)",
            "evidence_level": "Strong",
            "typical_dose": "B6 10mg + B9 1mg + B12 0.4mg/day",
            "duration": "6+ weeks",
            "biomarker_changes": {
                "LBXRDW": -0.3,
                "LBXMCVSI": 1.2,
                "LBXHGB": 0.2
            },
            "notes": "Homocysteine reduction is the strongest documented effect. Haematological effects estimated from folate/B12 physiology.",
            "color": "#FBBF24"
        }
    ]


@app.post("/api/supplement-simulate")
def supplement_simulate(body: dict):
    biomarkers = body.get("biomarkers")
    changes = body.get("biomarker_changes", {})
    if not biomarkers:
        return {"error": "No biomarker data provided"}
    modified = copy.deepcopy(biomarkers)
    for key, delta in changes.items():
        if key in modified:
            modified[key] = modified[key] + delta
    from predict import predict as _predict
    original = _predict(biomarkers)
    simulated = _predict(modified)
    applied = {
        k: {
            "original": biomarkers.get(k),
            "new": modified.get(k),
            "delta": delta
        }
        for k, delta in changes.items() if k in biomarkers
    }
    return {
        "original": original,
        "simulated": simulated,
        "applied_changes": applied,
        "age_change": round(
            simulated["biological_age"] - original["biological_age"], 1
        )
    }


# Mount MUST be last - it is a catch-all
app.mount("/", StaticFiles(directory="frontend"), name="static")