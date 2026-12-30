/* ============================================================
   ChroniClock+ Analysis — analysis.js
   ============================================================ */

let totalSamples = 4865;
let currentIdx = 0;

// Biomarkers here must match QUICK_BIOMARKERS in src/dimensions.py
const PATIENT_FIELD_GROUPS = [
  ['Patient details', ['chronological_age', 'RIAGENDR', 'RIDRETH3', 'BMXBMI', 'BMXWAIST']],
  ['Blood sugar, kidney and liver', ['LBXGH', 'LBXSGL', 'LBXSCR', 'LBXSATSI', 'LBXSASSI']],
  ['Blood count', ['LBXMCVSI', 'LBXRDW', 'LBXPLTSI']],
];

// NHANES category codes used in training
const PATIENT_SELECTS = {
  RIAGENDR: { label: 'Gender', options: [[1, 'Male'], [2, 'Female']] },
  RIDRETH3: { label: 'Ethnicity', options: [
    [1, 'Mexican American'], [2, 'Other Hispanic'], [3, 'Non-Hispanic White'],
    [4, 'Non-Hispanic Black'], [6, 'Non-Hispanic Asian'], [7, 'Other or multiracial'],
  ] },
};

function patientFieldHtml(key) {
  const select = PATIENT_SELECTS[key];
  if (select) {
    return `
      <div class="field">
        <label for="f_${key}">${select.label}</label>
        <select id="f_${key}" name="${key}" required>
          <option value="">Select…</option>
          ${select.options.map(([v, text]) => `<option value="${v}">${text}</option>`).join('')}
        </select>
      </div>`;
  }
  const ref = REFERENCE_RANGES[key];
  const label = !ref ? 'Age (years)'
    : `${ref.label} (${ref.unit})`;
  const hint = ref ? `Normal ${ref.min}–${ref.max}` : '';
  return `
    <div class="field">
      <label for="f_${key}">${label}</label>
      <input type="number" id="f_${key}" name="${key}" step="any" required
             placeholder="${hint}"/>
    </div>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  const slider = document.getElementById('sampleSlider');
  const idxDisplay = document.getElementById('idxDisplay');
  const analyseBtn = document.getElementById('analyseBtn');
  const resultsSection = document.getElementById('resultsSection');
  const emptyState = document.getElementById('emptyState');

  if (!slider || !analyseBtn) return;

  slider.addEventListener('input', () => {
    currentIdx = parseInt(slider.value);
    idxDisplay.textContent = `Participant #${String(currentIdx + 1).padStart(4, '0')}`;
  });

  const form = document.getElementById('patientForm');
  const errorBox = document.getElementById('analysisError');
  let runId = 0; // lets a mode switch discard a request still in flight

  document.getElementById('patientFields').innerHTML = PATIENT_FIELD_GROUPS.map(
    ([title, keys]) => `
      <fieldset class="field-group">
        <legend>${title}</legend>
        <div class="field-grid">${keys.map(patientFieldHtml).join('')}</div>
      </fieldset>`
  ).join('');

  // The server enforces the same limits, so the form still works without these
  Api.getInputRanges().then(ranges => {
    for (const [key, r] of Object.entries(ranges)) {
      if (!form.elements[key]) continue;
      form.elements[key].min = r.min;
      form.elements[key].max = r.max;
    }
  }).catch(() => {});

  document.getElementById('modeExisting').addEventListener('click', () => setMode(false));
  document.getElementById('modeNew').addEventListener('click', () => setMode(true));

  analyseBtn.addEventListener('click', analyseParticipant);

  form.addEventListener('submit', e => {
    e.preventDefault();
    const patient = { is_new_patient: true };
    new FormData(form).forEach((value, key) => { patient[key] = Number(value); });
    runAnalysis(async () => patient, document.getElementById('patientSubmit'));
  });
  form.addEventListener('reset', () => {
    if (AppState.currentBiomarkers?.is_new_patient) AppState.clear();
    clearResults();
  });

  // Coming back to this page keeps an entered patient; otherwise auto-run
  if (AppState.load() && AppState.currentBiomarkers.is_new_patient && AppState.lastResult) {
    setMode(true);
    for (const [key, value] of Object.entries(AppState.currentBiomarkers)) {
      if (form.elements[key]) form.elements[key].value = value;
    }
    renderResults(AppState.currentBiomarkers, AppState.lastResult);
    emptyState.style.display = 'none';
    resultsSection.style.display = 'block';
  } else {
    await analyseParticipant();
  }

  function setMode(isNew) {
    form.style.display = isNew ? 'block' : 'none';
    document.getElementById('participantPicker').style.display = isNew ? 'none' : 'flex';
    document.getElementById('modeExisting').setAttribute('aria-pressed', String(!isNew));
    document.getElementById('modeNew').setAttribute('aria-pressed', String(isNew));
    clearResults();
  }

  function clearResults() {
    runId++;
    errorBox.style.display = 'none';
    resultsSection.style.display = 'none';
    emptyState.style.display = 'block';
  }

  function analyseParticipant() {
    return runAnalysis(async () => {
      const sample = await Api.getSample(currentIdx);
      totalSamples = sample.total_samples || 4865;
      slider.max = totalSamples - 1;
      return sample;
    }, analyseBtn);
  }

  async function runAnalysis(getBiomarkers, button) {
    const id = ++runId;
    const buttonHtml = button.innerHTML;
    button.disabled = true;
    button.textContent = 'Analysing…';
    errorBox.style.display = 'none';
    showSkeletons();

    try {
      const sample = await getBiomarkers();
      const result = await Api.predict(sample);
      if (id !== runId) return;
      AppState.set(sample, result);

      renderResults(sample, result);
      emptyState && (emptyState.style.display = 'none');
      resultsSection && (resultsSection.style.display = 'block');

    } catch (err) {
      if (id === runId) showError(err.message);
    } finally {
      button.disabled = false;
      button.innerHTML = buttonHtml;
    }
  }

  function showSkeletons() {
    const ids = ['heroAge', 'chronoAge', 'gapVal', 'interpVal'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.innerHTML = skeletonBlock(id === 'heroAge' ? 48 : 20, '80px');
      }
    });
  }

  function renderResults(sample, data) {
    const pred = data.prediction;
    const gap  = pred.aging_gap;

    // Hero metric
    const heroEl = document.getElementById('heroAge');
    if (heroEl) {
      heroEl.style.color = gapColor(gap);
      heroEl.textContent = fmtAge(pred.biological_age);
    }

    const chronoEl = document.getElementById('chronoAge');
    if (chronoEl) chronoEl.textContent = pred.chronological_age.toFixed(0);

    const gapEl = document.getElementById('gapVal');
    if (gapEl) {
      gapEl.textContent = fmtGap(gap);
      gapEl.style.color = gapColor(gap);
    }

    const interpEl = document.getElementById('interpVal');
    if (interpEl) {
      interpEl.textContent = interpLabel(pred.interpretation);
      interpEl.className = `badge ${interpBadgeClass(pred.interpretation)}`;
    }

    // Interpretation text
    const interpText = document.getElementById('interpText');
    if (interpText) {
      const direction = gap > 2 ? 'above' : gap < -2 ? 'below' : 'close to';
      const pattern = interpLabel(pred.interpretation).toLowerCase();
      interpText.textContent =
        `Estimated biological age is ${Math.abs(gap).toFixed(1)} years ` +
        `${direction} chronological age. ` +
        `The model characterises this biomarker profile as ${pattern} biological aging.`;
    }

    // Timeline
    renderTimeline(pred.chronological_age, pred.biological_age);
  }

  function renderTimeline(chrono, bio) {
    const container = document.getElementById('ageTimeline');
    if (!container) return;

    const min = 20, max = 85;
    const pct = v => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
    const cpct = pct(chrono), bpct = pct(bio);
    const bioGood = bio < chrono;

    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;
                  font-size:11px;color:var(--text-muted);margin-bottom:6px;">
        <span>${min}</span><span>${max}+</span>
      </div>
      <div class="timeline-track">
        <div class="timeline-fill" style="width:${Math.max(cpct,bpct)}%"></div>
        <div class="timeline-marker" style="left:${cpct}%">
          <div class="timeline-dot timeline-dot-chrono"></div>
        </div>
        <div class="timeline-marker" style="left:${bpct}%">
          <div class="timeline-dot ${bioGood ? 'timeline-dot-bio-good' : 'timeline-dot-bio'}"></div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:16px;">
        <div style="text-align:center;transform:translateX(${cpct * 0.6}%)">
          <div style="font-size:11px;color:var(--cyan);">Chronological</div>
          <div style="font-family:'Manrope',sans-serif;font-size:18px;font-weight:700;color:var(--cyan)">${chrono.toFixed(0)}</div>
        </div>
        <div style="text-align:center;transform:translateX(-${(100-bpct)*0.6}%)">
          <div style="font-size:11px;color:${bioGood ? 'var(--emerald)' : 'var(--coral)'}">Biological</div>
          <div style="font-family:'Manrope',sans-serif;font-size:18px;font-weight:700;color:${bioGood ? 'var(--emerald)' : 'var(--coral)'}">${bio.toFixed(1)}</div>
        </div>
      </div>`;
  }

  function showError(msg) {
    clearResults();
    errorBox.textContent = `Analysis failed: ${msg}`;
    errorBox.style.display = 'block';
  }
});