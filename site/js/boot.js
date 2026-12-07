// Runs before first paint: applies the interface colour scheme the visitor chose last time.
// Until they choose, studio.css follows the system setting.
try {
  const s = localStorage.getItem('kts-scheme');
  if (s === 'light' || s === 'dark') document.documentElement.dataset.scheme = s;
} catch { /* storage blocked: follow the system */ }
