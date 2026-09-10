/* ============================================================
   ChroniClock+ Common — common.js
   Shared utilities: navigation, error handling, helpers.
   ============================================================ */

/* ── Navigation ──────────────────────────────────────────── */
function initNav() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === current || (current === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  const toggle = document.querySelector('.mobile-toggle');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');

  if (toggle && sidebar) {
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay && overlay.classList.toggle('visible');
    });
    overlay && overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('visible');
    });
  }
}

/* ── Error display ───────────────────────────────────────── */
function showApiError(container, message) {
  container.innerHTML = `
    <div class="error-state">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374
             1.948 3.374h14.71c1.73 0 2.813-1.874
             1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898
             0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
      </svg>
      <h3>Unable to connect to ChroniClock+ API</h3>
      <p>${message || 'Make sure the FastAPI server is running on localhost:8000'}</p>
    </div>`;
}

/* ── Skeleton ─────────────────────────────────────────────── */
function skeletonBlock(h = 20, w = '100%') {
  return `<div class="skeleton" style="height:${h}px;width:${w};margin-bottom:8px;"></div>`;
}

/* ── Number formatting ───────────────────────────────────── */
function fmtAge(val) {
  return typeof val === 'number' ? val.toFixed(1) : '—';
}

function fmtGap(val) {
  if (typeof val !== 'number') return '—';
  const sign = val >= 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}`;
}

function fmtImpact(val) {
  if (typeof val !== 'number') return '—';
  const sign = val >= 0 ? '+' : '';
  return `${sign}${val.toFixed(2)} yrs`;
}

/* ── Interpretation helpers ──────────────────────────────── */
function interpColor(interp) {
  if (interp === 'accelerated') return 'var(--coral)';
  if (interp === 'decelerated') return 'var(--emerald)';
  return 'var(--amber)';
}

function interpLabel(interp) {
  if (interp === 'accelerated') return 'Accelerated';
  if (interp === 'decelerated') return 'Decelerated';
  return 'Typical';
}

function interpBadgeClass(interp) {
  if (interp === 'accelerated') return 'badge-coral';
  if (interp === 'decelerated') return 'badge-emerald';
  return 'badge-amber';
}

function gapColor(gap) {
  if (gap > 2)  return 'var(--coral)';
  if (gap < -2) return 'var(--emerald)';
  return 'var(--amber)';
}

/* ── Animate number ──────────────────────────────────────── */
function animateNumber(el, target, decimals = 1, duration = 500) {
  const start = parseFloat(el.textContent) || 0;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = (start + (target - start) * ease).toFixed(decimals);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ── Shared sidebar HTML ─────────────────────────────────── */
const SIDEBAR_HTML = `
<nav class="sidebar">
  <div class="sidebar-logo">
    <div class="wordmark">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
           xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" stroke="#7C6FF7" stroke-width="1.5"/>
        <path d="M12 6v6l4 2" stroke="#7C6FF7" stroke-width="1.5"
              stroke-linecap="round"/>
        <circle cx="12" cy="12" r="2" fill="#7C6FF7"/>
      </svg>
      Chroni<span>Clock+</span>
    </div>
    <div class="tagline">Biological Age Intelligence</div>
    <div class="status-pill">AI model online</div>
  </div>

  <div class="sidebar-nav">
    <div class="nav-section-label">Application</div>

    <a href="index.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M2.25 12l8.954-8.955c.44-.439 1.152-.439
             1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504
             1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125
             1.125-1.125h2.25c.621 0 1.125.504 1.125
             1.125V21h4.125c.621 0 1.125-.504
             1.125-1.125V9.75M8.25 21h8.25"/>
      </svg>
      Overview
    </a>

    <a href="analysis.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M9.75 3.104v5.714a2.25 2.25 0 01-.659
             1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301
             24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659
             1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8
             15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0
             01-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232
             1.232.65 3.318-1.067 3.611A48.309 48.309 0
             0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5
             14.5"/>
      </svg>
      Biological Age
    </a>

    <a href="insights.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75
             21.75 12 13.5H3.75z"/>
      </svg>
      Insights
    </a>

    <a href="simulator.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3
             0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75
             0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3
             0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0
             01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"/>
      </svg>
      Simulator
    </a>

    <a href="supplement.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M9.75 3.104v5.714a2.25 2.25 0 01-.659
             1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301
             24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659
             1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082"/>
      </svg>
      Supplements
    </a>

    <div class="nav-section-label">Research</div>

    <a href="research.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M9.75 3.104v5.714a2.25 2.25 0 01-.659
             1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301
             24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659
             1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8
             15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065
             0 01-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232
             1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112
             21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5
             14.5"/>
      </svg>
      Research
    </a>

    <a href="about.html" class="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708
             2.836a.75.75 0 001.063.853l.041-.021M21
             12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"/>
      </svg>
      About
    </a>
  </div>

  <div class="sidebar-footer">
    Research prototype<br>
    Not for clinical use
  </div>
