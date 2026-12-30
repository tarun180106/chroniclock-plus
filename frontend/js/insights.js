/* ============================================================
   ChroniClock+ Insights — insights.js
   ============================================================ */

let radarChart = null;

document.addEventListener('DOMContentLoaded', async () => {
  const hasData = AppState.load();

  if (!hasData) {
    showNoDataState();
    return;
  }

  try {
    const data = await Api.predict(AppState.currentBiomarkers);
    renderShap(data.shap);
    renderDimensions(data.dimensions);
  } catch (err) {
    const container = document.getElementById('insightsContent');
    if (container) showApiError(container, err.message);
  }
});

function showNoDataState() {
  const container = document.getElementById('insightsContent');
  if (!container) return;
  container.innerHTML = `
    <div class="empty-state">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
           stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75
             21.75 12 13.5H3.75z"/>
      </svg>
      <h3>No analysis data available</h3>
      <p>Run a biological age analysis first, then return here to explore the insights.</p>
      <a href="analysis.html" class="btn btn-primary" style="margin-top:8px">Go to Analysis</a>
    </div>`;
}

function renderShap(factors) {
  if (!factors || !factors.length) return;

  // Top contributor callout
  const top = factors[0];
  const topEl = document.getElementById('topContributor');
  if (topEl) {
    const direction = top.impact_years > 0 ? 'increases' : 'decreases';
    const color = top.impact_years > 0 ? 'var(--coral)' : 'var(--emerald)';
    topEl.innerHTML = `
      <div class="card-title" style="margin-bottom:8px">Top Contributor</div>
      <div style="font-family:'Manrope',sans-serif;font-size:17px;
                  font-weight:700;color:var(--text-primary);margin-bottom:6px">
        ${top.label}
      </div>
      <div style="font-size:28px;font-weight:800;font-family:'Manrope',sans-serif;
                  color:${color};letter-spacing:-0.5px;margin-bottom:4px">
        ${fmtImpact(top.impact_years)}
      </div>
      <div style="font-size:12.5px;color:var(--text-muted)">
        This biomarker ${direction} the predicted biological age by
        ${Math.abs(top.impact_years).toFixed(2)} years in this model.
      </div>
      <div style="margin-top:12px;font-size:11.5px;color:var(--text-muted);
                  padding:8px;background:var(--bg-overlay);
                  border-radius:var(--r-sm);border-left:3px solid var(--amber)">
        SHAP values represent model attribution, not clinical causality.
      </div>`;
  }

  // SHAP bars
  const barsEl = document.getElementById('shapBars');
  if (!barsEl) return;

  const maxAbs = Math.max(...factors.map(f => Math.abs(f.impact_years)));

  barsEl.innerHTML = factors.map(f => {
    const pct = (Math.abs(f.impact_years) / maxAbs) * 100;
    const isPos = f.impact_years > 0;
    const color = isPos ? 'var(--coral)' : 'var(--emerald)';
    const label = isPos ? '↑ increases age' : '↓ decreases age';

    return `
      <div class="shap-row">
        <div class="shap-label" title="${f.label}">${f.label}</div>
        <div class="shap-bar-wrap">
          <div class="shap-bar" style="width:${pct}%;background:${color}"></div>
        </div>
        <div class="shap-val" style="color:${color}">${fmtGap(f.impact_years)}</div>
        <div style="font-size:10.5px;color:var(--text-muted);
                    width:110px;flex-shrink:0">${label}</div>
      </div>`;
  }).join('');
}

