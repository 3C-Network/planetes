// Planètes : accueil (le système des planètes) et navigation.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var APP = 'Planètes';
  document.title = APP;

  // ---------- Mise à l'échelle : la scène est pensée pour 1440 × 900 et remplit toute la fenêtre ----------
  // L'échelle garde au moins 1440 × 900 visibles ; la place en plus élargit (ou allonge) la scène,
  // et chaque écran colle ses éléments aux bords. window.STAGE = { w, h, k } en unités de la scène.
  function fit() {
    var k = Math.min(window.innerWidth / 1440, window.innerHeight / 900), st = $('stage');
    window.STAGE = { w: Math.ceil(window.innerWidth / k), h: Math.ceil(window.innerHeight / k), k: k };
    st.style.width = STAGE.w + 'px'; st.style.height = STAGE.h + 'px';
    st.style.transform = 'scale(' + k + ')';
    window.dispatchEvent(new Event('stage-resize'));
  }
  window.addEventListener('resize', fit);

  function stars() {
    var seed = 7, h = '';
    for (var i = 0; i < 220; i++) {
      seed = (seed * 9301 + 49297) % 233280; var x = Math.round(seed / 233280 * 3200);
      seed = (seed * 9301 + 49297) % 233280; var y = Math.round(seed / 233280 * 1900);
      seed = (seed * 9301 + 49297) % 233280; var r = seed / 233280 > 0.85 ? 3 : 2;
      h += '<div class="star' + (i % 4 === 0 ? ' tw' : '') + '" style="left:' + x + 'px;top:' + y + 'px;width:' + r + 'px;height:' + r + 'px;opacity:' + (0.3 + (seed % 50) / 100) + ';animation-delay:' + (i % 7) * 0.4 + 's"></div>';
    }
    $('stars').innerHTML = h;
  }

  // ---------- Accueil ----------
  var geo = null, version = '';
  function me() { var p = QG.people().filter(function (x) { return x.me; })[0]; return p || { name: 'Pierre', color: '#ffc23d' }; }
  function avatar(name, color, size) {
    return '<span class="av" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.5) + 'px;background:' + color + '">' + esc(name.charAt(0).toUpperCase()) + '</span>';
  }
  // Infobulle de la planète : qui est connecté.
  function tipHtml() {
    var ppl = QG.people(), on = ppl.filter(function (p) { return p.online; });
    return '<div class="tip-h">Shorts</div>' +
      '<div class="tip-n">' + on.length + ' sur ' + ppl.length + ' connecté' + (on.length > 1 ? 's' : '') + '</div>' +
      '<div class="tip-l">' + ppl.map(function (p) {
        return '<div class="tip-p' + (p.online ? '' : ' off') + '">' + avatar(p.name, p.online ? p.color : '#3a3470', 22) + '<span>' + esc(p.name) + (p.me ? ' (vous)' : '') + (p.afk ? ' · absent' : '') + '</span></div>';
      }).join('') + '</div><div class="tip-go">Cliquer pour entrer</div>';
  }
  function orbit(c) {
    var C = geo.sun.c, dx = c[0] - C[0], dy = (c[1] - C[1]) / 0.577;
    return { r: Math.hypot(dx, dy), a: Math.atan2(dy, dx) };
  }
  function renderHome() {
    if (!geo) {
      geo = SCENES.home();
      geo.planets.forEach(function (p) { var o = orbit(p.c); p.r = o.r; p.a0 = o.a; });
    }
    var C = geo.sun.c, radii = [];
    geo.planets.forEach(function (p) { if (!radii.some(function (r) { return Math.abs(r - p.r) < 30; })) radii.push(p.r); });
    var m = me();
    $('home').innerHTML =
      '<header class="topbar">' +
        '<div class="tb-l"><svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 3l13 7.5v15L17 33 4 25.5v-15z" fill="#1a1233"/><path d="M17 6l10.5 6L17 18 6.5 12z" fill="#8af0de"/><path d="M6.5 12L17 18v12L6.5 24z" fill="#46d6c0"/><path d="M27.5 12L17 18v12l10.5-6z" fill="#2b8f86"/></svg><span class="brand">' + APP + '</span></div>' +
        '<div class="presence-wrap"><button class="presence me-btn" data-me aria-haspopup="true" aria-expanded="false"></button>' +
          '<div class="pop paper" data-mepop hidden></div></div>' +
      '</header>' +
      '<div class="home-title"><h1 class="h-title">Vos planètes</h1><p data-hsub></p></div>' +
      '<div class="home-scene" data-scene>' +
      '<svg class="orbits" width="1440" height="900" aria-hidden="true">' + radii.map(function (r) { return '<ellipse cx="' + C[0] + '" cy="' + C[1] + '" rx="' + r.toFixed(0) + '" ry="' + (r * 0.577).toFixed(0) + '"/>'; }).join('') + '</svg>' +
      '<div class="sun" style="z-index:20"><div class="sunglow" style="left:' + (C[0] - 110) + 'px;top:' + (C[1] - 110) + 'px"></div>' + VOX.html(geo.sun.faces) + '</div>' +
      geo.planets.map(function (p) {
        var lab = p.label ? '<div class="ov name big" style="left:' + p.label[0].toFixed(0) + 'px;top:' + p.label[1].toFixed(0) + 'px">Shorts</div><div class="ov sub" data-psub style="left:' + p.label[0].toFixed(0) + 'px;top:' + p.label[1].toFixed(0) + 'px"></div>' : '';
        var hit = p.id === 'shorts' ? '<button class="hit" id="go-shorts" aria-label="Entrer sur la planète Shorts" style="left:' + (p.c[0] - 185) + 'px;top:' + (p.c[1] - 170) + 'px;width:370px;height:330px"></button>' : '';
        return '<div class="planet' + (p.dim ? ' dim' : '') + '" data-planet="' + p.id + '"><div class="pl-in">' + VOX.html(p.faces) + '</div>' + lab + hit + '</div>';
      }).join('') +
      '<div id="planet-tip" class="paper"></div>' +
      '</div>' +
      '<div class="appver" data-ver>' + APP + (version ? ' · version ' + esc(version) : '') + '</div>';

    var go = $('go-shorts'), tip = $('planet-tip');
    var show = function () { tip.innerHTML = tipHtml(); tip.classList.add('on'); hover = true; }, hide = function () { tip.classList.remove('on'); hover = false; };
    go.addEventListener('mouseenter', show); go.addEventListener('mouseleave', hide);
    go.addEventListener('focus', show); go.addEventListener('blur', hide);
    go.addEventListener('click', openOffice);
    var mb = document.querySelector('#home [data-me]'), mp = document.querySelector('#home [data-mepop]');
    mb.addEventListener('click', function (e) { e.stopPropagation(); setMePop(mp.hidden); });
    mp.addEventListener('click', function (e) { e.stopPropagation(); });
    meUI(true);
  }
  function setMePop(open) {
    var mp = document.querySelector('#home [data-mepop]'), mb = document.querySelector('#home [data-me]');
    if (!mp) return false;
    var was = !mp.hidden; mp.hidden = !open; mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) meUI(true);
    return was;
  }
  document.addEventListener('click', function () { setMePop(false); });
  // Encart du profil, en haut à droite de l'accueil.
  var lastMe = '';
  function meUI(force) {
    var mb = document.querySelector('#home [data-me]'), mp = document.querySelector('#home [data-mepop]');
    if (!mb) return;
    var m = me(), s = NET.snapshot(), p = window.PROFIL ? PROFIL.get() : { afk: false };
    var h = avatar(m.name, m.color, 28) + '<span class="me-n"><b>' + esc(m.name) + '</b><em class="' + (p.afk ? 'afk' : 'on') + '">' + (p.afk ? 'Absent' : 'Disponible') + '</em></span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    if (h !== mb._h) { mb._h = h; mb.innerHTML = h; }
    var taken = QG.people().filter(function (x) { return !x.me; }).map(function (x) { return x.color.toLowerCase(); });
    var ph = (window.PROFIL ? PROFIL.html(m.name, m.color, taken) : '') +
      (s.me ? '<div class="pop-f"><span>' + esc(s.email) + '</span><button class="linkbtn sm" data-signout>Se déconnecter</button></div>'
        : s.state === 'demo' ? '<div class="pop-f"><span>Mode démonstration</span></div>' : '');
    if ((force || !mp.hidden) && ph !== lastMe) {
      lastMe = ph; mp.innerHTML = ph;
      if (window.PROFIL) PROFIL.wire(mp);
      var so = mp.querySelector('[data-signout]'); if (so) so.addEventListener('click', function () { NET.signOut(); setMePop(false); });
    }
    var on = QG.people().filter(function (x) { return x.online; }).length, all = QG.people().length;
    var sub = document.querySelector('#home [data-psub]'), st = 'Planète partagée · ' + on + ' / ' + all + ' en ligne';
    if (sub && sub.textContent !== st) { sub.textContent = st; sub.classList.remove('swap'); void sub.offsetWidth; sub.classList.add('swap'); }
    var hs = document.querySelector('#home [data-hsub]'), c = QG.counts();
    var hx = c.wait ? c.wait + ' validation' + (c.wait > 1 ? 's' : '') + ' vous attend' + (c.wait > 1 ? 'ent' : '') + ' sur Shorts' : c.work ? c.work + ' agent' + (c.work > 1 ? 's' : '') + ' au travail sur Shorts' : 'Shorts est ouverte · les autres planètes arrivent bientôt';
    if (hs && hs.textContent !== hx) { hs.textContent = hx; hs.classList.remove('swap'); void hs.offsetWidth; hs.classList.add('swap'); }
  }

  // ---------- Mouvement des planètes : immobiles sur leur orbite, hauts et bas en douceur ----------
  var hover = false, t0 = performance.now(), paused = 0, pauseAt = 0;
  function animate(now) {
    if (where === 'home' && geo) {
      if (hover && !pauseAt) pauseAt = now;
      if (!hover && pauseAt) { paused += now - pauseAt; pauseAt = 0; }
      var t = ((pauseAt || now) - t0 - paused) / 1000, C = geo.sun.c;
      geo.planets.forEach(function (p, i) {
        var el = document.querySelector('#home [data-planet="' + p.id + '"]'); if (!el) return;
        var a = p.a0;   // les planètes restent à leur place sur l'orbite ; seul le léger flottement les anime
        var x = C[0] + p.r * Math.cos(a), y = C[1] + p.r * 0.577 * Math.sin(a);
        var bob = Math.sin(t * 2 * Math.PI / (5.2 + i * 0.9) + i * 1.7) * 7;
        var s = 1 + 0.07 * Math.sin(a);
        var dx = x - p.c[0], dy = y - p.c[1] + bob;
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
        el.style.transformOrigin = p.c[0].toFixed(0) + 'px ' + p.c[1].toFixed(0) + 'px';
        el.style.zIndex = Math.sin(a) > 0 ? 30 + i : 10 + i;
        if (p.id === 'shorts') {
          p.now = [x, y + bob];
          var tip = $('planet-tip');
          if (tip) { var right = x + 200 + 230 < 1440; tip.style.left = (right ? x + 200 : x - 200 - 230).toFixed(0) + 'px'; tip.style.top = Math.max(90, y - 150).toFixed(0) + 'px'; }
        }
      });
    }
    requestAnimationFrame(animate);
  }

  // ---------- Navigation ----------
  var where = 'home', mounted = false;
  function openOffice() {
    if (where === 'office') return;
    where = 'office';
    if (!mounted) { QG.mount($('office'), { back: closeOffice, toast: toast }); mounted = true; }
    var home = $('home'), off = $('office'), sp = geo && geo.planets.filter(function (p) { return p.id === 'shorts'; })[0];
    var sc = home.querySelector('[data-scene]'), ox = sc ? sc.offsetLeft : 0, oy = sc ? sc.offsetTop : 0;
    home.style.transformOrigin = sp && sp.now ? (sp.now[0] + ox).toFixed(0) + 'px ' + (sp.now[1] + oy).toFixed(0) + 'px' : (1050 + ox) + 'px ' + (360 + oy) + 'px';
    home.classList.add('zoom-out');
    off.classList.add('enter');
    off.classList.remove('hidden');
    setTimeout(function () { off.classList.remove('enter'); }, 250);
  }
  function closeOffice() {
    if (where === 'home') return;
    where = 'home'; hover = false;
    renderHome();
    $('office').classList.add('hidden');
    $('home').classList.remove('zoom-out');
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (where === 'home') { setMePop(false); return; }
    if (QG.escape()) return;
    closeOffice();
  });

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('on'); void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 3000);
  }

  fit();
  stars();
  renderHome();
  requestAnimationFrame(animate);
  NET.on(function () { meUI(false); var tip = $('planet-tip'); if (tip && tip.classList.contains('on')) tip.innerHTML = tipHtml(); });
  if (window.PROFIL) PROFIL.on(function () { setTimeout(function () { meUI(true); }, 0); });
  NET.start();

  // ---------- Version et mises à jour (appli de bureau) ----------
  if (window.planetesApp) {
    planetesApp.version().then(function (v) {
      version = v;
      var el = document.querySelector('#home [data-ver]'); if (el) el.textContent = APP + ' · version ' + v;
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
  setInterval(function () { if (where !== 'home') return; meUI(false); var tip = $('planet-tip'); if (tip && tip.classList.contains('on')) tip.innerHTML = tipHtml(); }, 1500);
})();
