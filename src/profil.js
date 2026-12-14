// Planètes : mon profil, dans l'encart en haut à droite de la planète Shorts. Couleur de mon usine et statut « absent ».
// Gardé sur ce PC et envoyé à l'équipe avec la présence (NET), pour que chacun voie ma couleur et mon statut.
var PROFIL = (function () {
  var KEY = 'planetes-profil';
  var COLORS = [
    ['#ffc23d', 'Jaune'], ['#ff8a5c', 'Orange'], ['#ff8fc4', 'Rose'], ['#b48cff', 'Violet'],
    ['#5cc8ff', 'Bleu'], ['#46d6c0', 'Turquoise'], ['#7bdc6a', 'Vert'], ['#f4f1ff', 'Blanc']
  ];
  var st = { color: '', afk: false }, subs = [];
  try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); st.color = s.color || ''; st.afk = !!s.afk; } catch (e) { /* premier lancement */ }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* rien */ } }
  function emit() { subs.forEach(function (f) { try { f(st); } catch (e) { console.error(e); } }); }
  function set(patch) {
    Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    save();
    if (window.NET && NET.setProfile) NET.setProfile({ color: st.color, afk: st.afk });
    emit();
  }
  // Section « Mon profil » : avatar, couleur, interrupteur « absent ». taken : couleurs déjà prises par les collègues.
  function html(name, color, taken) {
    taken = taken || [];
    return '<div class="prof">' +
      '<div class="prof-h"><span class="av" style="width:40px;height:40px;font-size:19px;background:' + color + '">' + esc(String(name || '?').charAt(0).toUpperCase()) + '</span>' +
        '<div><b>' + esc(name) + '</b><span>' + (st.afk ? 'Absent' : 'Disponible') + '</span></div></div>' +
      '<div class="prof-l">Couleur de mon usine</div>' +
      '<div class="swatches" role="radiogroup" aria-label="Couleur de mon usine">' + COLORS.map(function (c) {
        var on = c[0].toLowerCase() === String(color).toLowerCase(), used = !on && taken.indexOf(c[0].toLowerCase()) >= 0;
        return '<button class="sw' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-color="' + c[0] + '" title="' + c[1] + (used ? ' (déjà prise)' : '') + '" style="background:' + c[0] + '"' + (used ? ' disabled' : '') + '></button>';
      }).join('') + '</div>' +
      '<label class="afk"><span><b>Absent</b><br>Mon usine reste allumée ; l’équipe voit que je ne suis pas là.</span>' +
        '<input type="checkbox" role="switch" data-afk' + (st.afk ? ' checked' : '') + '><i aria-hidden="true"></i></label>' +
    '</div>';
  }
  function wire(el) {
    Array.prototype.forEach.call(el.querySelectorAll('[data-color]'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); set({ color: b.getAttribute('data-color') }); }); });
    var a = el.querySelector('[data-afk]'); if (a) a.addEventListener('change', function () { set({ afk: a.checked }); });
  }
  return {
    get: function () { return { color: st.color, afk: st.afk }; },
    set: set, html: html, wire: wire, COLORS: COLORS,
    on: function (f) { subs.push(f); }
  };
})();
