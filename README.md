# ChroniClock+

**AI-Based Biological Age Assessment and Health Intelligence Platform**

ChroniClock+ estimates biological age from routine clinical biomarkers using machine learning, provides SHAP-based explainability, multi-dimensional aging scores, and validates the aging gap against real mortality outcomes.

## Key Results

- LightGBM model: MAE 8.94 years, R² 0.608
- Mortality validation: HR = 1.68 per SD of the aging gap (95% CI 1.38-2.06), p < 0.001, adjusted for age and gender; 112 deaths among 4,836 people
- Dataset: NHANES 2017-2018, n = 4,865 participants

## Features

- Biological age estimation from 24 biomarkers
- Aging gap calculation and interpretation
- SHAP explainability (per-individual biomarker attribution)
- Multi-dimensional aging scores (haematological, immune, inflammatory, metabolic)
- Interactive what-if biomarker simulator
- Longevity supplement impact simulator
- Mortality ratio for each patient, from a Cox proportional hazards model

## Tech Stack

- Backend: Python, FastAPI, LightGBM, SHAP, lifelines
- Frontend: HTML5, CSS3, JavaScript, Chart.js
- Data: NHANES 2017-2018 (CDC public use files)

## Setup

1. Install dependencies:
   pip install -r requirements.txt

2. Run the backend:
   uvicorn backend:app --reload

3. Open browser:
   http://localhost:8000

## Disclaimer

Research prototype. Not intended for clinical diagnosis or treatment decisions.

## Team

Final Year Engineering Project
