/* ============================================================
   ChroniClock+ Common — common.js
   Loaded first in <body>, so the sidebar is there from the first paint.
   ============================================================ */

/* ── Sidebar ─────────────────────────────────────────────── */
const icon = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const WORDMARK = `
  <a href="index.html" class="wordmark">
    ${icon('<circle cx="12" cy="12" r="10"/><path d="M12 2v3M22 12h-3M12 22v-3M2 12h3M12 7.5V12l3.5 2"/>')}
    ChroniClock+
  </a>`;

const NAV = [
  ['Patient', [
    ['index.html', 'Overview', '<path d="M3 10.2 12 3l9 7.2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9.5 21v-7h5v7"/>'],
    ['analysis.html', 'Biological age', '<path d="M14.5 2v17.5a2.5 2.5 0 0 1-5 0V2M8.5 2h7M14.5 14h-5"/>'],
    ['insights.html', 'Insights', '<path d="M3 3v16a2 2 0 0 0 2 2h16M7 16h8M7 11h12M7 6h3"/>'],
    ['simulator.html', 'Simulator', '<path d="M3 6h9M18 6h3M3 12h2M11 12h10M3 18h11M20 18h1"/><circle cx="15" cy="6" r="3"/><circle cx="8" cy="12" r="3"/><circle cx="17" cy="18" r="3"/>'],
    ['supplement.html', 'Supplements', '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7"/>'],
  ]],
  ['Method', [
    ['research.html', 'Research', '<path d="M10 2v6a2 2 0 0 1-.25 1L4.2 19a2 2 0 0 0 1.8 3h12a2 2 0 0 0 1.8-3L14.25 9A2 2 0 0 1 14 8V2M6.5 15h11M8.5 2h7"/>'],
    ['about.html', 'About', '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'],
  ]],
];

(function mountSidebar() {
  const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const link = ([href, label, paths]) => `
    <a href="${href}" class="nav-link" ${href === current ? 'aria-current="page"' : ''}>
      ${href === current ? '<i class="nav-mark"></i>' : ''}${icon(paths)}${label}
    </a>`;

  document.body.insertAdjacentHTML('afterbegin', `
    <header class="topbar">
      ${WORDMARK}
      <button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="sidebar">
        ${icon('<path d="M4 7h16M4 12h16M4 17h16"/>')}
      </button>
    </header>
    <nav class="sidebar" id="sidebar" aria-label="Main">
      ${WORDMARK}
      ${NAV.map(([label, links]) => `
        <div class="nav-group">
          <div class="nav-label">${label}</div>
          ${links.map(link).join('')}
        </div>`).join('')}
      <div class="sidebar-foot">
        <div class="server" id="serverStatus" role="status">Checking model server</div>
        Research prototype, not for clinical use
      </div>
    </nav>
    <div class="scrim"></div>`);

  const sidebar = document.getElementById('sidebar');
  const scrim = document.querySelector('.scrim');
  const button = document.querySelector('.menu-btn');
  const setOpen = (open) => {
    sidebar.classList.toggle('open', open);
    scrim.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
  scrim.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('open')) { setOpen(false); button.focus(); }
  });

  window.addEventListener('load', async () => {
    const up = await checkApiConnection();
    const el = document.getElementById('serverStatus');
    el.dataset.state = up ? 'up' : 'down';
    el.textContent = up ? 'Model server connected' : 'Model server offline';
  });
})();

/* ── Outdated saved pages ────────────────────────────────────
   Before the server sent Cache-Control, browsers could keep old pages for days
   and open them without asking. Replace every saved page once per browser. */
(async function refreshSavedPages() {
  try {
    if (localStorage.getItem('cc_pages_refreshed')) return;
    const pages = NAV.flatMap(([, links]) => links.map(([href]) => href));
    await Promise.all(pages.map((href) => fetch(href, { cache: 'reload' })));
    localStorage.setItem('cc_pages_refreshed', '1');
  } catch {}
})();

/* ── Page transitions ────────────────────────────────────────
   main.css cross-fades pages where the browser can. Elsewhere, and on the
   first visit, the content fades in on its own. */
const fadeIn = () => document.documentElement.classList.add('fade-in');
if ('onpagereveal' in window) {
  window.addEventListener('pagereveal', (e) => { if (!e.viewTransition) fadeIn(); });
} else {
  fadeIn();
}

/* ── Formatting ──────────────────────────────────────────── */
const MINUS = '\u2212';

/** Fixed decimals with a real minus sign, and never "-0.0". */
function fmt(value, decimals = 1) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '–';
  const text = Math.abs(value).toFixed(decimals);
  return (value < 0 && Number(text) !== 0 ? MINUS : '') + text;
}

