// Planètes : moteur de cubes isométriques dessinés en CSS (un polygone par face visible).
// Repère : x vers la droite-bas, y vers la gauche-bas, z vers le haut. Le spectateur regarde depuis +x, +y, +z.
var VOX = (function () {
function hx(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
function mix(c, t, f) {
  if (typeof c !== 'string' || c[0] !== '#') return c;
  var a = hx(c), b = hx(t); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * f); }).join(',') + ')';
}
function Scene(u, ox, oy) { this.u = u; this.ox = ox; this.oy = oy; this.base = []; this.objs = []; this.dz = 0; }
Scene.prototype.p = function (x, y, z) { var u = this.u; return [this.ox + (x - y) * u * 0.866, this.oy + (x + y) * u * 0.5 - z * u]; };
Scene.prototype.box = function (x, y, z, w, d, h, c, o) { (o && o.base ? this.base : this.objs).push({ x: x, y: y, z: z + this.dz, w: w, d: d, h: h, c: c, o: o || {}, s: this }); };
function poly(pts, bg) {
  var a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  pts.forEach(function (p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); });
  var l = Math.floor(a), t = Math.floor(b);
  return { style: 'position:absolute;left:' + l + 'px;top:' + t + 'px;width:' + (Math.ceil(c) - l + 1) + 'px;height:' + (Math.ceil(d) - t + 1) + 'px;background:' + bg + ';clip-path:polygon(' + pts.map(function (p) { return (p[0] - l).toFixed(1) + 'px ' + (p[1] - t).toFixed(1) + 'px'; }).join(',') + ')' };
}
function draw(b, out) {
  var s = b.s, x = b.x, y = b.y, z = b.z, w = b.w, d = b.d, h = b.h, o = b.o;
  var P = function (i, j, k) { return s.p(i, j, k); };
  var T = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  if (o.line !== false && !o.flat) {
    var H = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z), P(x, y + d, z + h)];
    var cx = 0, cy = 0; H.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= 6; cy /= 6;
    var g = (o.lw || 2.2) * (s.lk || 1);
    out.push(poly(H.map(function (p) { var dx = p[0] - cx, dy = p[1] - cy, n = Math.sqrt(dx * dx + dy * dy) || 1; return [p[0] + dx / n * g, p[1] + dy / n * g]; }), o.lc || '#1a1233'));
  }
  if (!o.flat) {
    out.push(poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], o.left || b.c));
    out.push(poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], o.right || mix(b.c, '#140c2e', 0.32)));
  }
  out.push(poly(T, o.top || mix(b.c, '#ffffff', 0.3)));
}

