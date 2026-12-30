/* ============================================================
   ChroniClock+ Simulator — simulator.js
   ============================================================ */

const $ = (id) => document.getElementById(id);
const slider = $('bioSlider');
const select = $('featureSelect');

let debounceTimer = null;
let requestId = 0; // the latest request wins when several overlap

if (AppState.load()) {
  renderPerson($('person'));
  initSimulator();
} else {
  showNoData($('simulatorContent'));
}

async function initSimulator() {
  const { prediction } = AppState.lastResult;
  $('origBioAge').textContent = fmt(prediction.biological_age);
  renderEffect(0);

  try {
    const features = (await Api.getWhatIfFeatures())
      .filter((f) => f.key in AppState.currentBiomarkers);
    select.innerHTML = features
      .map((f) => `<option value="${f.key}">${f.label}</option>`).join('');
    await selectFeature();
  } catch (err) {
    showApiError($('simulatorContent'), err.message);
    return;
  }

  select.addEventListener('change', () =>
    selectFeature().catch((err) => { $('simCaveat').textContent = err.message; }));
  slider.addEventListener('input', () => {
    renderValue();
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSimulation, 200);
  });
}

async function selectFeature() {
  clearTimeout(debounceTimer);
  const feature = select.value;
  const range = await Api.getSliderRange(feature, AppState.currentBiomarkers[feature]);
  if (feature !== select.value) return;

  slider.min = range.min;
  slider.max = range.max;
  slider.step = range.step;
  slider.value = range.current;
  $('sliderMin').textContent = fmtLab(range.min);
  $('sliderMax').textContent = fmtLab(range.max);
  renderValue();
  await runSimulation();
}

function renderValue() {
  const value = Number(slider.value);
  const { unit } = REFERENCE_RANGES[select.value];
  $('sliderValDisplay').textContent = `${fmtLab(value)} ${unit}`;
  $('referenceBar').innerHTML =
    rangeRuler(select.value, value, AppState.currentBiomarkers.RIAGENDR);
}

async function runSimulation() {
  const id = ++requestId;
  try {
    const result = await Api.whatIf(
      AppState.currentBiomarkers, select.value, Number(slider.value));
    if (id !== requestId) return;
    renderEffect(result.age_change);
    $('simCaveat').textContent =
      'A direction, not a precise prediction. In practice, biomarkers rarely change one at a time.';
  } catch (err) {
    if (id === requestId) $('simCaveat').textContent = `The simulation failed: ${err.message}`;
  }
}

/** The change is applied to the headline estimate, so both pages show the same age. */
function renderEffect(change) {
  const { biological_age: current, chronological_age: actual } = AppState.lastResult.prediction;
  const tone = ageClass(change);
  $('simBioAge').textContent = fmt(current + change);
  $('simBioAge').className = tone;
  $('simChange').innerHTML = `${fmtSigned(change)} <small>years</small>`;
  $('simChange').className = tone;
  $('simScale').innerHTML = ageScale(actual, current + change);
}
