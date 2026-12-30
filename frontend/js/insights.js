/* ============================================================
   ChroniClock+ Insights — insights.js
   ============================================================ */

const DIMENSIONS = {
  metabolic:      ['Metabolic', 'Blood sugar, liver, kidney and body size'],
  haematological: ['Haematological', 'Red cells, white cells and platelets'],
  immune:         ['Immune', 'Balance of immune cell types'],
  inflammatory:   ['Inflammatory', 'Markers of inflammation'],
};

const POSITIONS = [
  { match: 'slower', short: 'Younger', tone: 'younger' },
  { match: 'typical aging', short: 'Typical', tone: '' },
  { match: 'faster', short: 'Older', tone: 'older' },
];

if (AppState.load()) {
  renderPerson(document.getElementById('person'));
  renderDrivers(AppState.lastResult.shap);
  renderDimensions(AppState.lastResult.dimensions);
} else {
  showNoData(document.getElementById('insightsContent'));
}

function renderDrivers(factors) {
  document.getElementById('shapBars').innerHTML = driverRows(factors, AppState.currentBiomarkers);

  const top = factors[0];
  document.getElementById('topContributor').textContent =
    `${top.label} had the largest effect. It made the estimate ` +
    `${fmt(Math.abs(top.impact_years))} years ${top.impact_years > 0 ? 'older' : 'younger'}.`;
}

function renderDimensions(dims) {
  document.getElementById('dimRows').innerHTML = Object.entries(DIMENSIONS)
    .filter(([key]) => key in dims)
    .map(([key, [name, desc]]) => {
      const d = dims[key];
      // Only metabolic reports an age. The raw gaps of the weaker models are
      // skewed by age, so they are compared with peers instead of shown.
      const isAge = 'age' in d;
      const at = isAge
        ? (d.gap > 2 ? 2 : d.gap < -2 ? 0 : 1)
        : POSITIONS.findIndex((p) => d.label.startsWith(p.match));
      const { short, tone } = POSITIONS[at];
      return `
        <div class="dim">
          <div><h3>${name}</h3><p>${desc}</p></div>
          <div class="steps" aria-hidden="true">
            ${POSITIONS.map((p, i) => `<span class="${i === at ? `is-on ${tone}` : ''}">${p.short}</span>`).join('')}
          </div>
          <div class="dim-result ${tone}">
            ${isAge ? `${fmt(d.age)} years (${fmtSigned(d.gap)})` : `${short}${tone ? ' than peers' : ' for age'}`}
          </div>
        </div>`;
    }).join('');

  document.getElementById('dimNote').textContent = 'immune' in dims
    ? 'R² of each model: metabolic 0.458, haematological 0.184, inflammatory 0.060, immune 0.036. The last two carry very little signal.'
    : 'Immune and inflammatory need tests that are not on the ten-biomarker form. R² of each model: metabolic 0.436, haematological 0.198.';
}
