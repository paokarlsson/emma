// Schemat som bestämmer vilket kort som kommer härnäst, och svarsalternativen.
// Samma idé som pluggkorten i Kluriga kartan. Inget här rör DOM, så allt går att
// testa i Node.
//
// Varje kort ligger i en låda, box 0–6. Box 0 och 1 är kort man håller på att
// lära sig, de kommer igen i samma pass. Från box 2 räknas kortet som kunnat
// och kommer tillbaka efter allt fler dagar.
//
//   Fel svar                box 0, kortet kommer igen efter 3 andra kort
//   Rätt i box 0            box 1, en gång till efter 4 andra kort
//   Rätt i box 1 eller mer  en låda upp, tillbaka om DAGAR[box] dagar

export const DAGAR = [0, 0, 1, 3, 7, 16, 35];
export const IGEN = 3;
export const SENARE = 4;
export const MAX_LAR = 5; // så många kort åt gången lär man sig innan nya släpps in
export const KAN = 2; // från den här lådan räknas kortet som kunnat
const DYGN = 864e5;
// Ett kort som ska komma om en dag går att ta redan på morgonen, även om man
// pluggade på kvällen.
const TIDIGT = 8 * 36e5;

// Ett pass. extra betyder Öva ändå: kort som inte är på tur.
export const nyttPass = (extra = false) => ({ tur: 0, vanta: {}, senast: [], ratt: 0, fel: [], extra });

export function blanda(lista, rng = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Kortets nya läge efter ett svar. Ändrar också passets väntelista.
export function betyg(lage, id, ratt, pass, nu = Date.now()) {
  const r = { box: 0, due: 0, ...lage };
  pass.tur++;
  if (ratt) pass.ratt++;
  else pass.fel.push(id);
  if (!ratt) {
    pass.vanta[id] = pass.tur + IGEN;
    return { box: 0, due: nu };
  }
  // Ett rätt svar flyttar inte upp ett kort som inte var på tur.
  if (pass.extra && r.box >= KAN && r.due > nu) return r;
  const box = Math.min(DAGAR.length - 1, r.box + 1);
  if (box === 1) pass.vanta[id] = pass.tur + SENARE;
  else delete pass.vanta[id];
  return { box, due: DAGAR[box] ? nu + DAGAR[box] * DYGN - TIDIGT : nu };
}

// Nästa kort, eller null när inget är på tur. lador är de sparade lägena.
//   1. Kort man håller på att lära sig, som har väntat färdigt
//   2. Kort som ska repeteras, det som har väntat längst först
//   3. Ett nytt kort, om man inte redan lär sig MAX_LAR kort
//   4. Ett kort som håller på att läras in, fast det inte har väntat färdigt
//   5. Ett nytt kort ändå
//   6. Det sista kortet man håller på att lära sig, även direkt igen
//   7. Öva ändå: de svagaste korten
export function nastaKort(hog, lador, pass, nu = Date.now(), rng = Math.random) {
  const sist = pass.senast.at(-1)?.id;
  // Två kort om samma sak ger bort svaret på varandra, så de hålls isär.
  const nara = new Set(pass.senast.slice(-6).map((x) => x.sak));
  const vantar = (k) => pass.vanta[k.id] ?? -1;
  const lar = hog.filter((k) => lador[k.id] && lador[k.id].box < KAN);
  const larNu = lar.filter((k) => k.id !== sist).sort((a, b) => vantar(a) - vantar(b));
  const klar = larNu.find((k) => vantar(k) <= pass.tur);
  if (klar) return klar;
  const paTur = hog.filter((k) => lador[k.id]?.box >= KAN && lador[k.id].due <= nu && k.id !== sist);
  if (paTur.length) return paTur.sort((a, b) => lador[a.id].due - lador[b.id].due)[0];
  const nya = hog.filter((k) => !lador[k.id]);
  const glesa = nya.filter((k) => !nara.has(k.sak));
  if (lar.length < MAX_LAR && glesa.length) return enklast(glesa, rng);
  if (larNu.length) return larNu[0];
  if (nya.length) return enklast(glesa.length ? glesa : nya, rng);
  // Bara ett kort kvar att lära sig: då får det komma direkt igen.
  if (lar.length) return lar[0];
  if (!pass.extra) return null;
  const nyss = pass.senast.slice(-3).map((x) => x.id);
  const kvar = hog.filter((k) => !nyss.includes(k.id));
  return (kvar.length ? kvar : hog).slice().sort((a, b) => lador[a.id].box - lador[b.id].box || lador[a.id].due - lador[b.id].due)[0] ?? null;
}

// Nya kort: de enkla och viktiga först, slumpat inom samma nivå.
function enklast(lista, rng) {
  const lagst = Math.min(...lista.map((k) => k.niva));
  const l = lista.filter((k) => k.niva === lagst);
  return l[Math.floor(rng() * l.length)];
}

export function statistik(hog, lador, nu = Date.now()) {
  const s = { alla: hog.length, kan: 0, paTur: 0, nya: 0 };
  for (const k of hog) {
    const r = lador[k.id];
    if (!r) {
      s.nya++;
      continue;
    }
    if (r.box >= KAN) s.kan++;
    if (r.box < KAN || r.due <= nu) s.paTur++;
  }
  return s;
}

// Svarsalternativen. Felsvaren tas ur samma grupp, så att de är troliga. ej är
// begrepp som ligger så nära att de också kunde räknas som rätt.
export function alternativ(kort, alla, rng = Math.random) {
  if (kort.typ === 'sf') {
    return [
      { text: 'Sant', ratt: kort.sant },
      { text: 'Falskt', ratt: !kort.sant },
    ];
  }
  const svar = (k) => (kort.typ === 'ord' ? k.text : k.term);
  const fel = alla.filter((k) => k.grupp === kort.grupp && k.id !== kort.id && !kort.ej?.includes(k.term));
  const val = [{ text: svar(kort), ratt: true }, ...blanda(fel, rng).slice(0, 3).map((k) => ({ text: svar(k), ratt: false }))];
  // Kategori 1–4 står i ordning, annars blandas alternativen.
  return kort.grupp === 'defhud' ? val.sort((a, b) => a.text.localeCompare(b.text, 'sv')) : blanda(val, rng);
}

// "i morgon", "om 3 dagar" …
export function narText(due, nu = Date.now()) {
  const h = (due - nu) / 36e5;
  if (h < 1) return 'inom en timme';
  if (h < 20) return `om ${Math.round(h)} ${Math.round(h) === 1 ? 'timme' : 'timmar'}`;
  const d = Math.round(h / 24);
  return d <= 1 ? 'i morgon' : `om ${d} dagar`;
}
