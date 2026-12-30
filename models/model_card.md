# ChroniClock+ Model Card — Core Biological Age Model

## Dataset
- Source: NHANES 2017–2018 (cycle J)
- Files merged: DEMO_J, CBC_J, BIOPRO_J, HSCRP_J, GHB_J, BMX_J
- Merge key: SEQN
- Raw merged rows: 5,210 (adults 20+, non-pregnant)
- Final clean rows: 4,865 (after removing >20% missing, median imputation for remainder)
- Features: 24 (demographic + haematological + biochemistry + inflammatory + metabolic)

## Model
- Algorithm: LightGBM Regressor (300 estimators, max_depth=5, lr=0.05)
- Target: RIDAGEYR (chronological age)
- Train/test split: 80/20, random_state=42
- Train size: 3,892 | Test size: 973

## Performance
| Model              | MAE (years) | R²    |
|---------------------|-------------|-------|
| Linear Regression (baseline) | 11.56 | 0.384 |
| LightGBM (final)             | 8.94  | 0.608 |

## Short-Panel Model (new patients entered by hand)
- Inputs: gender, ethnicity and the 10 biomarkers with the largest mean |SHAP|:
  HbA1c, waist, BMI, ALT, MCV, AST, creatinine, glucose, RDW, platelets
- Same algorithm, hyperparameters and split; trained by notebooks/14_train_quick_model.py
- MAE 9.38 years, R² 0.565 (full model: 8.94, 0.608)
- Its own mortality hazard ratio is 1.65 (1.34-2.03), see below

## Mortality Ratio (Cox regression)
- Trained by notebooks/13_cox_mortality.py, applied by src/mortality.py
- Outcome: death from any cause to December 2019 (NCHS linked mortality file);
  4,836 people, 112 deaths, 23.5 months mean follow-up
- Inputs: aging gap relative to people of the same age and gender (in SD), age, gender
- Uses out-of-fold biological ages, so nobody is scored by a model that saw them
- Full model: HR 1.68 per SD (95% CI 1.38-2.06), concordance 0.833
  (0.809 with age and gender alone)
- The proportional hazards assumption does not hold for the gap (p = 0.006): the
  effect weakens with time. Without the first 6 months, HR is 1.59 (1.26-2.00)
- The per-patient interval covers the Cox coefficient only, not the error of the
  age estimate. Gaps outside the middle 98% of the data are held at the limit

## Bias Correction
- Raw model shows regression-to-the-mean: overestimates age in young
  participants, underestimates in older participants (visible in
  predicted-vs-actual scatter plot).
- Corrected via a secondary linear regression mapping raw predictions
  to true age, applied in predict.py before reporting the aging gap.

## Top Predictive Features
1. BMXWAIST (waist circumference)
2. BMXBMI (body mass index)
3. LBXSATSI (ALT — liver enzyme)
4. LBXPLTSI (platelet count)
5. LBXSCR (creatinine)

## Limitations
- Model-derived, research-prototype score — not clinically validated.
- Predictions lean heavily on body composition markers over classic
  aging biomarkers (HbA1c ranks 9th in importance).
- Cross-sectional data (NHANES): the model predicts age-typical
  biomarker patterns, not a validated longitudinal aging process.
- Sample restricted to participants with complete fasting biochemistry
  data, which may not represent the full US population.