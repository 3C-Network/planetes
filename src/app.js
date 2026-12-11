// Planètes : accueil (liste des environnements) et navigation.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var faces = function (list) { return list.map(function (f) { return '<div style="' + f.style + '"></div>'; }).join(''); };
  var ovs = function (list) { return list.map(function (o) { return '<div class="ov ' + o.cls + '" style="' + o.style + '">' + esc(o.txt) + '</div>'; }).join(''); };

  // ---------- Mise à l'échelle de la scène 1440 × 900 ----------
  function fit() {
    var k = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
    $('stage').style.transform = 'scale(' + k + ')';
  }
  window.addEventListener('resize', fit);

  function stars() {
    var seed = 7, h = '';
    for (var i = 0; i < 80; i++) {
      seed = (seed * 9301 + 49297) % 233280; var x = Math.round(seed / 233280 * 1440);
      seed = (seed * 9301 + 49297) % 233280; var y = Math.round(seed / 233280 * 900);
      seed = (seed * 9301 + 49297) % 233280; var r = seed / 233280 > 0.85 ? 3 : 2;
      h += '<div class="star' + (i % 5 === 0 ? ' tw' : '') + '" style="left:' + x + 'px;top:' + y + 'px;width:' + r + 'px;height:' + r + 'px;opacity:' + (0.3 + (seed % 50) / 100) + ';animation-delay:' + (i % 7) * 0.4 + 's"></div>';
    }
    $('stars').innerHTML = h;
  }

  // ---------- Accueil ----------
  var appName = (window.PLANETES_CONFIG && window.PLANETES_CONFIG.appName) || 'Planètes';
  document.title = appName;
  var homeGeo = null, homeExtras = [];
  function meName() { var s = NET.snapshot(); return s.me ? s.me.name : 'Pierre'; }
  function avatar(name, color, size) {
    return '<span class="av" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.5) + 'px;background:' + color + '">' + esc(name.charAt(0).toUpperCase()) + '</span>';
  }
  // Infobulle de l'environnement : qui est connecté.
  function tipHtml() {
    var ppl = QG.people(), on = ppl.filter(function (p) { return p.online; });
    return '<div class="tip-h">Shorts</div>' +
      '<div class="tip-n">' + on.length + ' sur ' + ppl.length + ' connecté' + (on.length > 1 ? 's' : '') + '</div>' +
      '<div class="tip-l">' + ppl.map(function (p) {
        return '<div class="tip-p' + (p.online ? '' : ' off') + '">' + avatar(p.name, p.online ? p.color : '#3a3470', 22) + '<span>' + esc(p.name) + (p.me ? ' (vous)' : '') + '</span></div>';
      }).join('') + '</div>';
  }
  function renderHome() {
    if (!homeGeo) homeGeo = SCENES.home(VOX);
    $('home').innerHTML =
      '<header class="topbar">' +
        '<div style="display:flex;align-items:center;gap:12px"><svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 3l13 7.5v15L17 33 4 25.5v-15z" fill="#1a1233"/><path d="M17 6l10.5 6L17 18 6.5 12z" fill="#8af0de"/><path d="M6.5 12L17 18v12L6.5 24z" fill="#46d6c0"/><path d="M27.5 12L17 18v12l10.5-6z" fill="#2b8f86"/></svg><span class="brand">' + esc(appName) + '</span></div>' +
        '<div data-me class="me">' + avatar(meName(), '#ffc23d', 30) + '<span>' + esc(meName()) + '</span></div>' +
      '</header>' +
      '<div style="position:absolute;top:96px;left:40px;z-index:2"><h1 class="h-title">Environnements</h1></div>' +
      '<div aria-hidden="true" style="position:absolute;left:302px;top:167px;width:836px;height:482px;border-radius:50%;border:2px dashed #241d4d"></div>' +
      '<div aria-hidden="true" style="position:absolute;left:380px;top:212px;width:680px;height:392px;border-radius:50%;border:2px dashed #2a2259"></div>' +
      '<div aria-hidden="true" style="position:absolute;left:640px;top:330px;width:160px;height:160px;border-radius:50%;background:radial-gradient(circle,rgba(255,194,61,.35) 0%,rgba(255,194,61,0) 70%)"></div>' +
      '<div aria-hidden="true" style="opacity:.28;filter:saturate(.35)">' + faces(homeGeo.dim) + '</div>' +
      '<div aria-hidden="true">' + faces(homeGeo.faces) + ovs(homeGeo.ov) + '</div>' +
      '<button class="hit" id="go-shorts" aria-label="Ouvrir l’environnement Shorts" style="left:870px;top:140px;width:360px;height:440px"></button>' +
      '<div id="planet-tip" class="paper" style="left:1238px;top:280px">' + tipHtml() + '</div>';
    homeExtras.forEach(function (el) { $('home').appendChild(el); });

    var go = $('go-shorts'), tip = $('planet-tip');
    var show = function () { tip.innerHTML = tipHtml(); tip.classList.add('on'); }, hide = function () { tip.classList.remove('on'); };
    go.addEventListener('mouseenter', show); go.addEventListener('mouseleave', hide);
    go.addEventListener('focus', show); go.addEventListener('blur', hide);
    go.addEventListener('click', openOffice);
  }

  // ---------- Navigation ----------
  var where = 'home', mounted = false;
  function openOffice() {
    if (where === 'office') return;
    where = 'office';
    if (!mounted) { QG.mount($('office'), { back: closeOffice, toast: toast }); mounted = true; }
    var home = $('home'), off = $('office');
    home.style.transformOrigin = '1050px 360px';
    home.classList.add('zoom-out');
    off.classList.add('enter');
    off.classList.remove('hidden');
    setTimeout(function () { off.classList.remove('enter'); }, 250);
  }
  function closeOffice() {
    if (where === 'home') return;
    where = 'home';
    renderHome();
    $('office').classList.add('hidden');
    $('home').classList.remove('zoom-out');
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (where === 'office' && QG.escape()) return; closeOffice(); } });

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2800);
  }

  fit();
  stars();
  renderHome();
  NET.on(function () {
    var el = document.querySelector('#home [data-me]'), n = meName();
    if (el && el.textContent !== n.charAt(0).toUpperCase() + n) { el.lastChild.textContent = n; el.firstChild.textContent = n.charAt(0).toUpperCase(); }
    var tip = $('planet-tip'); if (tip && tip.classList.contains('on')) tip.innerHTML = tipHtml();
  });
  NET.start();

  // ---------- Version et mises à jour (appli installée uniquement) ----------
  if (window.planetesApp) {
    planetesApp.version().then(function (v) {
      var el = document.createElement('div'); el.className = 'appver'; el.textContent = 'Version ' + v;
      $('home').appendChild(el); homeExtras.push(el);
    });
    planetesApp.onUpdateReady(function (v) {
      var bar = $('update');
      if (!bar) {
        bar = document.createElement('div'); bar.id = 'update'; bar.className = 'update paper'; bar.setAttribute('role', 'status');
        bar.innerHTML = '<span></span><button class="btn primary mini" type="button">Redémarrer</button>';
        bar.querySelector('button').addEventListener('click', function () { planetesApp.restartToUpdate(); });
        $('stage').appendChild(bar);
      }
      bar.firstChild.textContent = 'Nouvelle version ' + v + ' prête';
    });
  }
  setInterval(function () { var tip = $('planet-tip'); if (where === 'home' && tip && tip.classList.contains('on')) tip.innerHTML = tipHtml(); }, 2000);
})();