function fmtSigned(value, decimals = 1) {
  const text = fmt(value, decimals);
  return value > 0 && Number(text) !== 0 ? `+${text}` : text;
}

/** A lab value without needless zeros: 5.4, 0.82, 309. */
const fmtLab = (value) => fmt(value, 2).replace(/\.?0+$/, '') || '0';

const participantName = (index) => `Participant ${String(index + 1).padStart(4, '0')}`;

/** Rust for older, green for younger, plain ink inside the threshold. */
function ageClass(years, threshold = 0) {
  if (years > threshold) return 'older';
  if (years < -threshold) return 'younger';
  return '';
}

/* ── Messages ────────────────────────────────────────────── */
function showApiError(container, message) {
  container.innerHTML = '<div class="card empty" role="alert"><h2>This could not be loaded</h2><p></p></div>';
  container.querySelector('p').textContent =
    `${message}. Check that the model server is running, then reload the page.`;
}

function showNoData(container) {
  container.innerHTML = `
    <div class="card empty">
      <h2>No patient analysed yet</h2>
      <p>Analyse a patient first and the results will show up here</p>
      <a href="analysis.html" class="btn btn-primary">Analyse a patient</a>
    </div>`;
}

/* ── The analysed person, kept for this browser tab ──────── */
const AppState = {
  currentBiomarkers: null,
  lastResult: null,

  set(biomarkers, result) {
    this.currentBiomarkers = biomarkers;
    this.lastResult = result;
    try {
      sessionStorage.setItem('cc_biomarkers', JSON.stringify(biomarkers));
      sessionStorage.setItem('cc_result', JSON.stringify(result));
    } catch {}
  },

  load() {
    try {
      this.currentBiomarkers = JSON.parse(sessionStorage.getItem('cc_biomarkers'));
      this.lastResult = JSON.parse(sessionStorage.getItem('cc_result'));
    } catch {}
    // Results saved before the mortality ratio existed are run again
    return Boolean(this.currentBiomarkers && this.lastResult?.mortality);
  },

  clear() {
    this.currentBiomarkers = null;
    this.lastResult = null;
    sessionStorage.removeItem('cc_biomarkers');
    sessionStorage.removeItem('cc_result');
  },

  name() {
    const b = this.currentBiomarkers;
    if (b.is_new_patient) return 'New patient';
    return participantName(b.participant_index ?? 0);
  },
};

/** One line saying whose numbers the page is showing. */
function renderPerson(container) {
  const p = AppState.lastResult.prediction;
  container.innerHTML = `
    <strong>${AppState.name()}</strong>
    <span>Actual age ${fmt(p.chronological_age, 0)}</span>
    <span>Biological age ${fmt(p.biological_age)}</span>
    <a href="analysis.html">Change patient</a>`;
  container.hidden = false;
}

/* ── Ruler ───────────────────────────────────────────────── */
function rulerTicks(count, isMajor, isMedium = () => false) {
  let lines = '<line class="axis" x1="0" x2="100%" y1="100%" y2="100%"/>';
  for (let i = 0; i <= count; i++) {
    const x = `${(i / count) * 100}%`;
    const top = isMajor(i) ? '20%' : isMedium(i) ? '45%' : '68%';
    lines += `<line ${isMajor(i) ? 'class="major"' : ''} x1="${x}" x2="${x}" y1="${top}" y2="100%"/>`;
  }
  return `<svg aria-hidden="true">${lines}</svg>`;
}

/** Labels slide from left- to right-aligned so they never leave the card. */
const tagAt = (pct) => `left:${pct}%;transform:translateX(-${pct}%)`;

/** A ruled scale of years with actual age above, biological age below. */
function ageScale(chrono, bio) {
  const min = 20, max = 90;
  const pct = (v) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
  const c = pct(chrono), b = pct(bio);
  const tone = ageClass(bio - chrono, 2);
  const numbers = [];
  for (let year = min; year <= max; year += 10) {
    // The biological age label needs this space
    const hidden = Math.abs(pct(year) - b) < 4;
    numbers.push(`<span class="ruler-num ${hidden ? 'is-hidden' : ''}" style="left:${pct(year)}%">${year}</span>`);
  }
  return `
    <div class="age-scale" role="img"
         aria-label="Actual age ${fmt(chrono, 0)}, biological age ${fmt(bio)}">
      <div class="ruler">
        <div class="ruler-band ${tone ? `is-${tone}` : ''}"
             style="left:${Math.min(c, b)}%;width:${Math.abs(c - b)}%"></div>
        ${rulerTicks(max - min, (i) => i % 10 === 0, (i) => i % 5 === 0)}
        ${numbers.join('')}
        <div class="ruler-pin" style="left:${c}%"></div>
        <div class="tag" style="${tagAt(c)}">Actual <b>${fmt(chrono, 0)}</b></div>
        <div class="ruler-pin is-bio ${tone}" style="left:${b}%"></div>
        <div class="tag is-bio ${tone}" style="${tagAt(b)}">Biological <b>${fmt(bio)}</b></div>
      </div>
    </div>`;
}

