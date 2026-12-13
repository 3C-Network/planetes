// Planètes : l'accueil. Un soleil et ses planètes, chacune dessinée à part pour pouvoir flotter et tourner.
var SCENES = (function () {
function planet(S, n, h, deep, side, top, rim) {
  S.box(0, 0, 0, n, n, h - 2, deep);
  S.box(0, 0, h - 2, n, n, 1, side);
  S.box(0, 0, h - 1, n, n, 1, top);
  if (rim) { S.box(n - 1.2, 0.6, h, 1, 1, 0.4, rim); S.box(0.5, n - 1.4, h, 1.2, 1, 0.4, rim); S.box(n - 2, n - 1.1, h, 0.9, 0.9, 0.3, rim); }
}
function faces(S) { return VOX.render([S]); }

// Chaque planète : ses faces, son centre à l'écran (pour l'orbite) et son état (ouverte ou encore en retrait).
function home() {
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

  var Hs = new VOX.Scene(16, 720, 440);
  Hs.box(0, 0, 0, 4, 4, 4, '#ffc23d');
  Hs.box(1, 1, 4, 2, 2, 0.6, '#ffe08a');

  // Shorts : trois petites usines sur une planète turquoise.
  var S = new VOX.Scene(22, 1050, 400);
  S.box(2, 6, -2.2, 1.6, 1.6, 1.6, '#155a55'); S.box(6, 3, -1.4, 1.1, 1.1, 1.1, '#155a55');
  planet(S, 9, 5, '#155a55', '#2b8f86', '#46d6c0', '#8af0de');
  [[0.7, 0.8, '#ffc23d'], [3.6, 0.8, '#5cc8ff'], [6.5, 0.8, '#ff8fc4']].forEach(function (f) {
    S.box(f[0], f[1], 5, 2.3, 3.4, 2.2, '#dcd5f2', { right: '#c3badf' });
    S.box(f[0] - 0.05, f[1] - 0.05, 6.1, 2.4, 3.5, 0.2, f[2], { lw: 1.4 });
    S.box(f[0], f[1], 7.2, 2.3, 3.4, 0.25, '#6b62a8', { right: '#ffd36b' });
    S.box(f[0] + 1.5, f[1] + 0.5, 7.45, 0.45, 0.45, 1.0, '#a0673f');
    S.box(f[0] + 0.35, f[1] + 3.4, 5.4, 0.55, 0.06, 0.55, '#ffd36b', { line: false }); S.box(f[0] + 1.3, f[1] + 3.4, 5.4, 0.55, 0.06, 0.55, '#ffd36b', { line: false });
    S.box(f[0] + 2.3, f[1] + 1.0, 5.4, 0.06, 0.55, 0.55, '#ffd36b', { line: false, right: '#ffd36b' }); S.box(f[0] + 2.3, f[1] + 2.2, 5.4, 0.06, 0.55, 0.55, '#ffd36b', { line: false, right: '#ffd36b' });
  });
  S.box(0.6, 5.4, 5, 7.8, 1.0, 0.02, '#e9dcb8', { line: false });
  S.box(1.2, 7.2, 5, 1.2, 1.2, 0.8, '#3f9a6a'); S.box(1.4, 7.4, 5.8, 0.8, 0.8, 0.6, '#58c497');
  S.box(6.4, 7.0, 5, 1.6, 1.4, 0.9, '#6b7194'); S.box(6.6, 7.2, 5.9, 1.2, 1.0, 0.2, '#8a93ad');

  var c = function (sc, n, h) { return sc.p(n / 2, n / 2, h / 2); };
  return {
    sun: { faces: faces(Hs), c: Hs.p(2, 2, 2) },
    planets: [
      { id: 'mauve', faces: faces(M), c: c(M, 7, 4), dim: true, T: 41, A: 10, ph: 1.2 },
      { id: 'ocre', faces: faces(L), c: c(L, 8, 4), dim: true, T: 47, A: 8, ph: 2.6 },
      { id: 'shorts', faces: faces(S), c: c(S, 9, 5), T: 36, A: 9, ph: 0, label: S.p(9, 9, 0) }
    ]
  };
}
return { home: home };
})();
