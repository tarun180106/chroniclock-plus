/* ============================================================
   ChroniClock+ Dashboard — dashboard.js
   Overview page - static content + connection check
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  // Check API availability and show indicator
  const pill = document.getElementById('apiStatus');
  const connected = await checkApiConnection();

  if (pill) {
    if (connected) {
      pill.textContent = 'API connected';
      pill.style.background = 'rgba(52,211,153,0.1)';
      pill.style.color = 'var(--emerald)';
      pill.style.borderColor = 'rgba(52,211,153,0.25)';
    } else {
      pill.textContent = 'API offline';
      pill.style.background = 'rgba(248,113,113,0.1)';
      pill.style.color = 'var(--coral)';
      pill.style.borderColor = 'rgba(248,113,113,0.25)';
    }
  }
});