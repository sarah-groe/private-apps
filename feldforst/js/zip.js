// ZIP lesen (unkomprimiert oder Deflate über DecompressionStream) und schreiben (unkomprimiert).
(function () {
  const td = new TextDecoder();
  const te = new TextEncoder();

  async function entpacken(daten) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Dieser Browser kann keine ZIP-Dateien entpacken. Bitte die Dateien einzeln wählen.');
    const s = new Blob([daten]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }

  // gibt [{name, daten: Uint8Array}] zurück
  async function lesen(puffer) {
    const b = new Uint8Array(puffer), v = new DataView(puffer);
    let eocd = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
      if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Keine gültige ZIP-Datei');
    const anzahl = v.getUint16(eocd + 10, true);
    let p = v.getUint32(eocd + 16, true);
    const dateien = [];
    for (let n = 0; n < anzahl; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const methode = v.getUint16(p + 10, true), groesse = v.getUint32(p + 20, true);
      const nl = v.getUint16(p + 28, true), el = v.getUint16(p + 30, true), kl = v.getUint16(p + 32, true);
      const lokal = v.getUint32(p + 42, true);
      const name = td.decode(b.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + el + kl;
      if (name.endsWith('/') || /(^|\/)__MACOSX\//.test(name) || /(^|\/)\._/.test(name)) continue;
      const start = lokal + 30 + v.getUint16(lokal + 26, true) + v.getUint16(lokal + 28, true);
      const roh = b.subarray(start, start + groesse);
      let daten;
      if (methode === 0) daten = roh.slice();
      else if (methode === 8) daten = await entpacken(roh);
      else throw new Error('ZIP-Kompression wird nicht unterstützt: ' + name);
      dateien.push({ name, daten });
    }
    return dateien;
  }

  const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

  // dateien: [{name, daten: Uint8Array|string}] -> Blob
  function schreiben(dateien) {
    const teile = [], zentral = [];
    let pos = 0;
    const d = new Date();
    const zeit = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const datum = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of dateien) {
      const daten = typeof f.daten === 'string' ? te.encode(f.daten) : f.daten;
      const name = te.encode(f.name), crc = crc32(daten);
      const kopf = new DataView(new ArrayBuffer(30));
      kopf.setUint32(0, 0x04034b50, true); kopf.setUint16(4, 20, true); kopf.setUint16(6, 0x0800, true);
      kopf.setUint16(10, zeit, true); kopf.setUint16(12, datum, true); kopf.setUint32(14, crc, true);
      kopf.setUint32(18, daten.length, true); kopf.setUint32(22, daten.length, true); kopf.setUint16(26, name.length, true);
      teile.push(kopf, name, daten);
      const z = new DataView(new ArrayBuffer(46));
      z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(8, 0x0800, true);
      z.setUint16(12, zeit, true); z.setUint16(14, datum, true); z.setUint32(16, crc, true);
      z.setUint32(20, daten.length, true); z.setUint32(24, daten.length, true); z.setUint16(28, name.length, true);
      z.setUint32(42, pos, true);
      zentral.push(z, name);
      pos += 30 + name.length + daten.length;
    }
    const zGroesse = zentral.reduce((s, x) => s + x.byteLength, 0);
    const ende = new DataView(new ArrayBuffer(22));
    ende.setUint32(0, 0x06054b50, true); ende.setUint16(8, dateien.length, true); ende.setUint16(10, dateien.length, true);
    ende.setUint32(12, zGroesse, true); ende.setUint32(16, pos, true);
    return new Blob([...teile, ...zentral, ende], { type: 'application/zip' });
  }

  window.ZIP = { lesen, schreiben };
})();
