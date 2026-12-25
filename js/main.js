// Skärmarna: start, pluggkort, paus, Slå upp och Källor.
import { alternativ, betyg, narText, nastaKort, nyttPass, statistik } from './schema.js';
import { las, spara } from './lagring.js';

const PASS = 20; // kort innan det blir en paus
const TYPER = [
  { id: 'ord', tecken: 'Aa', namn: 'Ordlista', hur: 'Vad betyder ordet?' },
  { id: 'def', tecken: '= ?', namn: 'Definition', hur: 'Vilket begrepp är det?' },
  { id: 'sf', tecken: '✓✗', namn: 'Sant eller falskt', hur: 'Stämmer det?' },
];
const FRAGA = { ord: 'Vad betyder ordet?', def: 'Vilket begrepp beskrivs?', sf: 'Sant eller falskt?' };
const VYER = ['hem', 'plugg', 'paus', 'sla', 'kallor'];
const FLIK = { sla: 'f-sla', kallor: 'f-kallor' };

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const punkt = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
const fast = (s) => s.replace(/ (§|kap)/g, '\u00a0$1').replace(/s\. /g, 's.\u00a0');

let kort = [];
let kallor = {};
let amnen = [];
let sparat = null;
let vy = 'hem';
let pass = null;
let nu = null;
let val = [];
let svarat = false;

const medId = (id) => kort.find((k) => k.id === id);
const hog = () => kort.filter((k) => sparat.typer.includes(k.typ) && sparat.amnen.includes(k.kat));

// ---------- Vyer ----------

// Vyerna ligger i historiken, så att telefonens bakåtknapp fungerar.
function visa(namn, historik = true) {
  if (historik && namn !== vy) {
    const kvar = vy === 'plugg' || vy === 'paus';
    history[kvar && (namn === 'plugg' || namn === 'paus') ? 'replaceState' : 'pushState']({ vy: namn }, '', namn === 'hem' ? '#' : `#${namn}`);
  }
  vy = namn;
  for (const id of VYER) $(id).hidden = id !== namn;
  for (const id of ['f-plugga', 'f-sla', 'f-kallor']) $(id).removeAttribute('aria-current');
  $(FLIK[namn] ?? 'f-plugga').setAttribute('aria-current', 'page');
  if (namn === 'hem') ritaHem();
  if (namn === 'sla') ritaOrd();
  if (namn === 'kallor') ritaKallor();
  window.scrollTo(0, 0);
}

