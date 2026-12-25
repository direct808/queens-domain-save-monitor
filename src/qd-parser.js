/* QD Parser — Queen's Domain save files (GVAS). Browser + Node.
 * Ported 1:1 from verified Python logic (savefull.py / roster.py / probe_sav5.py). */
(function (global) {
  'use strict';

  function latin1(u8) {
    let s = '';
    const CH = 0x8000;
    for (let i = 0; i < u8.length; i += CH) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    }
    return s;
  }

  function makeParser(buf) {
    const u8 = new Uint8Array(buf);
    const str = latin1(u8);
    const dv = new DataView(buf);
    const N = u8.length;

    function i32(p) { return (p >= 0 && p + 4 <= N) ? dv.getInt32(p, true) : 0; }

    function fstr(p) {
      if (p < 0 || p + 4 > N) return null;
      const n = dv.getInt32(p, true);
      if (!(n >= 0 && n < 400)) return null;
      if (n === 0) return { s: '', next: p + 4 };
      const end = p + 4 + n;
      if (end > N) return null;
      if (u8[end - 1] !== 0) return null;
      let t = '';
      for (let i = p + 4; i < end - 1; i++) {
        const c = u8[i];
        if (c < 32 || c > 126) return null;
        t += String.fromCharCode(c);
      }
      return { s: t, next: end };
    }

    /* MapProperty: [name][type][size][arrIdx][keyType][valType][zeros][count][entries] */
    function parseMapAfterName(namePat) {
      const i = str.indexOf(namePat);
      if (i < 0) return null;
      let r = fstr(i - 4); if (!r) return null;      // property name
      r = fstr(r.next); if (!r) return null;        // 'MapProperty'
      let p = r.next + 8;                            // size + arrayIdx
      const kt = fstr(p); if (!kt) return null; p = kt.next;
      const vt = fstr(p); if (!vt) return null; p = vt.next;
      while (p < N && u8[p] === 0) p++;
      const cnt = i32(p); p += 4;
      if (!(cnt > 0 && cnt < 100000)) return null;
      const out = {};
      let total = 0;
      for (let k = 0; k < cnt; k++) {
        const e = fstr(p); if (!e) break; p = e.next;
        const v = i32(p); p += 4;
        let key = e.s.split('/').pop().split('.')[0];
        key = key.replace(/_Data$/, '').replace(/_BP$/, '');
        out[key] = (out[key] || 0) + v;
        total += v;
      }
      return { map: out, total: total, count: cnt, keyType: kt.s, valType: vt.s };
    }

    function scanScalars(lo, hi) {
      const pairs = {};
      let p = lo;
      const end = Math.min(N, hi);
      while (p < end - 8) {
        const n = i32(p);
        if (n > 0 && n < 200 && p + 4 + n <= N) {
          let ok = true, t = '';
          for (let i = p + 4; i < p + 3 + n; i++) {
            const c = u8[i];
            if (c < 32 || c > 126) { ok = false; break; }
            t += String.fromCharCode(c);
          }
          if (ok && u8[p + 3 + n] === 0) {
            const v = i32(p + 4 + n);
            if (v > -100000 && v < 1000000) {
              if (!(t in pairs)) pairs[t] = v;
              p = p + 8 + n;
              continue;
            }
          }
        }
        p++;
      }
      return pairs;
    }

    function countSkullItems() {
      const pat = 'SecretRelicKey/SkullKeyRelic_Data.SkullKeyRelic_Data';
      let c = 0, i = str.indexOf(pat);
      while (i >= 0) { c++; i = str.indexOf(pat, i + 1); }
      return c;
    }

    /* SavableActorStates: MapProperty со StructProperty-ключами (сырые 16-байтные FGuid)
     * и IntProperty-значениями. Записи: 16 Б ключа + 4 Б состояние, без строк.
     * Возвращает {guidHex: state} — есть ли GUID в карте = собран ли актёр. */
    function parseActorStates() {
      const i = str.indexOf('SavableActorStates');
      if (i < 0) return null;
      let r = fstr(i - 4); if (!r) return null;        // имя свойства
      r = fstr(r.next); if (!r) return null;           // 'MapProperty'
      let p = r.next + 8;                              // size + arrayIdx
      const kt = fstr(p); if (!kt) return null; p = kt.next;
      const vt = fstr(p); if (!vt) return null; p = vt.next;
      while (p < N && u8[p] === 0) p++;
      const cnt = i32(p); p += 4;
      if (!(cnt > 0 && cnt < 100000)) return null;
      const out = {};
      for (let k = 0; k < cnt; k++) {
        if (p + 20 > N) break;
        let hex = '';
        for (let b = 0; b < 16; b++) {
          const v = u8[p + b];
          hex += (v < 16 ? '0' : '') + v.toString(16);
        }
        out[hex] = i32(p + 16);
        p += 20;
      }
      return out;
    }

    function fstrAt(p) { return fstr(p); }

    return {
      str: str, u8: u8, N: N,
      fstrAt: fstrAt, i32At: i32,
      parseKills: function () { return parseMapAfterName('KilledEnemyCounts'); },
      parseStats: function () { return parseMapAfterName('ChallengeStats'); },
      parseActorStates: parseActorStates,
      scanScalars: scanScalars,
      countSkullItems: countSkullItems,
    };
  }

  function classify(buf) {
    const head = latin1(new Uint8Array(buf, 0, Math.min(buf.byteLength, 8192)));
    if (head.indexOf('GVAS') !== 0) return null;
    if (head.indexOf('FS_ChallengeSaveGame') >= 0) return 'challenges';
    if (head.indexOf('FS_SaveSlot') >= 0) return 'world';
    return 'unknown';
  }

  function parseWorld(buf) {
    const P = makeParser(buf);
    const kills = P.parseKills();
    const scalars = P.scanScalars(0x4000, 0x30000);
    const areasDone = Object.keys(scalars).filter(function (k) {
      return k.indexOf('cha_Area_') === 0 && scalars[k] >= 1;
    });
    const actorStates = P.parseActorStates() || {};
    return {
      kind: 'world',
      kills: kills ? kills.map : {},
      killsTotal: kills ? kills.total : 0,
      killsTypes: kills ? Object.keys(kills.map).length : 0,
      scalars: scalars,
      skullItems: P.countSkullItems(),
      areasDone: areasDone,
      actorStates: actorStates,
      actorStatesCount: Object.keys(actorStates).length,
    };
  }

  /* CompletedChallenges: SetProperty(NameProperty) — [FString] set after the prop name.
   * Byte-scan for cha_* fstrings after 'CompletedChallenges'; dedupe. */
  function parseCompleted(buf) {
    const P = makeParser(buf);
    const i = P.str.indexOf('CompletedChallenges');
    if (i < 0) return { items: [], count: 0 };
    const items = [];
    const seen = {};
    let p = i + 20;
    const re = /^cha_[A-Za-z0-9_]+$/;
    while (p < P.N - 4) {
      const r = P.fstrAt(p);
      if (r && r.s && re.test(r.s) && !seen[r.s]) {
        seen[r.s] = 1;
        items.push(r.s);
        p = r.next;
        continue;
      }
      p++;
    }
    return { items: items, count: items.length };
  }

  function parseChallenges(buf) {
    const P = makeParser(buf);
    const st = P.parseStats();
    const cp = parseCompleted(buf);
    return {
      kind: 'challenges',
      stats: st ? st.map : {},
      statsCount: st ? st.count : 0,
      completed: cp.items,
      completedCount: cp.count,
    };
  }

  const api = { classify: classify, parseWorld: parseWorld, parseChallenges: parseChallenges };
  global.QDParser = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);