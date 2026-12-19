// Koordinatensysteme: WGS84, ETRS89/UTM, Gauß-Krüger (DHDN), Web Mercator.
// Eigene Umsetzung ohne Bibliothek (Transversale Mercator nach Krüger, Reihen 4. Ordnung, mm-genau).
(function () {
  const RAD = Math.PI / 180;
  const ELL = {
    grs80: { a: 6378137, f: 1 / 298.257222101 },
    wgs84: { a: 6378137, f: 1 / 298.257223563 },
    bessel: { a: 6377397.155, f: 1 / 299.1528128 },
  };
  // DHDN -> ETRS89/WGS84, Positionsvektor wie proj4 towgs84 (deutschlandweit, ca. 1–3 m genau)
  const HELMERT_DHDN = [598.1, 73.7, 418.2, 0.202, 0.045, -2.455, 6.7];

  // Bekannte Systeme. typ: geo | tm | merc
  const LISTE = {
    4326: { name: 'WGS84 (Längen-/Breitengrad)', typ: 'geo', ell: 'wgs84' },
    4258: { name: 'ETRS89 (Längen-/Breitengrad)', typ: 'geo', ell: 'grs80' },
    4314: { name: 'DHDN (Längen-/Breitengrad)', typ: 'geo', ell: 'bessel', dhdn: true },
    3857: { name: 'Web Mercator', typ: 'merc' },
    25832: { name: 'ETRS89 / UTM Zone 32N', typ: 'tm', ell: 'grs80', lon0: 9, k0: 0.9996, fe: 500000 },
    25833: { name: 'ETRS89 / UTM Zone 33N', typ: 'tm', ell: 'grs80', lon0: 15, k0: 0.9996, fe: 500000 },
    4647: { name: 'ETRS89 / UTM 32N mit Zonenziffer (32…)', typ: 'tm', ell: 'grs80', lon0: 9, k0: 0.9996, fe: 32500000 },
    5650: { name: 'ETRS89 / UTM 33N mit Zonenziffer (33…)', typ: 'tm', ell: 'grs80', lon0: 15, k0: 0.9996, fe: 33500000 },
    32632: { name: 'WGS84 / UTM Zone 32N', typ: 'tm', ell: 'wgs84', lon0: 9, k0: 0.9996, fe: 500000 },
    32633: { name: 'WGS84 / UTM Zone 33N', typ: 'tm', ell: 'wgs84', lon0: 15, k0: 0.9996, fe: 500000 },
    31466: { name: 'Gauß-Krüger Zone 2 (DHDN)', typ: 'tm', ell: 'bessel', dhdn: true, lon0: 6, k0: 1, fe: 2500000 },
    31467: { name: 'Gauß-Krüger Zone 3 (DHDN)', typ: 'tm', ell: 'bessel', dhdn: true, lon0: 9, k0: 1, fe: 3500000 },
    31468: { name: 'Gauß-Krüger Zone 4 (DHDN)', typ: 'tm', ell: 'bessel', dhdn: true, lon0: 12, k0: 1, fe: 4500000 },
    31469: { name: 'Gauß-Krüger Zone 5 (DHDN)', typ: 'tm', ell: 'bessel', dhdn: true, lon0: 15, k0: 1, fe: 5500000 },
  };
  LISTE[900913] = LISTE[3857]; LISTE[102100] = LISTE[3857]; LISTE[4937] = LISTE[4258]; LISTE[4979] = LISTE[4326];
  LISTE[25832].wkt = 'ETRS_1989_UTM_Zone_32N'; LISTE[25833].wkt = 'ETRS_1989_UTM_Zone_33N';

  function tmKonst(ell) {
    const { a, f } = ELL[ell];
    const n = f / (2 - f), n2 = n * n, n3 = n2 * n, n4 = n3 * n;
    return {
      e: Math.sqrt(f * (2 - f)),
      A: a / (1 + n) * (1 + n2 / 4 + n4 / 64),
      al: [n / 2 - 2 * n2 / 3 + 5 * n3 / 16 + 41 * n4 / 180, 13 * n2 / 48 - 3 * n3 / 5 + 557 * n4 / 1440, 61 * n3 / 240 - 103 * n4 / 140, 49561 * n4 / 161280],
      be: [n / 2 - 2 * n2 / 3 + 37 * n3 / 96 - n4 / 360, n2 / 48 + n3 / 15 - 437 * n4 / 1440, 17 * n3 / 480 - 37 * n4 / 840, 4397 * n4 / 161280],
      de: [2 * n - 2 * n2 / 3 - 2 * n3 + 116 * n4 / 45, 7 * n2 / 3 - 8 * n3 / 5 - 227 * n4 / 45, 56 * n3 / 15 - 136 * n4 / 35, 4279 * n4 / 630],
    };
  }
  const K = {};
  const konst = ell => K[ell] || (K[ell] = tmKonst(ell));

  function tmVor(lon, lat, p) { // Grad -> Meter
    const c = konst(p.ell), phi = lat * RAD, dl = (lon - p.lon0) * RAD;
    const t = Math.sinh(Math.atanh(Math.sin(phi)) - c.e * Math.atanh(c.e * Math.sin(phi)));
    const xi = Math.atan2(t, Math.cos(dl)), eta = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
    let x = xi, y = eta;
    for (let j = 1; j <= 4; j++) {
      x += c.al[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
      y += c.al[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    }
    return [(p.fe || 0) + p.k0 * c.A * y, (p.fn || 0) + p.k0 * c.A * x];
  }
  function tmZurueck(E, N, p) { // Meter -> Grad
    const c = konst(p.ell);
    const xi = (N - (p.fn || 0)) / (p.k0 * c.A), eta = (E - (p.fe || 0)) / (p.k0 * c.A);
    let x = xi, y = eta;
    for (let j = 1; j <= 4; j++) {
      x -= c.be[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
      y -= c.be[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    }
    const chi = Math.asin(Math.sin(x) / Math.cosh(y));
    let phi = chi;
    for (let j = 1; j <= 4; j++) phi += c.de[j - 1] * Math.sin(2 * j * chi);
    return [p.lon0 + Math.atan2(Math.sinh(y), Math.cos(x)) / RAD, phi / RAD];
  }

  // Datumsübergang DHDN (Bessel) <-> ETRS89 über kartesische Koordinaten
  function zuXYZ(lon, lat, ell) {
    const { a, f } = ELL[ell], e2 = f * (2 - f), p = lat * RAD, l = lon * RAD;
    const N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
    return [N * Math.cos(p) * Math.cos(l), N * Math.cos(p) * Math.sin(l), N * (1 - e2) * Math.sin(p)];
  }
  function vonXYZ(X, Y, Z, ell) {
    const { a, f } = ELL[ell], e2 = f * (2 - f), p = Math.hypot(X, Y);
    let lat = Math.atan2(Z, p * (1 - e2));
    for (let i = 0; i < 6; i++) {
      const N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
      lat = Math.atan2(Z + e2 * N * Math.sin(lat), p);
    }
    return [Math.atan2(Y, X) / RAD, lat / RAD];
  }
  function helmert(xyz, h, vz) {
    const s = 1 + vz * h[6] * 1e-6, sek = vz * RAD / 3600;
    const rx = h[3] * sek, ry = h[4] * sek, rz = h[5] * sek;
    const [X, Y, Z] = xyz;
    return [vz * h[0] + s * (X - rz * Y + ry * Z), vz * h[1] + s * (rz * X + Y - rx * Z), vz * h[2] + s * (-ry * X + rx * Y + Z)];
  }
  const dhdnZuWgs = (lon, lat) => { const r = helmert(zuXYZ(lon, lat, 'bessel'), HELMERT_DHDN, 1); return vonXYZ(r[0], r[1], r[2], 'grs80'); };
  const wgsZuDhdn = (lon, lat) => { const r = helmert(zuXYZ(lon, lat, 'grs80'), HELMERT_DHDN, -1); return vonXYZ(r[0], r[1], r[2], 'bessel'); };

  const R = 6378137;
  const mercVor = (lon, lat) => [lon * RAD * R, Math.log(Math.tan(Math.PI / 4 + Math.max(-85.06, Math.min(85.06, lat)) * RAD / 2)) * R];
  const mercZurueck = (x, y) => [x / R / RAD, (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) / RAD];

  // Definition holen: Zahl (EPSG) oder Objekt
  function def(k) {
    if (k && typeof k === 'object') return k;
    const d = LISTE[k];
    if (!d) throw new Error('Unbekanntes Koordinatensystem EPSG:' + k);
    return d;
  }
  // beliebig -> WGS84 [lon, lat]
  function zuWgs(x, y, k) {
    const d = def(k);
    let r;
    if (d.typ === 'geo') r = [x, y];
    else if (d.typ === 'merc') return mercZurueck(x, y);
    else r = tmZurueck(x, y, d);
    return d.dhdn ? dhdnZuWgs(r[0], r[1]) : r;
  }
  // WGS84 -> beliebig
  function vonWgs(lon, lat, k) {
    const d = def(k);
    if (d.typ === 'merc') return mercVor(lon, lat);
    let r = d.dhdn ? wgsZuDhdn(lon, lat) : [lon, lat];
    return d.typ === 'geo' ? r : tmVor(r[0], r[1], d);
  }

  // .prj (WKT) lesen -> Definition oder null
  function ausWkt(wkt) {
    if (!wkt) return null;
    const w = wkt.replace(/\s+/g, ' ');
    const epsg = w.match(/AUTHORITY\["EPSG",\s*"?(\d+)"?\]\s*\]\s*$/i) || w.match(/ID\["EPSG",\s*(\d+)\]\s*\]\s*$/i);
    if (epsg && LISTE[+epsg[1]]) return LISTE[+epsg[1]];
    const dhdn = /DHDN|Deutsches_Hauptdreiecksnetz|Potsdam|Bessel/i.test(w);
    const ell = dhdn ? 'bessel' : /WGS_?1984|WGS 84/i.test(w) && !/ETRS|GRS/i.test(w) ? 'wgs84' : 'grs80';
    if (!/PROJCS|PROJCRS/i.test(w)) return /GEOGCS|GEOGCRS/i.test(w) ? { name: 'Geografisch', typ: 'geo', ell, dhdn } : null;
    if (/Mercator_Auxiliary_Sphere|Pseudo.Mercator|Popular_Visualisation|Web_Mercator/i.test(w)) return LISTE[3857];
    if (!/Transverse_Mercator|Gauss.?Kruger|UTM/i.test(w)) return null;
    const par = n => { const m = w.match(new RegExp('PARAMETER\\["' + n + '",\\s*(-?[\\d.eE+-]+)', 'i')); return m ? +m[1] : null; };
    let lon0 = par('central_meridian'), k0 = par('scale_factor'), fe = par('false_easting'), fn = par('false_northing');
    const zone = w.match(/UTM[ _]zone[ _](\d+)/i);
    if (lon0 === null && zone) lon0 = +zone[1] * 6 - 183;
    if (lon0 === null) return null;
    if (k0 === null) k0 = zone ? 0.9996 : 1;
    if (fe === null) fe = zone ? 500000 : 0;
    const name = (w.match(/PROJCS?R?S?\["([^"]+)"/i) || [])[1] || 'Transversale Mercator';
    return { name: name.replace(/_/g, ' '), typ: 'tm', ell, dhdn, lon0, k0, fe, fn: fn || 0 };
  }

  // "EPSG:25832", "urn:ogc:def:crs:EPSG::25832", "http://www.opengis.net/def/crs/EPSG/0/25832"
  function ausName(s) {
    if (!s) return null;
    if (/CRS84/i.test(s)) return LISTE[4326];
    const m = String(s).match(/(\d{4,6})\s*$/);
    return m && LISTE[+m[1]] ? LISTE[+m[1]] : null;
  }

  // Koordinaten raten (Deutschland): gibt EPSG zurück oder null
  function raten(x, y) {
    if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return 4326;
    if (y > 5.0e6 && y < 6.2e6) {
      if (x >= 32.0e6 && x < 33.0e6) return 4647;
      if (x >= 33.0e6 && x < 34.0e6) return 5650;
      if (x >= 2.2e6 && x < 5.8e6) return 31464 + Math.floor(x / 1e6) + 0; // 2->31466 … 5->31469
      if (x > 1.5e5 && x < 9e5) return null; // UTM ohne Zone: 32 oder 33 – nicht eindeutig
    }
    if (Math.abs(x) < 2.1e7 && y > 5.5e6 && y < 7.6e6 && x > 3e5) return 3857;
    return null;
  }

  // WKT für .prj schreiben
  function zuWkt(epsg) {
    const d = def(epsg);
    const geo = d.ell === 'bessel'
      ? 'GEOGCS["GCS_Deutsches_Hauptdreiecksnetz",DATUM["D_Deutsches_Hauptdreiecksnetz",SPHEROID["Bessel_1841",6377397.155,299.1528128]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]'
      : d.ell === 'grs80'
        ? 'GEOGCS["GCS_ETRS_1989",DATUM["D_ETRS_1989",SPHEROID["GRS_1980",6378137.0,298.257222101]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]'
        : 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';
    if (d.typ === 'geo') return geo;
    if (d.typ === 'merc') return 'PROJCS["WGS_1984_Web_Mercator_Auxiliary_Sphere",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Mercator_Auxiliary_Sphere"],PARAMETER["False_Easting",0.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",0.0],PARAMETER["Standard_Parallel_1",0.0],PARAMETER["Auxiliary_Sphere_Type",0.0],UNIT["Meter",1.0]]';
    const name = d.wkt || d.name.replace(/[^A-Za-z0-9]+/g, '_');
    return 'PROJCS["' + name + '",' + geo + ',PROJECTION["' + (d.ell === 'bessel' ? 'Gauss_Kruger' : 'Transverse_Mercator') + '"],PARAMETER["False_Easting",' + d.fe.toFixed(1) + '],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",' + d.lon0.toFixed(1) + '],PARAMETER["Scale_Factor",' + d.k0 + '],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]';
  }

  // Fläche eines Rings (WGS84) in m²: lokale Transversale Mercator um den Mittelpunkt, k0 = 1
  function ringFlaeche(ring, lon0) {
    const p = { ell: 'grs80', lon0, k0: 1, fe: 0 };
    let s = 0, prev = tmVor(ring[0][0], ring[0][1], p);
    for (let i = 1; i < ring.length; i++) {
      const c = tmVor(ring[i][0], ring[i][1], p);
      s += prev[0] * c[1] - c[0] * prev[1];
      prev = c;
    }
    return s / 2;
  }

  window.KBS = { LISTE, zuWgs, vonWgs, ausWkt, ausName, raten, zuWkt, ringFlaeche, def, mercVor, mercZurueck };
})();