function renderDimensions(dims) {
  if (!dims) return;

  const dimMeta = {
    haematological: {
      label: 'Haematological',
      desc: 'Red & white blood cell health',
      color: 'var(--violet)',
      bg: 'rgba(124,111,247,0.1)',
    },
    immune: {
      label: 'Immune',
      desc: 'Immune cell composition',
      color: 'var(--cyan)',
      bg: 'rgba(56,189,248,0.1)',
    },
    inflammatory: {
      label: 'Inflammatory',
      desc: 'Systemic inflammation markers',
      color: 'var(--coral)',
      bg: 'rgba(248,113,113,0.1)',
    },
    metabolic: {
      label: 'Metabolic',
      desc: 'Blood sugar, liver, kidney & body composition',
      color: 'var(--emerald)',
      bg: 'rgba(52,211,153,0.1)',
    },
  };

  // Dimension rows
  const rowsEl = document.getElementById('dimRows');
  if (rowsEl) {
    rowsEl.innerHTML = Object.entries(dims).map(([key, r]) => {
      const meta = dimMeta[key] || { label: key, desc: '', color: 'var(--violet)', bg: 'var(--bg-overlay)' };
      const isNumeric = 'age' in r;
      const gap = r.gap;
      const gapColor2 = gap > 3 ? 'var(--coral)' : gap < -3 ? 'var(--emerald)' : 'var(--amber)';

      const badgeText = isNumeric
        ? `${fmtAge(r.age)} yrs`
        : r.label;

      const badgeStyle = `background:${gap > 3 ? 'rgba(248,113,113,0.1)' : gap < -3 ? 'rgba(52,211,153,0.1)' : 'rgba(251,191,36,0.1)'};
                          color:${gapColor2};border:1px solid ${gapColor2}33;
                          display:inline-block;padding:3px 10px;
                          border-radius:20px;font-size:12px;font-weight:600`;

      return `
        <div class="dim-row">
          <div class="dim-icon" style="background:${meta.bg}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                 stroke="${meta.color}" stroke-width="1.5">
              <circle cx="12" cy="12" r="9"/>
              <path stroke-linecap="round" d="M12 7v5l3 3"/>
            </svg>
          </div>
          <div class="dim-info">
            <div class="dim-name">${meta.label}</div>
            <div class="dim-desc">${meta.desc}</div>
          </div>
          <div class="dim-result">
            <div><span style="${badgeStyle}">${badgeText}</span></div>
            <div class="dim-gap">gap ${fmtGap(gap)} yrs</div>
          </div>
        </div>`;
    }).join('');
  }

  // A hand-entered patient has only the dimensions the short panel covers
  if (!('immune' in dims)) {
    document.getElementById('radarCard').style.display = 'none';
    document.getElementById('dimNote').textContent =
      'Immune and inflammatory scores are not available for a new patient because ' +
      'they need tests outside the 10-biomarker form. Sub-model R² values: ' +
      'Metabolic 0.436 (estimated age reported) · Haematological 0.198 (relative label reported).';
    return;
  }

  // Radar chart
  const radarCtx = document.getElementById('radarChart');
  if (!radarCtx) return;

  const labels = Object.keys(dims).map(k => dimMeta[k]?.label || k);
  const gaps   = Object.values(dims).map(d => Math.abs(d.gap));

  if (radarChart) radarChart.destroy();

  radarChart = new Chart(radarCtx, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        label: 'Gap magnitude (yrs)',
        data: gaps,
        backgroundColor: 'rgba(124,111,247,0.12)',
        borderColor: 'rgba(124,111,247,0.7)',
        pointBackgroundColor: 'rgba(124,111,247,1)',
        pointBorderColor: 'transparent',
        pointRadius: 5,
      }]
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1C2028',
          borderColor: '#1F2530',
          borderWidth: 1,
          titleColor: '#F0F2F5',
          bodyColor: '#9AA3B0',
          padding: 10,
        }
      },
      scales: {
        r: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          angleLines: { color: 'rgba(255,255,255,0.05)' },
          ticks: {
            color: '#5A6170',
            backdropColor: 'transparent',
            font: { size: 10 },
          },
          pointLabels: {
            color: '#9AA3B0',
            font: { size: 12, family: 'Inter' }
          }
        }
      }
    }
  });
}