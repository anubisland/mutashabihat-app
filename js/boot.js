// Loads the clusters, then the application. A full-screen loading overlay
// covers the page until init() has run, so nothing can be clicked before the
// app exists. The service worker serves both files from cache when offline
// and revalidates them online, so a data update reaches users on their next
// visit without bumping any version number.
(function () {
  var overlay = document.getElementById('appLoading');
  var errorBox = document.getElementById('dataLoadError');

  function fail(what, err) {
    console.error('Startup failed (' + what + '):', err);
    if (overlay) overlay.hidden = true;
    if (errorBox) {
      errorBox.textContent = what === 'data'
        ? 'تعذّر تحميل بيانات المتشابهات. تحقّق من الاتصال ثم أعد تحميل الصفحة.'
        : 'حدث خطأ أثناء تشغيل التطبيق. أعد تحميل الصفحة، وإن تكرر فأبلغنا.';
      errorBox.hidden = false;
    }
  }

  // An exception thrown while app.js runs (e.g. in init) would otherwise leave
  // a half-built page with no message.
  function onStartupError(e) { fail('app', e.error || e.message); }

  function startApp() {
    window.addEventListener('error', onStartupError);
    var app = document.createElement('script');
    app.src = 'js/app.js';
    app.onload = function () {
      // app.js calls init() synchronously when the page has already loaded.
      window.removeEventListener('error', onStartupError);
      if (overlay) overlay.hidden = true;
    };
    app.onerror = function (e) { window.removeEventListener('error', onStartupError); fail('app', e); };
    document.body.appendChild(app);
  }

  fetch('data/surahs.json', { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      window.surahsData = data;
      startApp();
    })
    .catch(function (err) { fail('data', err); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('ServiceWorker registration failed:', err);
      });
    });
  }
})();
