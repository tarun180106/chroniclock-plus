/* ============================================================
   ChroniClock+ Simulator — simulator.js
   ============================================================ */

let wiFeatures = [];
let currentRange = null;
let currentBiomarkers = null;
let debounceTimer = null;

document.addEventListener('DOMContentLoaded', async () => {
  const hasData = AppState.load();

  if (!hasData) {
    showNoDataState();
    return;
  }

  await initSimulator();
});

function showNoDataState() {
  const container = document.getElementById('simulatorContent');
  if (!container) return;
  container.innerHTML = `
    <div class="empty-state">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3
             0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75
             0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3
             0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0
             01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"/>
      </svg>
      <h3>No analysis data available</h3>
      <p>Run a biological age analysis first, then return here to simulate changes.</p>
      <a href="analysis.html" class="btn btn-primary" style="margin-top:8px">Go to Analysis</a>
    </div>`;
}

async function initSimulator() {
  try {
    // Load participant #0 if no session data
    if (!currentBiomarkers) {
      currentBiomarkers = await Api.getSample(0);
    }
    wiFeatures = await Api.getWhatIfFeatures();
    populateFeatureSelect();
    await updateSliderRange();
    setBaselineValues();
  } catch (err) {
    const c = document.getElementById('simulatorContent');
    if (c) showApiError(c, err.message);
  }

  document.getElementById('featureSelect')
    ?.addEventListener('change', async () => {
      await updateSliderRange();
    });

  document.getElementById('bioSlider')
    ?.addEventListener('input', () => {
      updateSliderDisplay();
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runSimulation, 350);
    });
}

function populateFeatureSelect() {
  const sel = document.getElementById('featureSelect');
  if (!sel) return;
  sel.innerHTML = wiFeatures.map(f =>
    `<option value="${f.key}">${f.label}</option>`
  ).join('');
}


async function updateSliderRange() {
  const sel = document.getElementById('featureSelect');
  const slider = document.getElementById('bioSlider');
  if (!sel || !slider) return;

  const feature = sel.value;
  const currentVal = currentBiomarkers?.[feature] ?? currentRange?.current ?? 0;

  try {
    currentRange = await Api.getSliderRange(feature, currentVal);
    slider.min   = currentRange.min;
    slider.max   = currentRange.max;
    slider.step  = currentRange.step;
    slider.value = currentRange.current;
    updateSliderDisplay();

    const barEl = document.getElementById('referenceBar');
    if (barEl) {
      const ref = REFERENCE_RANGES[feature];
      if (ref) {
        barEl.innerHTML = `
          <div style="margin-top:16px;padding:12px;background:var(--bg-overlay);
                      border-radius:var(--r-sm);border:1px solid var(--border);">
            <div style="font-size:11px;color:var(--text-muted);
                        text-transform:uppercase;letter-spacing:0.6px;
                        margin-bottom:8px;">Clinical reference range</div>
            ${getRangeBar(feature, parseFloat(currentVal))}
            <div style="font-size:10.5px;color:var(--text-muted);margin-top:8px;">
              Normal: ${ref.min}–${ref.max} ${ref.unit}
              &nbsp;·&nbsp;
              Slider bounded to ±${(currentRange.max - currentRange.current).toFixed(1)}
              around participant's actual value
            </div>
          </div>`;
      } else {
        barEl.innerHTML = '';
      }
    }
    await runSimulation();
  } catch(e) { console.error(e); }
}

function updateSliderDisplay() {
  const slider = document.getElementById('bioSlider');
  if (!slider || !currentRange) return;

  const val = parseFloat(slider.value);
  const pct = ((val - currentRange.min) / (currentRange.max - currentRange.min)) * 100;

  slider.style.background =
    `linear-gradient(to right, var(--violet) ${pct}%, var(--bg-subtle) ${pct}%)`;

  const display = document.getElementById('sliderValDisplay');
  if (display) display.textContent = val.toFixed(2);

  const newValEl = document.getElementById('simNewVal');
  if (newValEl) newValEl.textContent = val.toFixed(2);

  // Update min/max labels
  const minEl = document.getElementById('sliderMin');
  const maxEl = document.getElementById('sliderMax');
  if (minEl) minEl.textContent = parseFloat(currentRange.min).toFixed(1);
  if (maxEl) maxEl.textContent = parseFloat(currentRange.max).toFixed(1);
}

async function runSimulation() {
  const slider = document.getElementById('bioSlider');
  const sel = document.getElementById('featureSelect');
  if (!slider || !sel || !AppState.currentBiomarkers) return;

  const feature  = sel.value;
  const newValue = parseFloat(slider.value);

  try {
    const result = await Api.whatIf(AppState.currentBiomarkers, feature, newValue);
    renderResult(result);
  } catch {}
}

function setBaselineValues() {
  if (!AppState.lastResult) return;
  const baseline = AppState.lastResult.prediction.biological_age;

  const origEl = document.getElementById('origBioAge');
  if (origEl) origEl.textContent = fmtAge(baseline);
}

function renderResult(wi) {
  const newAgeEl = document.getElementById('simBioAge');
  const changeEl = document.getElementById('simChange');
  const caveatEl = document.getElementById('simCaveat');
  const origEl   = document.getElementById('origBioAge');

  if (origEl) origEl.textContent = fmtAge(wi.original_biological_age);

  if (newAgeEl) {
    newAgeEl.textContent = fmtAge(wi.new_biological_age);
    newAgeEl.style.color = gapColor(wi.new_biological_age - wi.original_biological_age);
  }

  if (changeEl) {
    const ch = wi.age_change;
    changeEl.textContent = (ch >= 0 ? '+' : '') + ch.toFixed(1) + ' yrs';
    changeEl.style.color = ch > 0.5 ? 'var(--coral)' : ch < -0.5 ? 'var(--emerald)' : 'var(--amber)';
  }

  if (caveatEl) caveatEl.textContent = wi.caveat;
}