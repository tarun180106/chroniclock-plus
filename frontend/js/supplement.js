/* ============================================================
   ChroniClock+ Supplements — supplement.js
   ============================================================ */

const list = document.getElementById('supplementList');
const panel = document.getElementById('supplementResult');

let supplements = [];
let biomarkers = null;
let requestId = 0;

init();

async function init() {
  try {
    if (AppState.load()) {
      renderPerson(document.getElementById('person'));
    } else {
      // Nobody analysed yet, so start with the first dataset participant
      const sample = { ...(await Api.getSample(0)), participant_index: 0 };
      AppState.set(sample, await Api.predict(sample));
      renderPerson(document.getElementById('person'));
    }
    biomarkers = AppState.currentBiomarkers;
    supplements = await Api.getSupplements();
  } catch (err) {
    showApiError(document.getElementById('supplementContent'), err.message);
    return;
  }

  list.innerHTML = supplements.map((s) => `
    <button type="button" class="choice" data-id="${s.id}" aria-pressed="false">
      <b>${s.name}</b>
      <span>${s.description}</span>
      <span class="muted">${s.evidence_level} evidence</span>
    </button>`).join('');
  list.addEventListener('click', (e) => {
    const button = e.target.closest('.choice');
    if (!button) return;
    selectSupplement(button.dataset.id);
    if (matchMedia('(max-width: 960px)').matches) panel.scrollIntoView({ behavior: 'smooth' });
  });
  selectSupplement(supplements[0].id);
}

async function selectSupplement(id) {
  const request = ++requestId;
  const supplement = supplements.find((s) => s.id === id);
  list.querySelectorAll('.choice').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.id === id)));

  panel.classList.add('is-loading');
  try {
    const data = await Api.simulateSupplement(biomarkers, supplement.biomarker_changes);
    if (request === requestId) renderResult(supplement, data);
  } catch (err) {
    if (request === requestId) {
      panel.innerHTML = '<div class="message" role="alert"></div>';
      panel.firstChild.textContent = `The simulation failed: ${err.message}`;
    }
  } finally {
    if (request === requestId) panel.classList.remove('is-loading');
  }
}

function renderResult(s, data) {
  const change = data.age_change;
  const tone = ageClass(change);
  const rows = Object.entries(data.applied_changes).map(([key, v]) => {
    const ref = REFERENCE_RANGES[key];
    return `
      <tr>
        <td>${ref.label} <span class="muted">${ref.unit}</span></td>
        <td class="r">${fmtLab(v.original)}</td>
        <td class="r">${fmtLab(v.new)}</td>
        <td class="r">${fmtSigned(v.delta, 2)}</td>
      </tr>`;
  }).join('');

  const skipped = Object.keys(s.biomarker_changes)
    .filter((key) => !(key in data.applied_changes))
    .map((key) => REFERENCE_RANGES[key].label);

  panel.innerHTML = `
    <div class="card-head"><h2>${s.name}</h2></div>
    <dl class="compare">
      <div class="figure"><dt>Current</dt><dd>${fmt(data.original.biological_age)}</dd></div>
      <div class="figure"><dt>Simulated</dt><dd class="${tone}">${fmt(data.simulated.biological_age)}</dd></div>
      <div class="figure"><dt>Change</dt><dd class="${tone}">${fmtSigned(change)} <small>years</small></dd></div>
    </dl>
    ${skipped.length ? `
      <p class="message" style="margin-top:20px">
        Partial result. This supplement also affects ${skipped.join(' and ')}, which was not
        entered for this patient, so that effect is missing.
      </p>` : ''}
    <table class="table" style="margin-top:24px">
      <thead><tr><th>Biomarker</th><th class="r">Current</th><th class="r">Simulated</th><th class="r">Change</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="card-note">
      <p>${s.mechanism}</p>
      <table class="table facts" style="margin-top:16px">
        <tr><th scope="row">Typical dose</th><td>${s.typical_dose}</td></tr>
        <tr><th scope="row">Trial duration</th><td>${s.duration}</td></tr>
        <tr><th scope="row">Evidence</th><td>${s.evidence_level}. ${s.evidence}</td></tr>
        <tr><th scope="row">Note</th><td>${s.notes}</td></tr>
      </table>
    </div>`;
}