/** A ratio on a log scale from 0.2 to 5, so half and double sit equally far from 1. */
function ratioScale({ ratio, ci_lower: low, ci_upper: high }, tone) {
  const pct = (v) => Math.max(0, Math.min(100, (Math.log(v / 0.2) / Math.log(25)) * 100));
  const major = [0.2, 0.5, 1, 2, 5];
  const minor = [0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 3, 4];
  const line = (v, y, cls = '') =>
    `<line ${cls} x1="${pct(v)}%" x2="${pct(v)}%" y1="${y}%" y2="100%"/>`;
  const r = pct(ratio);
  return `
    <div class="age-scale" role="img"
         aria-label="Mortality ratio ${fmt(ratio, 2)}, 95% interval ${fmt(low, 2)} to ${fmt(high, 2)}. 1 is typical.">
      <div class="ruler">
        <div class="ruler-band ${tone ? `is-${tone}` : ''}" style="left:${pct(low)}%;width:${pct(high) - pct(low)}%"></div>
        <svg aria-hidden="true"><line class="axis" x1="0" x2="100%" y1="100%" y2="100%"/>
          ${major.map((v) => line(v, 20, 'class="major"')).join('')}${minor.map((v) => line(v, 60)).join('')}</svg>
        ${major.map((v) => `<span class="ruler-num ${Math.abs(pct(v) - r) < 4 ? 'is-hidden' : ''}" style="left:${pct(v)}%">${v}</span>`).join('')}
        <div class="ruler-pin" style="left:50%"></div>
        <div class="tag" style="${tagAt(50)}">Typical <b>1</b></div>
        <div class="ruler-pin is-bio ${tone}" style="left:${r}%"></div>
        <div class="tag is-bio ${tone}" style="${tagAt(r)}">Patient <b>${fmt(ratio, 2)}</b></div>
      </div>
    </div>`;
}

/** Diverging bars: right makes the estimate older, left younger. */
function driverRows(factors, biomarkers = {}) {
  const widest = Math.max(...factors.map((f) => Math.abs(f.impact_years)), 0.01);
  return `
    <div class="driver driver-axis">
      <span></span>
      <div class="driver-track"><span>Younger</span><span>Older</span></div>
      <span class="driver-value">Years</span>
    </div>` + factors.map((f) => {
    const ref = REFERENCE_RANGES[f.feature];
    const value = biomarkers[f.feature];
    const reading = ref && value !== undefined ? `<span>${fmtLab(value)} ${ref.unit}</span>` : '';
    const tone = f.impact_years >= 0 ? 'older' : 'younger';
    return `
      <div class="driver">
        <div class="driver-name">${f.label}${reading}</div>
        <div class="driver-track">
          <div class="driver-bar ${tone}" style="width:${(Math.abs(f.impact_years) / widest) * 50}%"></div>
        </div>
        <div class="driver-value ${tone}">${fmtSigned(f.impact_years)}</div>
      </div>`;
  }).join('');
}

/* ── Clinical Reference Ranges ───────────────────────────────
   Sources: WHO, StatPearls (NCBI), Medscape, BloodBook
   Units match NHANES variable units.
   ──────────────────────────────────────────────────────────── */
