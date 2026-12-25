// Sparar och läser framstegen i webbläsaren (localStorage). Fungerar inte
// lagringen går det att plugga ändå, men inget sparas.
const NYCKEL = 'emma:pluggkort:1';

export function las() {
  try {
    const s = JSON.parse(localStorage.getItem(NYCKEL));
    return s && typeof s === 'object' && s.lador ? s : null;
  } catch {
    return null;
  }
}

export function spara(varde) {
  try {
    localStorage.setItem(NYCKEL, JSON.stringify(varde));
  } catch {
    // Inte viktigt om det inte går att spara.
  }
}