function ritaHem() {
  $('typer').innerHTML = TYPER.map((t) => {
    const s = statistik(kort.filter((k) => k.typ === t.id), sparat.lador);
    return `<button type="button" class="typ" data-typ="${t.id}" aria-pressed="${sparat.typer.includes(t.id)}">
      <span class="tecken" aria-hidden="true">${t.tecken}</span><b>${t.namn}</b><small>${t.hur}<br>Kan ${s.kan} av ${s.alla}</small></button>`;
  }).join('');
  $('amnen').innerHTML = amnen.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="${sparat.amnen.includes(a)}">${esc(a)}</button>`).join('');
  const s = statistik(hog(), sparat.lador);
  $('lage').textContent = s.alla
    ? `Du kan ${s.kan} av ${s.alla} valda kort.${s.paTur ? ` ${s.paTur} på tur att repetera.` : ''}`
    : 'Välj minst en korttyp och ett ämne.';
  $('matare').firstElementChild.style.width = `${s.alla ? (100 * s.kan) / s.alla : 0}%`;
  $('matare').setAttribute('aria-label', `${s.kan} av ${s.alla} kort`);
  $('borja').disabled = !s.alla;
  $('borja').textContent = s.kan || s.paTur ? 'Fortsätt plugga' : 'Börja plugga';
}

const kallrad = (k) => {
  const s = kallor[k.kalla];
  return `Källa: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.namn)}</a>, ${esc(fast(k.plats))}. ${esc(s.utgivare)}.`;
};

function ritaKort() {
  if (pass.tur && pass.tur % PASS === 0 && pass.paus !== pass.tur) {
    pass.paus = pass.tur;
    return ritaPaus(false);
  }
  nu = nastaKort(hog(), sparat.lador, pass);
  if (!nu) return ritaPaus(true);
  svarat = false;
  pass.senast.push({ id: nu.id, sak: nu.sak });
  val = alternativ(nu, kort);
  $('kort').dataset.typ = nu.typ;
  $('kort').innerHTML = `<p class="liten"><b>${TYPER.find((t) => t.id === nu.typ).namn}</b> · ${esc(nu.kat)}</p>
    <h2 class="fraga" id="fraga" tabindex="-1">${esc(nu.typ === 'ord' ? nu.term : nu.text)}</h2>
    <p class="fet">${FRAGA[nu.typ]}</p>
    <div class="vals${nu.typ === 'sf' ? ' tva' : ''}">${val.map((a, i) => `<button type="button" class="val" data-i="${i}">${esc(a.text)}</button>`).join('')}</div>
    <div class="facit" id="facit" aria-live="polite" hidden></div>`;
  $('rakna').textContent = `Kort ${(pass.tur % PASS) + 1} av ${PASS}`;
  $('vetinte').hidden = false;
  $('nasta').hidden = true;
  visa('plugg');
  $('fraga').focus({ preventScroll: true });
}

// i är valt alternativ, eller null för Vet inte.
function svara(i) {
  if (svarat || vy !== 'plugg') return;
  svarat = true;
  const ratt = i !== null && val[i].ratt;
  sparat.lador[nu.id] = betyg(sparat.lador[nu.id], nu.id, ratt, pass);
  spara(sparat);
  document.querySelectorAll('.val').forEach((b, j) => {
    b.disabled = true;
    if (val[j].ratt) b.classList.add('ratt');
    else if (j === i) b.classList.add('fel');
  });
  const helt = nu.typ === 'sf' ? `Påståendet är ${nu.sant ? 'sant' : 'falskt'}.` : `${nu.term}: ${punkt(nu.text)}`;
  $('facit').hidden = false;
  $('facit').innerHTML = `<p class="dom">${ratt ? 'Rätt!' : i === null ? 'Så här är det' : 'Inte riktigt'}</p>
    <p>${esc(helt)} ${esc(nu.mer)}</p><p class="kalla">${kallrad(nu)}</p>`;
  $('vetinte').hidden = true;
  $('nasta').hidden = false;
  $('nasta').focus({ preventScroll: true });
  $('nasta').scrollIntoView({ block: 'nearest' });
}

function ritaPaus(slut) {
  const alla = hog();
  const s = statistik(alla, sparat.lador);
  const missade = [...new Set(pass.fel)].slice(-8).map(medId);
  const nasta = Math.min(...alla.map((k) => sparat.lador[k.id]?.due ?? 0));
  $('paus').innerHTML = `<h2 class="stor">${slut ? 'Klart för i dag' : 'Dags för en paus'}</h2>
    <p>${pass.tur ? `${pass.ratt} rätt av ${pass.tur} svar. ` : ''}Du kan ${s.kan} av ${s.alla} valda kort.${slut ? ` Nästa kort är på tur ${narText(nasta)}.` : ''}</p>
    ${missade.length ? `<div><h3>Titta en gång till på</h3><ul>${missade.map((k) => `<li>${esc(k.typ === 'sf' ? `${k.text} ${k.sant ? 'Sant.' : 'Falskt.'}` : `${k.term}: ${punkt(k.text)}`)}</li>`).join('')}</ul></div>` : ''}
    <div class="rad"><button type="button" class="btn" id="vidare">${slut ? 'Öva ändå' : 'Fortsätt'}</button><button type="button" class="btn vit" id="hemat">Till start</button></div>`;
  $('vidare').onclick = () => {
    if (slut) pass = nyttPass(true);
    ritaKort();
  };
  $('hemat').onclick = () => visa('hem');
  visa('paus');
}

function ritaOrd() {
  const q = $('sok').value.trim().toLocaleLowerCase('sv');
  const lista = kort
    .filter((k) => k.typ !== 'sf' && (!q || `${k.term} ${k.text} ${k.mer}`.toLocaleLowerCase('sv').includes(q)))
    .sort((a, b) => a.term.localeCompare(b.term, 'sv'));
  $('ordlista').innerHTML = lista.map((k) => `<div><dt>${esc(k.term)}</dt><dd>${esc(punkt(k.text))} ${esc(k.mer)}</dd><dd class="kalla">${kallrad(k)}</dd></div>`).join('');
  $('tomt').hidden = lista.length > 0;
}

function ritaKallor() {
  const antal = {};
  for (const k of kort) antal[k.kalla] = (antal[k.kalla] ?? 0) + 1;
  $('kallista').innerHTML = Object.entries(kallor)
    .sort((a, b) => antal[b[0]] - antal[a[0]] || a[1].namn.localeCompare(b[1].namn, 'sv'))
    .map(([id, s]) => `<div><dt><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.namn)}</a></dt>
      <dd>${esc(s.utgivare)}</dd><dd class="kalla">${antal[id]} kort. Läst: ${esc(s.last.toLocaleLowerCase('sv'))}. Hämtad ${esc(s.hamtad.replaceAll('-', '\u2011'))}.</dd></div>`)
    .join('');
}

// ---------- Knappar ----------

const vaxla = (lista, x) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x]);

function koppla() {
  $('typer').addEventListener('click', (e) => {
    const typ = e.target.closest('.typ')?.dataset.typ;
    if (!typ) return;
    sparat.typer = vaxla(sparat.typer, typ);
    spara(sparat);
    ritaHem();
    document.querySelector(`.typ[data-typ=${typ}]`).focus();
  });
  $('amnen').addEventListener('click', (e) => {
    const i = e.target.closest('button')?.dataset.i;
    if (i === undefined) return;
    sparat.amnen = vaxla(sparat.amnen, amnen[i]);
    spara(sparat);
    ritaHem();
    $('amnen').children[i].focus();
  });
  $('borja').onclick = () => {
    pass = nyttPass();
    ritaKort();
  };
  $('kort').addEventListener('click', (e) => {
    const b = e.target.closest('.val');
    if (b) svara(Number(b.dataset.i));
  });
  $('vetinte').onclick = () => svara(null);
  $('nasta').onclick = ritaKort;
  $('till-hem').onclick = () => visa('hem');
  $('f-plugga').onclick = () => visa('hem');
  $('f-sla').onclick = () => visa('sla');
  $('f-kallor').onclick = () => visa('kallor');
  $('sok').addEventListener('input', ritaOrd);
  // Två tryck för att nollställa, så att det inte händer av misstag.
  $('nolla').onclick = () => {
    const b = $('nolla');
    const lugn = () => {
      delete b.dataset.saker;
      b.textContent = 'Börja om från noll';
    };
    if (b.dataset.saker) {
      sparat.lador = {};
      spara(sparat);
      lugn();
      ritaHem();
      return;
    }
    b.dataset.saker = '1';
    b.textContent = 'Tryck igen för att radera';
    setTimeout(lugn, 4000);
  };
  window.addEventListener('keydown', (e) => {
    if (vy !== 'plugg' || svarat || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= val.length) svara(n - 1);
  });
  window.addEventListener('popstate', () => visa(vyUrHash(), false));
}

// Ett pass går inte att öppna från en länk, då visas startskärmen.
function vyUrHash() {
  const h = location.hash.slice(1);
  if (h === 'sla' || h === 'kallor') return h;
  return (h === 'plugg' || h === 'paus') && pass ? h : 'hem';
}

// ---------- Start ----------

async function start() {
  try {
    const svar = await fetch('data/kort.json');
    if (!svar.ok) throw new Error(svar.status);
    ({ kort, kallor } = await svar.json());
  } catch {
    $('laddar').textContent = 'Korten gick inte att ladda. Kontrollera uppkopplingen och ladda om sidan.';
    return;
  }
  amnen = [...new Set(kort.map((k) => k.kat))].sort((a, b) => a.localeCompare(b, 'sv'));
  sparat = { lador: {}, typer: TYPER.map((t) => t.id), amnen, ...las() };
  $('laddar').remove();
  koppla();
  visa(vyUrHash(), false);
}

// Sparar appen för offline-läge. Kommer en ny version laddas sidan om, men
// aldrig mitt i ett pass.
if ('serviceWorker' in navigator) {
  const fannsForut = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (fannsForut && vy !== 'plugg' && vy !== 'paus') location.reload();
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

start();
