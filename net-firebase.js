// 게임이 쓰는 방 기능(join, presence, peers, onPeers, leave)을 Firebase로 제공한다.
// 저장 위치: rooms/hs-1234/<익명 사용자 id>/<항목> = JSON 문자열. 연결이 끊기면 서버가 지운다.
window.hsFirebase = async config => {
  const load = f => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'vendor/firebase-' + f + '-compat.js'; s.onload = ok; s.onerror = no;
    document.head.append(s);
  });
  for (const f of ['app', 'auth', 'database']) await load(f);
  firebase.initializeApp(config);
  const auth = firebase.auth(), db = firebase.database();
  if (config.emulator) { auth.useEmulator('http://127.0.0.1:9099'); db.useEmulator('127.0.0.1', 9000); }
  await auth.setPersistence(firebase.auth.Auth.Persistence.NONE); // 탭마다 다른 사람으로 취급
  const uid = (await auth.signInAnonymously()).user.uid;

  async function join(name) {
    const room = db.ref('rooms/' + name), me = room.child(uid), info = db.ref('.info/connected');
    const mine = {}, others = new Map(), fns = new Set();
    let snap = [], dirty = {}, timer = 0, gone = false, queued = false;
    const peer = (id, presence) => ({ peer: id, by: null, isMe: id === uid, sameTab: id === uid, kind: 'viewer', guest: false, presence });
    const changed = () => {
      snap = [peer(uid, { ...mine }), ...[...others].map(([id, o]) => peer(id, o.val))];
      if (queued) return;
      queued = true;
      setTimeout(() => { queued = false; if (!gone) for (const f of fns) f.ok({ peers: snap, joined: [], left: [], updated: [] }); }, 16);
    };
    const flush = () => {
      timer = 0;
      if (gone) return;
      const d = dirty; dirty = {};
      if (Object.keys(d).length) me.update(d).catch(fail);
    };
    const later = () => { timer ||= setTimeout(flush, 60); };
    const stop = () => { gone = true; clearTimeout(timer); room.off('value', onRoom); info.off('value', onInfo); };
    const fail = e => { if (gone) return; stop(); for (const f of fns) f.bad?.({ code: 'upstream_error', message: String(e) }); };
    // 다시 연결되면 끊길 때 지울 예약과 내 상태를 새로 보낸다
    const onInfo = s => {
      if (!s.val() || gone) return;
      me.onDisconnect().remove().catch(fail);
      for (const k in mine) dirty[k] = JSON.stringify(mine[k]);
      later();
    };
    let first, refuse;
    const ready = new Promise((ok, no) => { first = ok; refuse = no; });
    const onRoom = s => {
      const all = s.val() || {};
      for (const id of others.keys()) if (!all[id]) others.delete(id);
      for (const id in all) {
        if (id === uid) continue;
        const old = others.get(id), raw = all[id], val = {};
        // 바뀌지 않은 항목은 같은 객체를 유지해 게임이 변화를 알아볼 수 있게 한다
        for (const k in raw) {
          if (old && old.raw[k] === raw[k]) val[k] = old.val[k];
          else try { val[k] = JSON.parse(raw[k]); } catch {}
        }
        others.set(id, { raw, val });
      }
      changed(); first();
    };
    room.on('value', onRoom, e => { refuse(e); fail(e); });
    const slow = setTimeout(() => refuse(new Error('timeout')), 10000);
    try { await ready; } catch (e) { stop(); throw e; } finally { clearTimeout(slow); }
    info.on('value', onInfo);
    return {
      name, complete: true, peers: () => snap,
      async presence(patch) {
        if (gone) return;
        for (const k in patch) {
          if (patch[k] === null) { delete mine[k]; dirty[k] = null; }
          else { mine[k] = patch[k]; dirty[k] = JSON.stringify(patch[k]); }
        }
        changed(); later();
      },
      onPeers(ok, bad) { const f = { ok, bad }; fns.add(f); changed(); return () => fns.delete(f); },
      async leave() {
        if (gone) return;
        stop();
        await me.remove(); await me.onDisconnect().cancel();
      }
    };
  }
  // 공개 사이트라 열린 방 목록은 만들지 않는다. 번호를 아는 사람만 들어온다.
  return { join, peers: () => [], presence: async () => {}, onPeers: () => () => {} };
};