const REFERENCE_RANGES = {
  LBXWBCSI:  { min: 4.5,  max: 11.0, unit: 'x10³/µL', label: 'White blood cell count',      low: 'Low (leukopenia)',        high: 'High (leukocytosis)' },
  LBXLYPCT:  { min: 20,   max: 40,   unit: '%',        label: 'Lymphocyte %',                low: 'Low (lymphocytopenia)',   high: 'High (lymphocytosis)' },
  LBXNEPCT:  { min: 40,   max: 70,   unit: '%',        label: 'Neutrophil %',                low: 'Low (neutropenia)',       high: 'High (neutrophilia)' },
  LBXMOPCT:  { min: 2,    max: 10,   unit: '%',        label: 'Monocyte %',                  low: 'Low',                    high: 'High (monocytosis)' },
  LBXRBCSI:  { min: 4.2,  max: 5.9,  unit: 'x10⁶/µL', label: 'Red blood cell count',       low: 'Low (anemia risk)',       high: 'High (polycythemia)' },
  LBXHGB:    { min: 12.0, max: 17.5, unit: 'g/dL',    label: 'Hemoglobin',                  low: 'Low (anemia)',            high: 'High (polycythemia)' },
  LBXMCVSI:  { min: 80,   max: 100,  unit: 'fL',       label: 'Mean cell volume',            low: 'Low (microcytic)',        high: 'High (macrocytic)' },
  LBXRDW:    { min: 11.5, max: 14.5, unit: '%',        label: 'Red cell distribution width', low: 'Normal low',             high: 'High (anisocytosis)' },
  LBXPLTSI:  { min: 150,  max: 400,  unit: 'x10³/µL', label: 'Platelet count',              low: 'Low (thrombocytopenia)', high: 'High (thrombocytosis)' },
  LBXSAL:    { min: 3.5,  max: 5.0,  unit: 'g/dL',    label: 'Albumin',                     low: 'Low (hypoalbuminemia)',   high: 'High' },
  LBXSCR:    { min: 0.6,  max: 1.2,  unit: 'mg/dL',   label: 'Creatinine',                  low: 'Low',                    high: 'High (kidney concern)' },
  LBXSGL:    { min: 70,   max: 99,   unit: 'mg/dL',   label: 'Fasting glucose',             low: 'Low (hypoglycemia)',      high: 'High (prediabetes/diabetes)' },
  LBXSAPSI:  { min: 44,   max: 147,  unit: 'U/L',     label: 'Alkaline phosphatase',        low: 'Low',                    high: 'High (liver/bone concern)' },
  LBXSATSI:  { min: 7,    max: 40,   unit: 'U/L',     label: 'ALT (liver enzyme)',           low: 'Low',                    high: 'High (liver concern)' },
  LBXSASSI:  { min: 10,   max: 40,   unit: 'U/L',     label: 'AST (liver enzyme)',           low: 'Low',                    high: 'High (liver concern)' },
  LBXSTB:    { min: 0.1,  max: 1.2,  unit: 'mg/dL',   label: 'Total bilirubin',             low: 'Low',                    high: 'High (jaundice risk)' },
  LBXSUA:    { min: 2.4,  max: 7.0,  unit: 'mg/dL',   label: 'Uric acid',                   low: 'Low',                    high: 'High (hyperuricemia)' },
  LBXSTP:    { min: 6.0,  max: 8.3,  unit: 'g/dL',    label: 'Total protein',               low: 'Low (malnutrition risk)', high: 'High' },
  LBXHSCRP:  { min: 0,    max: 3.0,  unit: 'mg/L',    label: 'hs-CRP',                      low: 'Optimal',                high: 'Elevated (inflammation)' },
  LBXGH:     { min: 4.0,  max: 5.6,  unit: '%',       label: 'HbA1c',                       low: 'Normal low',             high: 'Prediabetes/Diabetes' },
  BMXBMI:    { min: 18.5, max: 24.9, unit: 'kg/m²',   label: 'BMI',                         low: 'Underweight',            high: 'Overweight/Obese' },
  BMXWAIST:  { min: 0,    max: 88,   unit: 'cm',      label: 'Waist circumference',         low: 'Normal',                 high: 'Elevated (metabolic risk)' },
};

/** Normal range for a biomarker. The waist cut-off differs by gender (1 = male). */
function referenceRange(feature, gender) {
  const ref = REFERENCE_RANGES[feature];
  return feature === 'BMXWAIST' && gender === 1 ? { ...ref, max: 102 } : ref;
}

/** Ruler with the normal range shaded and the person's value pinned. */
function rangeRuler(feature, value, gender) {
  const ref = referenceRange(feature, gender);
  if (!ref) return '';
  const span = ref.max - ref.min;
  const from = Math.max(0, ref.min - span * 0.6);
  const to = ref.max + span * 0.6;
  const pct = (v) => Math.max(0, Math.min(100, ((v - from) / (to - from)) * 100));
  const lo = pct(ref.min), hi = pct(ref.max);
  const status = value < ref.min ? ref.low : value > ref.max ? ref.high : 'Within normal range';
  const outside = value < ref.min || value > ref.max;
  return `
    <div class="range-status">
      <span>${status}</span>
      <span class="muted">Normal ${ref.min > 0 ? `${ref.min}–${ref.max}` : `up to ${ref.max}`} ${ref.unit}</span>
    </div>
    <div class="range">
      <div class="ruler">
        <div class="ruler-band is-normal" style="left:${lo}%;width:${hi - lo}%"></div>
        ${rulerTicks(40, (i) => i % 10 === 0, (i) => i % 5 === 0)}
        ${ref.min > 0 ? `<span class="ruler-num" style="left:${lo}%">${ref.min}</span>` : ''}
        <span class="ruler-num" style="left:${hi}%">${ref.max}</span>
        <div class="ruler-pin" style="left:${pct(value)}%${outside ? ';background:var(--older)' : ''}"></div>
      </div>
    </div>`;
}
