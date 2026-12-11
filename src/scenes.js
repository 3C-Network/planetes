var SCENES = (function () {
function render(VOX, list) { var out = []; list.forEach(function (s) { out = out.concat(VOX.render([s])); }); return out; }
function at(p, txt, cls) { return { style: 'left:' + Math.round(p[0]) + 'px;top:' + Math.round(p[1]) + 'px', txt: txt, cls: cls || '' }; }
function lab(S, x, y, z, txt, cls) { return at(S.p(x, y, z), txt, cls); }

function sheet(VOX) {
var sc = [], ov = [];
['work', 'wait', 'err', 'done'].forEach(function (st, i) {
var S = new VOX.Scene(20, 190 + i * 340, 330);
var r = VOX.critter(S, 0, 0, 0, 1, { state: st });
sc.push(S);
if (r.bang) ov.push(at(r.bang, '!', 'bang'));
if (r.err) ov.push(at(r.err, '×', 'errx'));
});
['#ffc23d', '#5cc8ff', '#ff8fc4'].forEach(function (c, i) {
var S = new VOX.Scene(13, 133 + i * 180, 660);
VOX.critter(S, 0, 0, 0, 1, { cap: c });
sc.push(S);
});
var A = new VOX.Scene(14, 821, 670);
A.box(1.7, 0.2, 0, 0.6, 0.6, 2, '#8a5a3b');
A.box(0, 0, 2, 4, 0.6, 0.6, '#6b4bd6'); A.box(0, 0, 5.4, 4, 0.6, 0.6, '#6b4bd6');
A.box(0, 0, 2.6, 0.6, 0.6, 2.8, '#6b4bd6'); A.box(3.4, 0, 2.6, 0.6, 0.6, 2.8, '#6b4bd6');
A.box(0.6, 0.2, 2.6, 2.8, 0.2, 2.8, '#bdf0ff', { line: false, left: 'rgba(189,240,255,0.85)' });
var B = new VOX.Scene(14, 992, 670);
B.box(0, 0.4, 0, 1.2, 1.8, 2.6, '#5cc8ff'); B.box(0, 0.8, 2.6, 4.6, 1, 0.7, '#5cc8ff'); B.box(3.4, 0.4, 0, 1.2, 1.8, 2.6, '#5cc8ff');
var C = new VOX.Scene(14, 1153, 670);
C.box(0, 0, 0, 4, 0.8, 2.6, '#231a4a');
[0, 1, 2, 3, 4].forEach(function (i) { C.box(i * 0.8, 0, 2.9, 0.8, 0.8, 0.6, i % 2 ? '#231a4a' : '#f4efe6'); });
var D = new VOX.Scene(14, 1331, 670);
D.box(0, 0, 0, 4, 3, 0.5, '#57c26a'); D.box(0, 0, 0.5, 4, 3, 0.5, '#9b7bff'); D.box(0.5, 0.5, 1, 3, 2.2, 0.15, '#fbf7ef'); D.box(0, 0, 1.15, 4, 3, 0.5, '#ffc23d');
sc.push(A, B, C, D);
return { faces: render(VOX, sc), ov: ov };
}

function planet(S, n, h, deep, side, top, rim) {
S.box(0, 0, 0, n, n, h - 2, deep);
S.box(0, 0, h - 2, n, n, 1, side);
S.box(0, 0, h - 1, n, n, 1, top);
if (rim) { S.box(n - 1.2, 0.6, h, 1, 1, 0.4, rim); S.box(0.5, n - 1.4, h, 1.2, 1, 0.4, rim); S.box(n - 2, n - 1.1, h, 0.9, 0.9, 0.3, rim); }
}

function home(VOX) {
var ov = [];

var M = new VOX.Scene(14, 560, 250);
M.box(2, 2, -2, 1.6, 1.6, 1.6, '#4f2470'); M.box(4.6, 4, -1.2, 1, 1, 1, '#4f2470');
planet(M, 7, 4, '#4f2470', '#7a3fa0', '#e39af5', '#f3c4ff');
M.box(1.6, 2.6, 4, 0.3, 0.3, 2.6, '#8a5a3b'); M.box(3.6, 2.6, 4, 0.3, 0.3, 2.6, '#8a5a3b');
M.box(1.2, 2.9, 5, 3, 0.3, 2.4, '#fbf7ef');
M.box(1.5, 3.2, 5.4, 0.9, 0.1, 0.9, '#ff7a59', { line: false }); M.box(2.5, 3.2, 6.1, 1, 0.1, 0.8, '#5cc8ff', { line: false }); M.box(3.2, 3.2, 5.3, 0.8, 0.1, 1.1, '#ffc23d', { line: false });
M.box(4.8, 5, 4, 0.9, 0.9, 0.8, '#ff5a5a'); M.box(5.2, 3.8, 4, 0.8, 0.8, 0.7, '#5c8dff');

var L = new VOX.Scene(17, 300, 410);
L.box(2, 5, -2, 1.6, 1.6, 1.6, '#6a2f18'); L.box(5, 2, -1.3, 1.2, 1.2, 1.2, '#6a2f18');
planet(L, 8, 4, '#6a2f18', '#9a4a2a', '#f0a24a', '#ffc77a');
L.box(1, 1, 4, 1.6, 1.6, 1.6, '#b9783e'); L.box(1, 2.8, 4, 1.6, 1.6, 1.6, '#b9783e'); L.box(1.2, 1.6, 5.6, 1.4, 1.4, 1.4, '#c98a4e');
L.box(5, 2.1, 4, 0.6, 0.3, 0.7, '#5a4a7a');
L.box(4, 2.3, 4.7, 2.6, 0.4, 2.6, '#fbf7ef');
L.box(4.4, 2.7, 5.1, 1.8, 0.1, 1.8, '#ff5a5a', { line: false });
L.box(4.75, 2.8, 5.45, 1.1, 0.1, 1.1, '#fbf7ef', { line: false });
L.box(5.05, 2.9, 5.75, 0.5, 0.1, 0.5, '#ff5a5a', { line: false });
L.box(4.6, 5.2, 4, 0.5, 0.5, 0.8, '#5a4a7a');
L.box(3.9, 5.3, 4.8, 2.4, 0.4, 1.7, '#231a4a');
L.box(4.2, 5.7, 5.9, 0.4, 0.1, 0.4, '#ff3b3b', { line: false });

var H = new VOX.Scene(16, 720, 440);
H.box(0, 0, 0, 4, 4, 4, '#ffc23d');
H.box(1, 1, 4, 2, 2, 0.6, '#ffe08a');

var S = new VOX.Scene(22, 1050, 400);
S.box(2, 6, -2.2, 1.6, 1.6, 1.6, '#155a55'); S.box(6, 3, -1.4, 1.1, 1.1, 1.1, '#155a55');
planet(S, 9, 5, '#155a55', '#2b8f86', '#46d6c0', '#8af0de');
S.box(1, 0.8, 5, 2.6, 0.6, 4.6, '#231a4a');
S.box(1.25, 1.4, 5.35, 2.1, 0.12, 3.9, '#7fe8ff', { line: false });
S.box(1.4, 1.52, 5.6, 1.8, 0.06, 0.2, '#fbf7ef', { line: false });
S.box(1.95, 1.52, 6.9, 0.8, 0.1, 1, '#ff5d7a', { line: false });
S.box(4.8, 0.8, 5, 1.8, 0.5, 3.2, '#231a4a');
S.box(5, 1.3, 5.3, 1.4, 0.12, 2.6, '#ffd1e3', { line: false });
S.box(5.4, 1.42, 6.3, 0.6, 0.1, 0.7, '#ff5d7a', { line: false });
S.box(5.8, 6.6, 5, 2, 1.3, 1.3, '#231a4a');
[0, 1, 2, 3].forEach(function (i) { S.box(5.8 + i * 0.5, 6.6, 6.45, 0.5, 1.3, 0.35, i % 2 ? '#231a4a' : '#f4efe6'); });
S.box(1.4, 7, 5, 1.8, 1.2, 0.25, '#fbf7ef'); S.box(1.4, 7, 5.25, 1.8, 1.2, 0.25, '#46d6c0'); S.box(1.4, 7, 5.5, 1.8, 1.2, 0.25, '#ff8fc4');
VOX.critter(S, 1.0, 4.2, 5, 0.42, { state: 'work' });
VOX.critter(S, 6.6, 3.2, 5, 0.42, { state: 'work', face: 'x' });
ov.push(lab(S, 9, 9, 0, 'Shorts', 'name big'));
ov.push(lab(S, 9, 9, 0, 'Environnement partagé', 'sub'));
// Les environnements pas encore ouverts restent en retrait, sans nom.
return { faces: render(VOX, [H, S]), dim: render(VOX, [M, L]), ov: ov };
}

function office(VOX, st) {
st = st || {};
var ov = [], ag = [], nWait = 0;
var S = new VOX.Scene(29, 472, 302);
var WH = 7.5;
S.box(0, -0.6, 0, 22, 0.6, WH, '#4b3f8f', { base: true });
S.box(-0.6, -0.6, 0, 0.6, 16.6, WH, '#3f3582', { base: true, right: '#352c6e' });
S.box(0, 0, -0.8, 22, 16, 0.8, '#b97a45', { base: true });
for (var i = 0; i < 11; i++) for (var j = 0; j < 8; j++) S.box(i * 2, j * 2, 0, 2, 2, 0, '#000', { base: true, flat: true, line: false, top: (i + j) % 2 ? '#d9a066' : '#cf955b' });
S.box(0, 0, 0, 22, 0.12, 0.45, '#352c6e', { base: true, line: false });
S.box(0, 0, 0, 0.12, 16, 0.45, '#2c245c', { base: true, line: false });
var rugs = [[2.5, 2.5, 8, 5, '#57b8a8', 'Bureau d’écriture'], [12, 2, 8.5, 5.5, '#6b8fe0', 'Cabine son'], [2.5, 9, 8, 5.5, '#d97aa8', 'Salle de montage'], [12, 9, 8.5, 5.5, '#79b86a', 'Publication']];
rugs.forEach(function (r) { S.box(r[0], r[1], 0, r[2], r[3], 0, '#000', { base: true, flat: true, line: false, top: r[4] }); });
S.box(1.5, 0, 3.1, 6, 0.25, 3.5, '#c98a4e');
var cards = ['#ffd27a', '#ffd27a', '#ffd27a', '#9adcff', '#ffb3d6', '#9adcff'];
cards.forEach(function (c, n) { S.box(1.9 + (n % 3) * 1.9, 0.25, 3.4 + (n < 3 ? 1.5 : 0), 1.5, 0.08, 1.1, c, { lw: 1.2 }); });
S.box(8.5, 0, 3.2, 5.6, 0.25, 3.4, '#151030');
for (var a = 0; a < 3; a++) for (var b = 0; b < 2; b++) S.box(15 + a * 2, 0, 2.4 + b * 2, 1.8, 0.3, 1.8, (a + b) % 2 ? '#4a74c9' : '#5b8def');
S.box(0, 6.8, 3, 0.2, 4.4, 3.6, '#e8e0ff');
S.box(0.2, 7.1, 3.3, 0.05, 3.8, 3, '#0d0b1e', { line: false, right: '#0d0b1e' });
[[7.6, 5.6], [8.4, 4.2], [9.3, 5.2], [10.2, 3.8], [10.5, 5.9], [8.9, 6.0]].forEach(function (s) { S.box(0.26, s[0], s[1], 0.02, 0.14, 0.14, '#fff', { line: false, right: '#fff' }); });
var NE = { line: false, right: '#ff5d9e', top: '#ff9cc7' };
S.box(0, 12.2, 3.0, 0.15, 3.2, 0.25, '#ff5d9e', NE); S.box(0, 12.2, 6.65, 0.15, 3.2, 0.25, '#ff5d9e', NE);
S.box(0, 12.2, 3.0, 0.15, 0.25, 3.9, '#ff5d9e', NE); S.box(0, 15.15, 3.0, 0.15, 0.25, 3.9, '#ff5d9e', NE);
var CY = { line: false, right: '#5ff3ff' };
S.box(0.05, 13.3, 4.0, 0.12, 0.3, 1.8, '#5ff3ff', CY); S.box(0.05, 13.6, 4.3, 0.12, 0.3, 1.2, '#5ff3ff', CY); S.box(0.05, 13.9, 4.6, 0.12, 0.3, 0.6, '#5ff3ff', CY);
S.box(0, 1, 0, 1.8, 4.6, 6.2, '#8a5a3b');
var FC = ['#e7e5e4', '#e7e5e4', '#e7e5e4', '#9b7bff', '#9b7bff', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#57c26a', '#5cc8ff', '#5cc8ff', '#8a93ad'];
[0.5, 2.4, 4.3].forEach(function (z, sh) {
S.box(1.8, 1.1, z - 0.2, 0.2, 4.4, 0.2, '#6b4228', { line: false });
for (var f = 0; f < 8; f++) { var idx = sh * 8 + f; if (idx >= FC.length) return; S.box(1.8, 1.2 + f * 0.53, z, 0.3, 0.42, 1.1 + ((idx * 7) % 5) * 0.12, FC[idx], { lw: 1.4 }); }
});
function desk(x, y, w, d) { S.box(x + 0.1, y + 0.1, 0, 0.35, d - 0.2, 2, '#9b6a43'); S.box(x + w - 0.45, y + 0.1, 0, 0.35, d - 0.2, 2, '#9b6a43'); S.box(x, y, 2, w, d, 0.35, '#c48a5a'); }
desk(3.2, 3.6, 4.2, 1.6);
S.box(4.6, 3.7, 2.35, 1.9, 0.25, 1.4, '#231a4a'); S.box(4.75, 3.95, 2.5, 1.6, 0.06, 1.1, '#8fe3ff', { line: false });
S.box(3.4, 4.0, 2.35, 0.9, 0.8, 0.5, '#fbf7ef');
desk(12.8, 3, 4.2, 1.6);
S.box(14.3, 3.3, 2.35, 0.6, 0.6, 0.15, '#5a5f7a'); S.box(14.5, 3.5, 2.5, 0.2, 0.2, 1.2, '#8a93ad'); S.box(14.25, 3.25, 3.7, 0.7, 0.7, 0.8, '#c9d3ee');
desk(3.2, 10.2, 4.6, 1.6);
S.box(3.6, 10.3, 2.35, 1.3, 0.25, 2.3, '#231a4a'); S.box(3.75, 10.55, 2.5, 1.0, 0.06, 2.0, '#ffd1e3', { line: false }); S.box(4.05, 10.62, 3.2, 0.4, 0.05, 0.5, '#ff5d7a', { line: false });
S.box(5.3, 10.3, 2.35, 2.2, 0.25, 1.3, '#231a4a'); S.box(5.45, 10.55, 2.5, 1.9, 0.06, 1.0, '#3a1830', { line: false }); S.box(5.6, 10.62, 2.75, 1.1, 0.05, 0.22, '#ff5a5a', { line: false });
desk(12.8, 10.2, 4.2, 1.6);
S.box(13.2, 10.5, 2.35, 1.4, 1, 0.9, '#231a4a');
S.box(13.2, 10.5, 3.35, 0.47, 1, 0.3, '#f4efe6'); S.box(13.67, 10.5, 3.35, 0.47, 1, 0.3, '#231a4a'); S.box(14.14, 10.5, 3.35, 0.46, 1, 0.3, '#f4efe6');
S.box(15.2, 10.5, 2.35, 1.3, 1, 0.3, '#57c26a'); S.box(15.2, 10.5, 2.65, 1.3, 1, 0.3, '#9b7bff'); S.box(15.2, 10.5, 2.95, 1.3, 1, 0.3, '#ffc23d');
S.box(19.6, 13.4, 0, 2, 1.6, 1.2, '#3b4a80'); S.box(19.9, 13.6, 1.2, 1.4, 1.1, 0.3, '#fbf7ef');
S.box(20.3, 0.8, 0, 1.1, 1.1, 1, '#c0603f'); S.box(20.1, 0.6, 1, 1.5, 1.5, 1.2, '#4caf6a'); S.box(20.45, 0.95, 2.2, 0.8, 0.8, 0.8, '#5fc77c');
S.box(0.8, 14.2, 0, 1.1, 1.1, 1, '#c0603f'); S.box(0.6, 14.0, 1, 1.5, 1.5, 1.2, '#4caf6a'); S.box(0.95, 14.35, 2.2, 0.8, 0.8, 0.8, '#5fc77c');
[['a1', 7.9, 4.3, 'wait'], ['a2', 17.6, 3.5, 'work'], ['a3', 8.5, 10.8, 'err'], ['a4', 17.6, 10.8, 'done']].forEach(function (d) {
var v = st[d[0]], s = (v && v.s) || v || d[3];
var r = VOX.critter(S, (v && v.x) || d[1], (v && v.y) || d[2], 0, 0.32, { state: s });
ag.push({ id: d[0], bbox: r.bbox, bang: r.bang, err: r.err });
if (s === 'wait') nWait++;
});
ov.push(lab(S, 0.9, 3.3, 6.2, 'Armoire · 22 productions', 'tag up'));
if (nWait) ov.push(lab(S, 20.6, 14.2, 1.6, String(nWait), 'count'));
ov.push(lab(S, 21.6, 15, 0, 'Bac à valider', 'tag'));
var dec = function (x, y, z, m) { var p = S.p(x, y, z); return 'left:' + p[0].toFixed(1) + 'px;top:' + p[1].toFixed(1) + 'px;transform:matrix(' + m + ',0,0)'; };
var floor = rugs.map(function (r) { return { style: dec(r[0] + 0.5, r[1] + r[3] - 1.3, 0, '0.866,0.5,-0.866,0.5'), txt: r[5] }; });
var sp = VOX.split([S]);
return { faces: sp.base, objs: sp.objs, ov: ov, ag: ag, floor: floor,
decCost: dec(8.5, 0.25, 6.6, '0.866,0.5,0,1'), decCork: dec(1.5, 0.25, 6.6, '0.866,0.5,0,1'), decNeon: dec(0, 15.4, 2.85, '0.866,-0.5,0,1') };
}
return { sheet: sheet, home: home, office: office };
})();
