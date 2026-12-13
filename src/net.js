// Planètes : connexion au QG partagé et présence en direct (Supabase Auth + Realtime Presence).
// Chacun se connecte avec son e-mail et son mot de passe. Seuls les e-mails listés dans la table
// `members` ont accès au salon `qg-shorts`, où chaque appli ouverte signale sa présence.
// La présence porte le nom, la couleur choisie et l'état « absent » (src/profil.js), rien d'autre :
// ni comptes Claude, ni tokens, ni vidéos.
var NET = (function () {
  var TOPIC = 'qg-shorts';
  var cfg = window.PLANETES_CONFIG || {};
  var configured = !!(cfg.supabaseUrl && cfg.supabaseKey);
  var client = null, session = null, members = [], me = null, channel = null;
  var failTimer = null;
  var present = {}, state = configured ? 'starting' : 'demo', error = '', pendingEmail = '', listeners = [];
  var profile = (window.PROFIL && PROFIL.get()) || { color: '', afk: false }, since = new Date().toISOString();

  function snapshot() {
    return {
      state: state, configured: configured, error: error, email: session && session.user ? session.user.email : pendingEmail,
      me: me, members: members.slice(), present: Object.keys(present).map(Number),
      profiles: Object.keys(present).reduce(function (r, k) { r[k] = { color: present[k].color || '', afk: !!present[k].afk }; return r; }, {})
    };
  }
  function emit() { var s = snapshot(); listeners.forEach(function (f) { try { f(s); } catch (e) { console.error(e); } }); }
  function fail(msg, e) { state = 'error'; error = msg; if (e) console.error(e); emit(); }

  async function start() {
    if (!configured) { emit(); return; }
    if (!window.supabase || !window.supabase.createClient) return fail('Client Supabase introuvable.');
    client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage: window.localStorage }
    });
    client.auth.onAuthStateChange(function (ev, s) {
      session = s;
      if (ev === 'TOKEN_REFRESHED' && s && client.realtime) client.realtime.setAuth(s.access_token);
    });
    try {
      var r = await client.auth.getSession();
      session = r.data.session;
    } catch (e) { return fail('Impossible de joindre Supabase.', e); }
    if (session) await enter(); else { state = 'login'; emit(); }
  }

  // 1) Connexion avec e-mail + mot de passe (aucun e-mail n'est envoyé).
  function okMail(email) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email); }
  async function signIn(email, password) {
    email = String(email || '').trim(); pendingEmail = email;
    if (!okMail(email)) { error = 'Cet e-mail ne semble pas valide.'; emit(); return; }
    state = 'signing'; error = ''; emit();
    var r = await client.auth.signInWithPassword({ email: email, password: String(password || '') });
    if (r.error || !r.data.session) { state = 'login'; error = 'E-mail ou mot de passe incorrect.'; emit(); return; }
    session = r.data.session;
    await enter();
  }
  // 2) Première fois : chacun crée son compte (à faire avant de fermer les inscriptions dans Supabase).
  async function signUp(email, password, again) {
    email = String(email || '').trim(); pendingEmail = email;
    if (!okMail(email)) { error = 'Cet e-mail ne semble pas valide.'; emit(); return; }
    if (String(password || '').length < 8) { error = 'Mot de passe : 8 caractères minimum.'; emit(); return; }
    if (password !== again) { error = 'Les deux mots de passe ne sont pas identiques.'; emit(); return; }
    state = 'signing'; error = ''; emit();
    var r = await client.auth.signUp({ email: email, password: password });
    if (r.error) {
      state = 'signup';
      error = /not allowed|disabled/i.test(r.error.message) ? 'Les inscriptions sont fermées. Demande à l’équipe de les rouvrir dans Supabase.' : (r.error.message || 'Création du compte impossible.');
      emit(); return;
    }
    if (!r.data.session) { state = 'signup'; error = 'Compte en attente de confirmation par e-mail : désactive « Confirm email » dans Supabase (voir SUPABASE.md).'; emit(); return; }
    session = r.data.session;
    await enter();
  }
  function mode(m) { state = m === 'signup' ? 'signup' : 'login'; error = ''; emit(); }

  // 3) Membre de l'équipe ? Alors on rejoint le salon du QG et on signale sa présence.
  async function enter() {
    state = 'joining'; error = ''; emit();
    var r = await client.from('members').select('email,name,seat').order('seat');
    if (r.error) return fail('Lecture de l’équipe impossible : ' + r.error.message, r.error);
    members = (r.data || []).map(function (m) { return { email: m.email, name: m.name, seat: m.seat }; });
    var mail = String(session.user.email || '').toLowerCase();
    me = members.filter(function (m) { return String(m.email).toLowerCase() === mail; })[0] || null;
    if (!me) { state = 'refused'; emit(); return; }
    await client.realtime.setAuth(session.access_token);
    channel = client.channel(TOPIC, { config: { private: true, presence: { key: session.user.id } } });
    channel.on('presence', { event: 'sync' }, function () {
      present = {};
      var st = channel.presenceState();
      Object.keys(st).forEach(function (k) { (st[k] || []).forEach(function (p) { if (typeof p.seat === 'number') present[p.seat] = p; }); });
      emit();
    });
    channel.subscribe(async function (status, err) {
      if (status === 'SUBSCRIBED') {
        clearTimeout(failTimer); failTimer = null;
        await channel.track(payload());
        state = 'live'; error = ''; emit();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        // Un refus juste après la connexion est souvent passager : le client réessaie tout seul.
        // On n'affiche l'erreur que si le salon est toujours fermé 10 secondes plus tard.
        console.warn('[QG] salon ' + status + (err ? ' : ' + (err.message || err) : ''));
        if (state === 'live') { state = 'joining'; emit(); }
        if (!failTimer) failTimer = setTimeout(function () {
          failTimer = null;
          if (state !== 'live' && channel) fail('Salon du QG inaccessible. Vérifie les règles Realtime (SUPABASE.md, étape 2).', err);
        }, 10000);
      } else if (status === 'CLOSED' && state === 'live') {
        state = 'joining'; emit();
      }
    });
  }

  // Ma couleur et mon statut « absent » partent avec ma présence : les collègues les reçoivent tout de suite.
  function payload() { return { seat: me.seat, name: me.name, since: since, color: profile.color || '', afk: !!profile.afk }; }
  function setProfile(p) {
    profile = { color: p.color || '', afk: !!p.afk };
    if (channel && me && state === 'live') Promise.resolve(channel.track(payload())).catch(function (e) { console.warn('[QG] profil : ' + (e.message || e)); });
    emit();
  }

  async function signOut() {
    clearTimeout(failTimer); failTimer = null;
    try { if (channel) { await channel.untrack(); await client.removeChannel(channel); } } catch (e) { console.error(e); }
    channel = null; present = {}; me = null; members = [];
    try { await client.auth.signOut(); } catch (e) { console.error(e); }
    session = null; pendingEmail = ''; state = 'login'; error = ''; emit();
  }

  return {
    start: start, signIn: signIn, signUp: signUp, mode: mode, signOut: signOut, setProfile: setProfile,
    snapshot: snapshot,
    on: function (f) { listeners.push(f); f(snapshot()); }
  };
})();
