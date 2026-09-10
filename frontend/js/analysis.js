/* ============================================================
   ChroniClock+ Analysis — analysis.js
   ============================================================ */

let totalSamples = 4865;
let currentIdx = 0;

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

  analyseBtn.addEventListener('click', runAnalysis);

  // Auto-run on load
  await runAnalysis();

  async function runAnalysis() {
    analyseBtn.disabled = true;
    analyseBtn.textContent = 'Analysing…';
    showSkeletons();

    try {
      const sample = await Api.getSample(currentIdx);
      totalSamples = sample.total_samples || 4865;
      slider.max = totalSamples - 1;

      const result = await Api.predict(sample);
      AppState.set(sample, result);

      renderResults(sample, result);
      emptyState && (emptyState.style.display = 'none');
      resultsSection && (resultsSection.style.display = 'block');

    } catch (err) {
      showError(err.message);
    } finally {
      analyseBtn.disabled = false;
      analyseBtn.textContent = 'Analyse Participant';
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
    const el = document.getElementById('resultsSection');
    if (el) showApiError(el, msg);
  }
});