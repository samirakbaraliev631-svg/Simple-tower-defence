// Связь через Firebase: анонимный вход и комнаты в Realtime Database
(() => {
const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
let ready;
function init() {
  return ready ||= (async () => {
    const c = window.FIREBASE_CONFIG || {};
    if (!c.apiKey || !c.databaseURL) throw new Error('Заполните firebase-config.js (см. README.md)');
    const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(n => import(`${V}firebase-${n}.js`)));
    const app = A.initializeApp(c), auth = U.getAuth(app);
    await U.setPersistence(auth, U.browserSessionPersistence); // разные вкладки = разные игроки
    const { user } = await U.signInAnonymously(auth);
    return { D, db: D.getDatabase(app), uid: user.uid };
  })().catch(e => { ready = null; throw e; });
}

async function open(code, { host, max, name, skin }) {
  const { D, db, uid } = await init();
  const at = p => D.ref(db, `rooms/${code}${p ? '/' + p : ''}`);
  let seat = 0, meta;
  if (host) {
    const seats = {};
    for (let i = 0; i < max; i++) seats['s' + i] = true;
    meta = { host: uid, max, seats };
    const res = await D.runTransaction(at('meta'), cur => cur ? undefined : meta, { applyLocally: false });
    if (!res.committed) throw new Error('Такой код уже занят, создайте комнату заново');
    await D.set(at('seats/s0'), uid);
  } else {
    meta = (await D.get(at('meta'))).val();
    if (!meta) throw new Error('Комната с таким кодом не найдена');
    for (let i = 1; i < meta.max && !seat; i++) {
      const res = await D.runTransaction(at('seats/s' + i), cur => cur === null ? uid : undefined, { applyLocally: false });
      if (res.committed) seat = i;
    }
    if (!seat) throw new Error('Комната заполнена');
  }

  const me = { n: name, k: skin, seat };
  const room = { uid, seat, max: meta.max, players: {}, state: null, connected: true, closed: false, actions: [] };
  const offs = [];
  const gone = host ? [at()] : [at('players/' + uid), at('seats/s' + seat)];
  const register = async () => {
    for (const r of gone) await D.onDisconnect(r).remove();
    if (!host) await D.set(at('seats/s' + seat), uid);
    await D.set(at('players/' + uid), me);
  };
  await register();

  offs.push(D.onValue(D.ref(db, '.info/connected'), s => {
    const was = room.connected;
    room.connected = s.val() === true;
    if (!was && room.connected && !host) register().catch(() => { room.closed = true; });
  }));
  offs.push(D.onValue(at('players'), s => { room.players = s.val() || {}; }));
  offs.push(D.onValue(at('meta/host'), s => { if (!s.exists()) room.closed = true; }));
  if (host) {
    offs.push(D.onChildAdded(at('actions'), user => {
      offs.push(D.onChildAdded(user.ref, a => {
        try { room.actions.push([user.key, JSON.parse(a.val())]); } catch {}
        D.remove(a.ref);
      }));
    }));
  } else {
    offs.push(D.onValue(at('state'), s => { room.state = s.val(); }));
  }

  const fail = e => console.error('Firebase:', e);
  room.setState = text => D.set(at('state'), text).catch(fail);
  room.send = a => D.set(D.push(at('actions/' + uid)), JSON.stringify(a)).catch(fail);
  room.leave = () => {
    offs.forEach(f => f());
    for (const r of gone) { D.onDisconnect(r).cancel(); D.remove(r).catch(fail); }
  };
  return room;
}
window.FirebaseNet = { open };
})();
