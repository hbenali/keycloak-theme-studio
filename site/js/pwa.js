// Registers the service worker (offline use, installable app). Needs HTTPS or localhost; silently skipped elsewhere.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* optional feature */ }); });
}
