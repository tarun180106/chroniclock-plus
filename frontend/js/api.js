/* ============================================================
   ChroniClock+ API — api.js
   All backend communication is centralized here.
   ============================================================ */

const API = 'http://localhost:8000';

const Api = {
  /**
   * Fetch a sample participant by index.
   * GET /api/sample/{index}
   */
  async getSample(index) {
    const res = await fetch(`${API}/api/sample/${index}`);
    if (!res.ok) throw new Error(`Failed to load sample: ${res.status}`);
    return res.json();
  },

  /**
   * Run biological age prediction.
   * POST /api/predict
   * Body: BiomarkerInput (all feature columns + chronological_age)
   */
  async predict(biomarkers) {
    const res = await fetch(`${API}/api/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(biomarkers),
    });
    if (!res.ok) throw new Error(`Prediction failed: ${res.status}`);
    return res.json();
  },

  /**
   * Get available what-if features.
   * GET /api/whatif-features
   */
  async getWhatIfFeatures() {
    const res = await fetch(`${API}/api/whatif-features`);
    if (!res.ok) throw new Error(`Failed to load features: ${res.status}`);
    return res.json();
  },

  /**
   * Get slider range for a feature given current value.
   * GET /api/slider-range/{feature}?current_value=X
   */
  async getSliderRange(feature, currentValue) {
    const res = await fetch(
      `${API}/api/slider-range/${feature}?current_value=${currentValue}`
    );
    if (!res.ok) throw new Error(`Failed to load range: ${res.status}`);
    return res.json();
  },

  /**
   * Run what-if simulation.
   * POST /api/whatif
   */
  async whatIf(biomarkers, feature, newValue) {
    const res = await fetch(`${API}/api/whatif`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        biomarkers,
        feature,
        new_value: newValue,
      }),
    });
    if (!res.ok) throw new Error(`Simulation failed: ${res.status}`);
    return res.json();
  },
};

/* ── Connection check ─────────────────────────────────────── */
async function checkApiConnection() {
  try {
    await fetch(`${API}/api/whatif-features`, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
}