// Der Passwortschutz ist ausgebaut; die App nutzt hiervon nur noch das Öffnen alter verschlüsselter Stände.
// Verschlüsselung mit den Bordmitteln des Browsers (Web Crypto).
// Schlüssel aus dem Passwort: PBKDF2-SHA-256. Verschlüsselung: AES-256-GCM (erkennt auch falsches Passwort und veränderte Daten).
// Das Passwort selbst wird nirgends gespeichert.
(function () {
  const FORMAT = 'feldforst-verschluesselt';
  const RUNDEN = 600000;

  const verfuegbar = () => !!(window.crypto && crypto.subtle);
  const istVerschluesselt = p => !!p && p.format === FORMAT;

  function zuB64(b) {
    let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function vonB64(t) {
    const s = atob(t), b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }

  // NFKC: Umlaute ergeben auf jedem Gerät denselben Schlüssel
  async function schluessel(passwort, salz, runden) {
    const roh = await crypto.subtle.importKey('raw', new TextEncoder().encode(passwort.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: vonB64(salz), iterations: runden }, roh, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  // Zugang = {key, salz, runden}; das Salz dient zugleich als Kennung des Passworts
  async function neuerZugang(passwort) {
    const salz = zuB64(crypto.getRandomValues(new Uint8Array(16)));
    return { key: await schluessel(passwort, salz, RUNDEN), salz, runden: RUNDEN };
  }

  async function verschluesseln(objekt, zugang) {
    const iv = crypto.getRandomValues(new Uint8Array(12)); // bei jedem Speichern neu
    const klar = new TextEncoder().encode(JSON.stringify(objekt));
    const geheim = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, zugang.key, klar);
    return { format: FORMAT, version: 1, verfahren: 'PBKDF2-SHA-256 + AES-256-GCM', runden: zugang.runden, salz: zugang.salz, iv: zuB64(iv), daten: zuB64(new Uint8Array(geheim)) };
  }

  function pruefen(p) {
    const text = x => typeof x === 'string' && x.length > 0;
    if (!istVerschluesselt(p) || p.version !== 1 || !text(p.salz) || !text(p.iv) || !text(p.daten) || !Number.isInteger(p.runden) || p.runden < 1 || p.runden > 5000000) throw new Error('Die verschlüsselte Datei ist beschädigt oder stammt aus einer neueren Version.');
  }
  async function entschluesseln(paket, zugang) {
    pruefen(paket);
    let klar;
    try { klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: vonB64(paket.iv) }, zugang.key, vonB64(paket.daten)); }
    catch { throw new Error('Das Passwort stimmt nicht.'); }
    return JSON.parse(new TextDecoder().decode(klar));
  }
  async function oeffnen(paket, passwort) {
    pruefen(paket);
    const zugang = { key: await schluessel(passwort, paket.salz, paket.runden), salz: paket.salz, runden: paket.runden };
    return { inhalt: await entschluesseln(paket, zugang), zugang };
  }

  window.TRESOR = { verfuegbar, istVerschluesselt, neuerZugang, verschluesseln, entschluesseln, oeffnen };
})();