// ---------- Ordre de dessin ----------
// Deux boîtes ne se gênent que si leurs hexagones à l'écran se chevauchent : test exact sur les trois
// directions de l'isométrie (x - y, y - z, x - z). Quand elles se chevauchent, un plan qui les sépare
// dit laquelle est devant (celle du côté du spectateur). On trie ensuite tout le monde dans cet ordre.
var EPS = 1e-4;
function spans(b) {
  return [b.x - b.y - b.d, b.x + b.w - b.y, b.y - b.z - b.h, b.y + b.d - b.z, b.x - b.z - b.h, b.x + b.w - b.z];
}
function overlap(a, b) {
  return a[0] < b[1] - EPS && b[0] < a[1] - EPS && a[2] < b[3] - EPS && b[2] < a[3] - EPS && a[4] < b[5] - EPS && b[4] < a[5] - EPS;
}
function center(b) { return b.x + b.w / 2 + b.y + b.d / 2 + b.z + b.h / 2 + (b.o.bias || 0); }
// Vrai si a doit être dessinée avant b.
function before(a, b) {
  if (a.x + a.w <= b.x + EPS) return true; if (b.x + b.w <= a.x + EPS) return false;
  if (a.y + a.d <= b.y + EPS) return true; if (b.y + b.d <= a.y + EPS) return false;
  if (a.z + a.h <= b.z + EPS) return true; if (b.z + b.h <= a.z + EPS) return false;
  return center(a) < center(b);
}
function sortBoxes(list) {
  var n = list.length;
  if (n < 2) return list.slice();
  var sp = list.map(spans), cen = list.map(center), next = list.map(function () { return []; }), deg = new Array(n).fill(0);
  for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
    if (!overlap(sp[i], sp[j])) continue;
    if (before(list[i], list[j])) { next[i].push(j); deg[j]++; } else { next[j].push(i); deg[i]++; }
  }
  // Tri topologique ; à égalité, la boîte la plus au fond d'abord. Un cycle (boîtes imbriquées) est rompu au plus profond.
  var out = [], done = new Array(n).fill(false);
  for (var k = 0; k < n; k++) {
    var best = -1;
    for (var m = 0; m < n; m++) if (!done[m] && deg[m] === 0 && (best < 0 || cen[m] < cen[best])) best = m;
    if (best < 0) for (var q = 0; q < n; q++) if (!done[q] && (best < 0 || cen[q] < cen[best])) best = q;
    done[best] = true; out.push(list[best]);
    next[best].forEach(function (t) { deg[t]--; });
  }
  return out;
}
function split(scenes) {
  var base = [], top = [], objs = [];
  scenes.forEach(function (s) { s.base.forEach(function (b) { draw(b, base); }); });
  scenes.forEach(function (s) { objs = objs.concat(s.objs); });
  sortBoxes(objs).forEach(function (b) { draw(b, top); });
  return { base: base, objs: top };
}
function render(scenes) { var r = split(scenes); return r.base.concat(r.objs); }
function html(list) { return list.map(function (f) { return '<div style="' + f.style + '"></div>'; }).join(''); }

// Mini-agent cubique (accueil). Repère local : a = largeur (0..6), b = profondeur (0..3, 3 = face avant), c = hauteur.
function critter(S, x, y, z, k, opt) {
  opt = opt || {};
  var col = opt.col || '#e2764c', fx = opt.face === 'x', st = opt.state || 'idle', dark = '#1a1233';
  var bb = [Infinity, Infinity, -Infinity, -Infinity];
  function part(a, b, c, wa, wb, hc, color, o) {
    var X, Y, W, D;
    if (fx) { X = x + b * k; Y = y + (6 - a - wa) * k; W = wb * k; D = wa * k; } else { X = x + a * k; Y = y + b * k; W = wa * k; D = wb * k; }
    S.box(X, Y, z + c * k, W, D, hc * k, color, o);
    [[X, Y, z + c * k], [X + W, Y + D, z + (c + hc) * k], [X + W, Y, z + c * k], [X, Y + D, z + c * k], [X, Y, z + (c + hc) * k]].forEach(function (q) { var p = S.p(q[0], q[1], q[2]); bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); });
  }
  [0.4, 1.8, 3.2, 4.6].forEach(function (a) { part(a, 1, 0, 1, 1, 1.6, col); });
  part(0, 0, 1.6, 6, 3, 4, col);
  part(-1, 1, 2.6, 1, 1, 1.2, col);
  if (st === 'wait') part(6, 1, 4.2, 1, 1, 2.8, col); else part(6, 1, 2.6, 1, 1, 1.2, col);
  var eye = st === 'err' ? '#ff5a5a' : dark;
  part(1.5, 3, 3.4, 0.7, 0.2, 1.5, eye, { line: false, top: eye, right: eye });
  part(3.8, 3, 3.4, 0.7, 0.2, 1.5, eye, { line: false, top: eye, right: eye });
  if (opt.cap) { part(0.4, 0.3, 5.6, 5.2, 2.4, 0.8, opt.cap); part(2.5, 1, 6.4, 1, 1, 0.7, opt.cap); }
  if (st === 'work') {
    var hp = '#5cc8ff';
    part(-0.7, 1, 3.9, 0.7, 1.1, 1.7, hp);
    part(6, 1, 3.9, 0.7, 1.1, 1.7, hp);
    part(-0.7, 1.2, 5.6, 7.4, 0.7, 0.6, hp);
  }
  return { bbox: bb };
}
return { Scene: Scene, render: render, split: split, sortBoxes: sortBoxes, spans: spans, overlap: overlap, before: before, critter: critter, mix: mix, html: html };
})();
