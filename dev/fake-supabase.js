// Faux Supabase pour tester la connexion et la présence sans projet en ligne (dev/qg-fake.html).
// - Comptes : « Créer mon compte » une première fois (gardés dans le localStorage de ce navigateur).
// - Équipe : pierre@demo.test (place 0), membre2@demo.test (1), membre3@demo.test (2) ; tout autre e-mail est refusé.
// - Chaque onglet est une personne (session dans sessionStorage) ; la présence passe entre onglets par BroadcastChannel.
window.supabase = (function () {
  var TEAM = [
    { email: 'pierre@demo.test', name: 'Pierre', seat: 0 },
    { email: 'membre2@demo.test', name: 'Membre 2', seat: 1 },
    { email: 'membre3@demo.test', name: 'Membre 3', seat: 2 }
  ];
  var KEY = 'fake-qg-session';
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function later(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 250); }); }

  function createClient() {
    var session = load(), authCbs = [];
    var auth = {
      getSession: function () { return later({ data: { session: session }, error: null }); },
      onAuthStateChange: function (cb) { authCbs.push(cb); return { data: { subscription: { unsubscribe: function () { } } } }; },
      signUp: function (o) {
        var users = JSON.parse(localStorage.getItem('fake-users') || '{}'), mail = o.email.toLowerCase();
        if (users[mail]) return later({ data: { session: null }, error: { message: 'User already registered' } });
        users[mail] = o.password; localStorage.setItem('fake-users', JSON.stringify(users));
        return auth.signInWithPassword(o);
      },
      signInWithPassword: function (o) {
        var users = JSON.parse(localStorage.getItem('fake-users') || '{}'), mail = o.email.toLowerCase();
        if (users[mail] !== o.password) return later({ data: { session: null }, error: { message: 'Invalid login credentials' } });
        session = { access_token: 'fake', user: { id: 'u-' + mail, email: o.email } };
        sessionStorage.setItem(KEY, JSON.stringify(session));
        authCbs.forEach(function (cb) { cb('SIGNED_IN', session); });
        return later({ data: { session: session }, error: null });
      },
      signOut: function () { session = null; sessionStorage.removeItem(KEY); authCbs.forEach(function (cb) { cb('SIGNED_OUT', null); }); return later({ error: null }); }
    };
    function from() {
      return { select: function () { return { order: function () {
        var mail = session ? session.user.email.toLowerCase() : '';
        var member = TEAM.some(function (m) { return m.email === mail; });
        return later({ data: member ? TEAM.slice() : [], error: null });
      } }; } };
    }
    function channel(topic, opts) {
      var me = opts.config.presence.key, bc = new BroadcastChannel('fake-' + topic), peers = {}, mine = null, cbs = [], timer = null;
      function sync() { cbs.forEach(function (cb) { cb(); }); }
      function post(t) { bc.postMessage({ t: t, key: me, payload: mine, at: Date.now() }); }
      bc.onmessage = function (e) {
        var m = e.data;
        if (m.t === 'leave') { delete peers[m.key]; return sync(); }
        peers[m.key] = { payload: m.payload, at: Date.now() };
        if (m.t === 'join' && mine) post('here');
        sync();
      };
      function onLeave() { if (mine) post('leave'); }
      window.addEventListener('beforeunload', onLeave);
      return {
        on: function (type, filter, cb) { if (type === 'presence') cbs.push(cb); return this; },
        subscribe: function (cb) { setTimeout(function () { cb('SUBSCRIBED'); }, 300); return this; },
        track: function (p) {
          mine = p; post('join'); sync();
          timer = setInterval(function () {
            post('here');
            var now = Date.now(), changed = false;
            Object.keys(peers).forEach(function (k) { if (now - peers[k].at > 6000) { delete peers[k]; changed = true; } });
            if (changed) sync();
          }, 2000);
          return later('ok');
        },
        untrack: function () { onLeave(); mine = null; clearInterval(timer); sync(); return later('ok'); },
        presenceState: function () {
          var s = {};
          if (mine) s[me] = [mine];
          Object.keys(peers).forEach(function (k) { if (peers[k].payload) s[k] = [peers[k].payload]; });
          return s;
        },
        _close: function () { clearInterval(timer); window.removeEventListener('beforeunload', onLeave); bc.close(); }
      };
    }
    return {
      auth: auth, from: from, channel: channel,
      realtime: { setAuth: function () { return later(); } },
      removeChannel: function (ch) { ch._close(); return later('ok'); }
    };
  }
  return { createClient: createClient };
})();
