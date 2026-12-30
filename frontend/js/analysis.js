/* ============================================================
   ChroniClock+ Analysis — analysis.js
   ============================================================ */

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
          <option value="">Select</option>
          ${select.options.map(([v, text]) => `<option value="${v}">${text}</option>`).join('')}
        </select>
      </div>`;
  }
  const ref = REFERENCE_RANGES[key];
  const label = ref ? `${ref.label} (${ref.unit})` : 'Age (years)';
  const hint = key === 'BMXWAIST' ? 'Normal to 88 F, 102 M'
    : ref ? `Normal ${ref.min}–${ref.max}` : '20–80';
  return `
    <div class="field">
      <label for="f_${key}">${label}</label>
      <input type="number" id="f_${key}" name="${key}" step="any" required placeholder="${hint}"/>
    </div>`;
}

const $ = (id) => document.getElementById(id);
const form = $('patientForm');
const picker = $('participantPicker');
const slider = $('sampleSlider');
const number = $('participantNumber');
const results = $('resultsSection');
const errorBox = $('analysisError');
let runId = 0; // lets a mode switch discard a request still in flight

$('patientFields').innerHTML = PATIENT_FIELD_GROUPS.map(([title, keys]) => `
  <fieldset class="field-group">
    <legend>${title}</legend>
    <div class="field-grid">${keys.map(patientFieldHtml).join('')}</div>
  </fieldset>`).join('');

// The server enforces the same limits, so the form still works without these
Api.getInputRanges().then((ranges) => {
  for (const [key, r] of Object.entries(ranges)) {
    if (!form.elements[key]) continue;
    form.elements[key].min = r.min;
    form.elements[key].max = r.max;
  }
}).catch(() => {});

$('modeExisting').addEventListener('click', () => switchMode(false));
$('modeNew').addEventListener('click', () => switchMode(true));

slider.addEventListener('input', () => { number.value = slider.value; });
number.addEventListener('input', () => { if (number.validity.valid) slider.value = number.value; });
picker.addEventListener('submit', (e) => {
  e.preventDefault();
  analyseParticipant();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const patient = { is_new_patient: true };
  new FormData(form).forEach((value, key) => { patient[key] = Number(value); });
  runAnalysis(async () => patient, $('patientSubmit'));
});
form.addEventListener('reset', () => {
  if (AppState.currentBiomarkers?.is_new_patient) AppState.clear();
  clearResults();
});

// Coming back to this page shows the last person again. First visit runs participant 1.
if (AppState.load()) {
  const saved = AppState.currentBiomarkers;
  showMode(Boolean(saved.is_new_patient));
  if (saved.is_new_patient) {
    for (const [key, value] of Object.entries(saved)) {
      if (form.elements[key]) form.elements[key].value = value;
    }
  } else {
    slider.value = number.value = (saved.participant_index ?? 0) + 1;
  }
  renderResults(AppState.lastResult);
} else {
  analyseParticipant();
}

function showMode(isNew) {
  form.hidden = !isNew;
  picker.hidden = isNew;
  $('modeExisting').setAttribute('aria-pressed', String(!isNew));
  $('modeNew').setAttribute('aria-pressed', String(isNew));
}

function switchMode(isNew) {
  if (form.hidden === !isNew) return;
  showMode(isNew);
  clearResults();
}

function clearResults() {
  runId++;
  errorBox.hidden = true;
  results.hidden = true;
}

function analyseParticipant() {
  const index = Number(number.value) - 1;
  return runAnalysis(async () => {
    const sample = await Api.getSample(index);
    const total = sample.total_samples;
    slider.max = number.max = total;
    $('sampleMax').textContent = total;
    return { ...sample, participant_index: index };
  }, $('analyseBtn'));
}

async function runAnalysis(getBiomarkers, button) {
  const id = ++runId;
  const label = button.textContent;
  button.disabled = true;
  button.textContent = 'Calculating';
  errorBox.hidden = true;
  results.classList.add('is-loading');

  try {
    const sample = await getBiomarkers();
    const result = await Api.predict(sample);
    if (id !== runId) return;
    AppState.set(sample, result);
    const firstShow = results.hidden;
    renderResults(result);
    if (firstShow) results.classList.add('appear');
    if (sample.is_new_patient) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    if (id !== runId) return;
    clearResults();
    errorBox.textContent = `The analysis failed: ${err.message}`;
    errorBox.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = label;
    results.classList.remove('is-loading');
  }
}

function renderResults({ prediction: p, mortality }) {
  const gap = p.aging_gap;
  const tone = ageClass(gap, 2);
  const isNew = AppState.currentBiomarkers.is_new_patient;

  $('resultName').textContent = AppState.name();
  $('resultModel').textContent = isNew ? 'Short panel, 10 biomarkers' : 'Full panel, 22 biomarkers';

  $('heroAge').textContent = fmt(p.biological_age);
  $('heroAge').className = tone;
  $('chronoAge').textContent = fmt(p.chronological_age, 0);
  $('gapVal').innerHTML = `${fmtSigned(gap)} <small>years</small>`;
  $('gapVal').className = tone;
  $('interpVal').textContent =
    { accelerated: 'Accelerated', decelerated: 'Decelerated' }[p.interpretation] ?? 'Typical';
  $('ageScale').innerHTML = ageScale(p.chronological_age, p.biological_age);

  $('interpText').textContent = tone
    ? `These results resemble someone ${fmt(Math.abs(gap))} years ${tone} than the patient's actual age. ` +
      `The model's average error is about 9 years, so read this as a tendency, not a measurement.`
    : 'These results are typical for the patient\u2019s actual age. The estimate is within 2 years of it.';

  renderMortality(mortality, p);
  results.hidden = false;
}

/** The person's hazard against a typical person of the same age and gender. */
function renderMortality(m, p) {
  // An interval that includes 1 is no clear difference, so it stays plain ink
  const tone = m.ci_lower > 1 ? 'older' : m.ci_upper < 1 ? 'younger' : '';
  const percent = Math.round(Math.abs(m.ratio - 1) * 100);
  const gender = AppState.currentBiomarkers.RIAGENDR === 1 ? 'men' : 'women';
  const age = fmt(p.chronological_age, 0) + (p.chronological_age >= 80 ? ' and over' : '');

  $('mortRatio').textContent = `${fmt(m.ratio, 2)}\u00d7`;
  $('mortRatio').className = tone;
  $('mortInterval').textContent = `${fmt(m.ci_lower, 2)}–${fmt(m.ci_upper, 2)}`;
  $('mortTypical').textContent = fmt(m.typical_biological_age);
  $('mortPeers').textContent = `for ${gender} aged ${age}`;
  $('mortScale').innerHTML = ratioScale(m, tone);

  const compared = percent < 5
    ? `This biological age is close to typical for ${gender} aged ${age}, so the mortality rate is about the same.`
    : `For ${gender} aged ${age}, the study model links this biological age to about a ${percent}% ` +
      `${m.ratio > 1 ? 'higher' : 'lower'} death rate than is typical at that age.`;
  $('mortText').textContent = compared +
    (m.capped ? ' This result is at the edge of the study data, so the ratio is held at the limit.' : '');
}
