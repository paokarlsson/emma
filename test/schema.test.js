import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAGAR, IGEN, KAN, MAX_LAR, SENARE, betyg, narText, nastaKort, nyttPass, statistik } from '../js/schema.js';

const NU = Date.UTC(2026, 0, 10, 12);
const DYGN = 864e5;
const hogen = (n, mer = () => ({})) => Array.from({ length: n }, (_, i) => ({ id: `k${i}`, sak: `s${i}`, niva: 1, ...mer(i) }));

function spela(hog, lador, pass, svar, antal, nu = NU) {
  const visade = [];
  for (let i = 0; i < antal; i++) {
    const k = nastaKort(hog, lador, pass, nu);
    if (!k) break;
    visade.push(k.id);
    pass.senast.push({ id: k.id, sak: k.sak });
    lador[k.id] = betyg(lador[k.id], k.id, svar(k, i), pass, nu);
  }
  return visade;
}

test('rätt svar flyttar upp kortet en låda i taget', () => {
  let r;
  for (let box = 1; box < DAGAR.length + 2; box++) {
    r = betyg(r, 'a', true, nyttPass(), NU);
    assert.equal(r.box, Math.min(box, DAGAR.length - 1));
  }
  assert.ok(r.due > NU + 34 * DYGN);
});

test('fel svar flyttar kortet till låda 0', () => {
  const r = betyg({ box: 5, due: 0 }, 'a', false, nyttPass(), NU);
  assert.deepEqual(r, { box: 0, due: NU });
});

test('ett missat kort kommer igen efter tre andra', () => {
  const v = spela(hogen(20), {}, nyttPass(), (k, i) => i !== 0, 6);
  assert.equal(v.indexOf(v[0], 1), IGEN + 1);
});

test('ett nytt kort man kan kommer en gång till efter fyra andra', () => {
  const v = spela(hogen(20), {}, nyttPass(), () => true, 7);
  assert.equal(v.indexOf(v[0], 1), SENARE + 1);
});

test('samma kort kommer inte två gånger i rad så länge det finns något annat att lära', () => {
  for (const n of [2, 3, 8, 30]) {
    const hog = hogen(n);
    const lador = {};
    const pass = nyttPass();
    for (let i = 0; i < 60; i++) {
      const k = nastaKort(hog, lador, pass, NU);
      if (!k) break;
      const annat = hog.some((x) => x.id !== k.id && !(lador[x.id]?.box >= KAN));
      if (annat) assert.notEqual(k.id, pass.senast.at(-1)?.id, `${n} kort`);
      pass.senast.push({ id: k.id, sak: k.sak });
      lador[k.id] = betyg(lador[k.id], k.id, i % 3 !== 0, pass, NU);
    }
  }
});

test('de enklaste nya korten kommer först', () => {
  const hog = hogen(30, (i) => ({ niva: 1 + (i % 3) }));
  const v = [...new Set(spela(hog, {}, nyttPass(), () => true, 200))];
  const nivaer = v.map((id) => hog.find((k) => k.id === id).niva);
  assert.deepEqual(nivaer, [...nivaer].sort());
});

test('två kort om samma sak kommer inte tätt efter varandra som nya', () => {
  const hog = hogen(40, (i) => ({ sak: `s${i % 20}` }));
  const pass = nyttPass();
  const lador = {};
  for (let i = 0; i < 40; i++) {
    const k = nastaKort(hog, lador, pass, NU);
    if (!lador[k.id]) assert.ok(!pass.senast.slice(-6).some((x) => x.sak === k.sak), `${k.id} i drag ${i}`);
    pass.senast.push({ id: k.id, sak: k.sak });
    lador[k.id] = betyg(lador[k.id], k.id, true, pass, NU);
  }
});

test('högst fem kort lärs in samtidigt', () => {
  const hog = hogen(50);
  const lador = {};
  spela(hog, lador, nyttPass(), () => false, 80);
  assert.ok(Object.values(lador).filter((r) => r.box < KAN).length <= MAX_LAR);
});

test('ett pass tar slut när allt är kunnat, och Öva ändå ger kort', () => {
  const hog = hogen(6);
  const lador = {};
  const pass = nyttPass();
  spela(hog, lador, pass, () => true, 100);
  assert.equal(nastaKort(hog, lador, pass, NU), null);
  assert.equal(statistik(hog, lador, NU).kan, 6);
  const fore = structuredClone(lador);
  const extra = nyttPass(true);
  assert.equal(spela(hog, lador, extra, () => true, 10).length, 10);
  assert.deepEqual(lador, fore, 'rätt svar i Öva ändå flyttar inte upp kort');
});

test('Öva ändå fungerar med ett enda kort', () => {
  const hog = hogen(1);
  const lador = { k0: { box: 3, due: NU + DYGN } };
  const pass = nyttPass(true);
  pass.senast.push({ id: 'k0', sak: 's0' });
  assert.equal(nastaKort(hog, lador, pass, NU).id, 'k0');
});

test('kort på tur kommer före nya kort', () => {
  const lador = { k3: { box: 3, due: NU - 5 }, k4: { box: 2, due: NU - DYGN } };
  assert.equal(nastaKort(hogen(10), lador, nyttPass(), NU).id, 'k4');
});

test('tiden till nästa kort i ord', () => {
  assert.equal(narText(NU, NU), 'inom en timme');
  assert.equal(narText(NU + 3 * 36e5, NU), 'om 3 timmar');
  assert.equal(narText(NU + DYGN, NU), 'i morgon');
  assert.equal(narText(NU + 7 * DYGN, NU), 'om 7 dagar');
});
