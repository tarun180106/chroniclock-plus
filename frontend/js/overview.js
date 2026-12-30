/* ============================================================
   ChroniClock+ Overview — overview.js
   Example report. Real full-panel output for dataset participant 1.
   ============================================================ */

document.getElementById('exampleScale').innerHTML = ageScale(66, 60.2);
document.getElementById('exampleDrivers').innerHTML = driverRows([
  { feature: 'LBXGH',    label: 'HbA1c',            impact_years: 8.81 },
  { feature: 'LBXMCVSI', label: 'Mean cell volume', impact_years: -3.6 },
  { feature: 'LBXRDW',   label: 'Red cell width',   impact_years: 2.4 },
]);