</nav>

<button class="mobile-toggle" aria-label="Open navigation">
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
       fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
  </svg>
</button>
<div class="sidebar-overlay"></div>
`;

/* ── Inject sidebar into every page ──────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.body.insertAdjacentHTML('afterbegin', SIDEBAR_HTML);
  initNav();
});

/* ── Shared state (analysis result) ─────────────────────── */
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
    return this.currentBiomarkers !== null;
  },

  clear() {
    this.currentBiomarkers = null;
    this.lastResult = null;
    sessionStorage.removeItem('cc_biomarkers');
    sessionStorage.removeItem('cc_result');
  }
};

/* ── API connection check ─────────────────────────────────── */
async function checkApiConnection() {
  try {
    await fetch('http://localhost:8000/api/whatif-features',
      { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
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
  BMXBMI:    { min: 18.5, max: 24.9, unit: 'kg/m2',   label: 'BMI',                         low: 'Underweight',            high: 'Overweight/Obese' },
  BMXWAIST:  { min: 0,    max: 88,   unit: 'cm',      label: 'Waist circumference',         low: 'Normal',                 high: 'Elevated (metabolic risk)' },
};

function getRangeStatus(feature, value) {
  const ref = REFERENCE_RANGES[feature];
  if (!ref) return null;
  if (value < ref.min) return { status: 'low',    label: ref.low,  color: 'var(--cyan)' };
  if (value > ref.max) return { status: 'high',   label: ref.high, color: 'var(--coral)' };
  return                       { status: 'normal', label: 'Within normal range', color: 'var(--emerald)' };
}

function getRangeBar(feature, value) {
  const ref = REFERENCE_RANGES[feature];
  if (!ref) return '';
  const rangeMin = ref.min * 0.5;
  const rangeMax = ref.max * 1.5;
  const pctMin   = ((ref.min - rangeMin) / (rangeMax - rangeMin)) * 100;
  const pctMax   = ((ref.max - rangeMin) / (rangeMax - rangeMin)) * 100;
  const pctVal   = Math.max(2, Math.min(98, ((value - rangeMin) / (rangeMax - rangeMin)) * 100));
  const status   = getRangeStatus(feature, value);
  const dotColor = status ? status.color : 'var(--violet)';

  return `
    <div style="position:relative;height:6px;background:var(--bg-subtle);
                border-radius:3px;margin:8px 0;">
      <div style="position:absolute;left:${pctMin}%;right:${100 - pctMax}%;
                  height:100%;background:rgba(52,211,153,0.2);
                  border-radius:3px;"></div>
      <div style="position:absolute;left:${pctVal}%;
                  transform:translateX(-50%);top:-3px;
                  width:12px;height:12px;border-radius:50%;
                  background:${dotColor};border:2px solid var(--bg-base);
                  transition:left 0.3s;"></div>
    </div>
    <div style="display:flex;justify-content:space-between;
                font-size:10px;color:var(--text-muted);">
      <span>${ref.min} ${ref.unit}</span>
      <span style="color:${dotColor};font-weight:600;">
        ${typeof value === 'number' ? value.toFixed(1) : value} ${ref.unit}
      </span>
      <span>${ref.max} ${ref.unit}</span>
    </div>
    <div style="font-size:11px;margin-top:4px;color:${dotColor};">
      ${status ? status.label : ''}
    </div>`;
}