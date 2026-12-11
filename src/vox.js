var VOX = (function () {
function hx(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
function mix(c, t, f) { var a = hx(c), b = hx(t); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * f); }).join(',') + ')'; }
function Scene(u, ox, oy) { this.u = u; this.ox = ox; this.oy = oy; this.base = []; this.objs = []; }
Scene.prototype.p = function (x, y, z) { var u = this.u; return [this.ox + (x - y) * u * 0.866, this.oy + (x + y) * u * 0.5 - z * u]; };
Scene.prototype.box = function (x, y, z, w, d, h, c, o) { (o && o.base ? this.base : this.objs).push({ x: x, y: y, z: z, w: w, d: d, h: h, c: c, o: o || {}, s: this }); };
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
function split(scenes) {
var base = [], top = [], objs = [];
scenes.forEach(function (s) { s.base.forEach(function (b) { draw(b, base); }); });
scenes.forEach(function (s) { objs = objs.concat(s.objs); });
objs.sort(function (a, b) { return (a.x + a.w / 2 + a.y + a.d / 2 + a.z + a.h / 2 + (a.o.bias || 0)) - (b.x + b.w / 2 + b.y + b.d / 2 + b.z + b.h / 2 + (b.o.bias || 0)); });
objs.forEach(function (b) { draw(b, top); });
return { base: base, objs: top };
}
function render(scenes) { var r = split(scenes); return r.base.concat(r.objs); }
// Mini-agent cubique. Repère local : a = largeur (0..6), b = profondeur (0..3, 3 = face avant), c = hauteur.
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
var face = fx ? 'x' : 'y';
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
if (st === 'done') { part(5.4, 3.1, 2.2, 1.1, 1.1, 1.3, '#f4efe6'); part(5.6, 3.3, 3.5, 0.7, 0.7, 0.15, '#6b3d1f', { line: false }); }
if (st === 'err') { part(1, 1, 7, 1.2, 1.2, 1.2, '#9aa0b8', { lc: '#4a4560' }); part(2.6, 1.4, 8.6, 0.9, 0.9, 0.9, '#b5bacd', { lc: '#4a4560' }); }
var r = { bbox: bb };
var anchor = function (a, b, c) { var X = fx ? x + b * k : x + a * k, Y = fx ? y + (6 - a) * k : y + b * k; return S.p(X, Y, z + c * k); };
if (st === 'wait') { part(2.3, 1, 8.2, 1.5, 1.5, 1.5, '#ffc23d'); r.bang = anchor(3.05, 1.75, 8.95); }
if (st === 'err') { part(6.8, 2, 6, 1.4, 1.4, 1.4, '#ff4d4d'); r.err = anchor(7.5, 2.7, 7.4); }
r.head = anchor(3, 1.5, 6);
return r;
}
return { Scene: Scene, render: render, split: split, critter: critter, mix: mix };
})();
