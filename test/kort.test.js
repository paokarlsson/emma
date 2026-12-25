// Kontrollerar innehållet i data/kort.json: varje kort har källa och exakt ett rätt svar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alternativ } from '../js/schema.js';

const { kort, kallor } = JSON.parse(readFileSync(new URL('../data/kort.json', import.meta.url), 'utf8'));
const TYPER = ['ord', 'def', 'sf'];

test('varje kort har de fält som behövs', () => {
  for (const k of kort) {
    assert.ok(TYPER.includes(k.typ), k.id);
    for (const f of ['sak', 'text', 'mer', 'kat', 'plats']) assert.ok(k[f]?.trim(), `${k.id} saknar ${f}`);
    assert.ok([1, 2, 3].includes(k.niva), k.id);
    if (k.typ === 'sf') assert.equal(typeof k.sant, 'boolean', k.id);
    else assert.ok(k.term && k.grupp, k.id);
  }
});

test('id och text är unika', () => {
  assert.equal(new Set(kort.map((k) => k.id)).size, kort.length);
  assert.equal(new Set(kort.map((k) => k.text)).size, kort.length);
});

test('varje kort har en källa med länk, och alla källor används', () => {
  for (const k of kort) assert.ok(kallor[k.kalla], `${k.id} har okänd källa ${k.kalla}`);
  const anvanda = new Set(kort.map((k) => k.kalla));
  for (const [id, s] of Object.entries(kallor)) {
    assert.ok(anvanda.has(id), `${id} används inte`);
    assert.match(s.url, /^https:\/\//, id);
    assert.ok(s.namn && s.utgivare && s.hamtad, id);
    assert.ok(['Hela källan', 'Del av källan', 'Utdrag'].includes(s.last), id);
  }
});

test('varje kort har exakt ett rätt svar och olika alternativ', () => {
  for (const k of kort) {
    for (let i = 0; i < 20; i++) {
      const val = alternativ(k, kort);
      assert.equal(val.length, k.typ === 'sf' ? 2 : 4, k.id);
      assert.equal(val.filter((v) => v.ratt).length, 1, k.id);
      assert.equal(new Set(val.map((v) => v.text)).size, val.length, k.id);
    }
  }
});

test('begrepp som ligger för nära är aldrig felsvar', () => {
  for (const k of kort.filter((x) => x.ej)) {
    for (const e of k.ej) {
      const nara = kort.find((x) => x.term === e && x.grupp === k.grupp);
      assert.ok(nara, `${k.id}: ${e} finns inte i gruppen`);
      const text = k.typ === 'ord' ? nara.text : nara.term;
      for (let i = 0; i < 30; i++) assert.ok(!alternativ(k, kort).some((v) => v.text === text), k.id);
    }
  }
});

test('sant och falskt är ungefär lika vanliga', () => {
  const sf = kort.filter((k) => k.typ === 'sf');
  const andel = sf.filter((k) => k.sant).length / sf.length;
  assert.ok(andel > 0.4 && andel < 0.6, `andel sanna ${andel}`);
});
