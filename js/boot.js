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

  // The home address (index.html) opens the interface used last.
  try { localStorage.setItem('miraj-ui', 'classic'); } catch (e) { /* private mode: home opens v2 */ }

  // Same lists as v2 (v2/js/data.js ofSurah): a topic is stored once, under the surah where
  // it first occurs, and is also listed under every other surah one of its ayahs is in.
  var plainName = function (s) {
    return String(s || '').replace(/^سورة\s*/, '').replace(/[ً-ٰۖ-ۭـ]/g, '')
      .replace(/[ٱأإآ]/g, 'ا').replace(/^ال/, '').trim();
  };
  function withSharedTopics(data) {
    var keys = Object.keys(data);
    var own = {};
    keys.forEach(function (k) { own[k] = (data[k].clusters || []).slice(); });
    keys.forEach(function (k) {
      var name = plainName(data[k].name);
      keys.forEach(function (other) {
        if (other === k) return;
        own[other].forEach(function (c) {
          var inHere = (c.verses || []).some(function (v) { return plainName(v.surahName || v.surah) === name; });
          if (inHere) data[k].clusters.push(Object.assign({}, c, { sharedFrom: other }));
        });
      });
      data[k].totalClusters = data[k].clusters.length;
    });
    return data;
  }

  // The surah list shows each surah's real number of topics.
  function labelSurahOptions(data) {
    var select = document.getElementById('surahSelectDropdown');
    if (!select) return;
    Array.prototype.forEach.call(select.options, function (o) {
      var s = data[o.value];
      if (!s) return;
      var n = s.clusters.length;
      o.textContent = s.name + ' (' + (n === 0 ? 'لا مواضع في الكتب' : n === 1 ? 'موضع واحد' : n === 2 ? 'موضعان' : n + (n <= 10 ? ' مواضع' : ' موضعًا')) + ')';
    });
  }

  fetch('data/surahs.json', { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      window.surahsData = withSharedTopics(data);
      startApp();
      labelSurahOptions(window.surahsData);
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
