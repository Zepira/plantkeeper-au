#!/usr/bin/env node
/*
 * Builds src/data/climate.json: climate normals for every Australian postcode, from free government data.
 *
 *   Postcodes: ABS Postal Areas (POA), ASGS Edition 3, 2021. CC BY 4.0. One point inside each postcode's area.
 *   Climate:   SILO (Queensland Government), gridded daily data, 0.05° (~5 km). CC BY 4.0.
 *              Daily minimum and maximum temperature, rainfall and vapour pressure, 1995–2024, at each point.
 *   Chill:     median winter chill hours (≤ 7.2 °C, May–August) from the daily min/max by Linvill's hourly model,
 *              and median chill portions (Dynamic model) from the same hours (scripts/chill.mjs says which models and why).
 *
 * Run once (about 20–40 minutes; resumable):
 *   1. Download "Postal Areas - 2021 - Shapefile" (POA_2021_AUST_GDA2020_SHP.zip) from
 *      https://www.abs.gov.au/statistics/standards/australian-statistical-geography-standard-asgs-edition-3/jul2021-jun2026/access-and-downloads/digital-boundary-files
 *      and unzip it into scripts/abs/.
 *   2. npm run climate -- --email you@example.com
 *      SILO's API uses your email address as the username (no sign-up). Be kind to it: the script runs 3 requests at
 *      a time and caches every answer in scripts/.silo-cache/, so a second run only fetches what is missing.
 *
 * Options: --from 1995 --to 2024 --only 3000,4000 (a few postcodes, for testing; use with --out) --out <file> --concurrency 3
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as shapefile from 'shapefile';
import polylabel from 'polylabel';
import { chillHours, chillPortionsByYear } from './chill.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]] : acc), []));
const EMAIL = args.email;
const FROM = Number(args.from || 1995), TO = Number(args.to || 2024);
const ONLY = args.only ? String(args.only).split(',') : null;
const CONCURRENCY = Number(args.concurrency || 3);
if (!EMAIL || EMAIL === true) { console.error('Give your email for the SILO API: npm run climate -- --email you@example.com'); process.exit(1); }

const ABS_DIR = path.join(here, 'abs');
const CACHE = path.join(here, '.silo-cache');
// --out writes elsewhere (for a trial run with --only, so data/climate.json isn't replaced by a handful of postcodes).
const OUT = args.out && args.out !== true ? path.resolve(String(args.out)) : path.join(here, '..', 'data', 'climate.json');
fs.mkdirSync(CACHE, { recursive: true });

/**
 * Postcodes whose pole of inaccessibility falls in a SILO water cell (blank temperatures). [lon, lat] of a point on
 * land inside the same postcode instead.
 *   3921 French Island: a cell in the island's interior (57 m); the pole of inaccessibility's cell is open water in SILO.
 */
const POINT_ON_LAND = { 3921: [145.40, -38.35] };

function stateOf(pc) {
  const n = Number(pc);
  if ((n >= 200 && n <= 299) || (n >= 2600 && n <= 2618) || (n >= 2900 && n <= 2920)) return 'ACT';
  return { 0: 'NT', 1: 'NSW', 2: 'NSW', 3: 'VIC', 4: 'QLD', 5: 'SA', 6: 'WA', 7: 'TAS', 8: 'VIC', 9: 'QLD' }[pc[0]] ?? '';
}

/* 1. One point inside each postcode: the pole of inaccessibility of its largest polygon (always inside, unlike a centroid). */
async function postcodes() {
  const shp = fs.readdirSync(ABS_DIR).find(f => f.toLowerCase().endsWith('.shp'));
  if (!shp) throw new Error(`No .shp file in ${ABS_DIR}. Unzip the ABS Postal Areas shapefile there first.`);
  const src = await shapefile.open(path.join(ABS_DIR, shp));
  const out = [];
  for (let r = await src.read(); !r.done; r = await src.read()) {
    const f = r.value, pc = String(f.properties.POA_CODE21 || f.properties.POA_CODE_2021 || f.properties.POA_CODE || '').padStart(4, '0');
    if (!/^\d{4}$/.test(pc) || !f.geometry) continue;
    if (ONLY && !ONLY.includes(pc)) continue;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const area = ring => Math.abs(ring.reduce((s, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return s + x1 * y2 - x2 * y1; }, 0) / 2);
    const big = polys.slice().sort((a, b) => area(b[0]) - area(a[0]))[0];
    const [lon, lat] = POINT_ON_LAND[pc] ?? polylabel(big, 0.001);
    out.push({ pc, lat, lon });
  }
  return out;
}

/* 2. SILO Data Drill at the 0.05° grid cell under each point. Points in the same cell share one request. */
const cell = v => Math.round(v * 20) / 20;
async function silo(lat, lon) {
  const key = `${cell(lat).toFixed(2)}_${cell(lon).toFixed(2)}_${FROM}_${TO}_RXNV.csv`, file = path.join(CACHE, key);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const url = `https://www.longpaddock.qld.gov.au/cgi-bin/silo/DataDrillDataset.php?start=${FROM}0101&finish=${TO}1231` +
    `&lat=${cell(lat)}&lon=${cell(lon)}&format=csv&comment=RXNV&username=${encodeURIComponent(EMAIL)}&password=apirequest`;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const res = await fetch(url);
      const text = await res.text();
      if (!res.ok || !/^latitude|^lat/i.test(text.trim())) throw new Error(`${res.status} ${text.slice(0, 120)}`);
      fs.writeFileSync(file, text);
      return text;
    } catch (e) {
      if (attempt === 4) throw e;
      await new Promise(r => setTimeout(r, 2000 * attempt));
    }
  }
}

/* 3. Normals from the daily rows. Frost = a screen minimum at or below 2 °C, the threshold BOM's frost-potential maps use. */
const r1 = v => Math.round(v * 10) / 10;
function normals(csv, lat) {
  const lines = csv.trim().split(/\r?\n/), head = lines[0].split(',');
  const col = name => head.findIndex(h => h.trim().toLowerCase() === name);
  const iDate = col('yyyy-mm-dd'), iR = col('daily_rain'), iX = col('max_temp'), iN = col('min_temp'), iV = col('vp');
  const sum = { n: Array(12).fill(0), x: Array(12).fill(0), r: Array(12).fill(0), f: Array(12).fill(0), d: Array(12).fill(0), v: Array(12).fill(0) };
  const frostDoys = {};
  const years = new Set();
  const days = [];
  for (let i = 1; i < lines.length; i += 1) {
    const c = lines[i].split(','), date = c[iDate];
    if (!date) continue;
    const [y, m, d] = date.split('-').map(Number), k = m - 1, tn = Number(c[iN]), tx = Number(c[iX]), rr = Number(c[iR]);
    years.add(y);
    days.push({ y, m, d, doy: Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1, tmin: tn, tmax: tx });
    sum.n[k] += tn; sum.x[k] += tx; sum.r[k] += rr; sum.d[k] += 1; sum.v[k] += Number(c[iV]);
    if (tn <= 2) {
      sum.f[k] += 1;
      const doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
      (frostDoys[y] ||= []).push(doy);
    }
  }
  const nYears = years.size;
  const median = a => { if (!a.length) return null; const s = a.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
  const withFrost = Object.values(frostDoys);
  // Southern hemisphere: frost season sits inside one calendar year, so the last frost is the latest frost of a year.
  const common = withFrost.length >= nYears / 2;
  return {
    tmin: sum.n.map((v, k) => r1(v / sum.d[k])),
    tmax: sum.x.map((v, k) => r1(v / sum.d[k])),
    frost: sum.f.map(v => r1(v / nYears)),
    rain: sum.r.map(v => Math.round(v / nYears)),
    // Dew point from mean vapour pressure (hPa), Magnus formula.
    dew: sum.v.map((v, k) => { const g = Math.log(v / sum.d[k] / 6.112); return r1((243.5 * g) / (17.67 - g)); }),
    last: common ? median(withFrost.map(a => Math.max(...a))) : null,
    first: common ? median(withFrost.map(a => Math.min(...a))) : null,
    chill: chillHours(lat, days),
    portions: chillPortionsByYear(lat, days),
  };
}

async function main() {
  const pcs = await postcodes();
  console.log(`${pcs.length} postcodes`);
  const out = {}, queue = pcs.slice();
  let done = 0, failed = 0;
  async function worker() {
    while (queue.length) {
      const p = queue.shift();
      try {
        const n = normals(await silo(p.lat, p.lon), p.lat);
        out[p.pc] = [Math.round(p.lat * 100) / 100, Math.round(p.lon * 100) / 100, stateOf(p.pc), n.tmin, n.tmax, n.frost, n.rain, n.last, n.first, n.dew, n.chill, n.portions];
      } catch (e) {
        failed += 1;
        console.warn(`\n${p.pc}: ${e.message}`);
      }
      done += 1;
      if (done % 25 === 0 || done === pcs.length) process.stdout.write(`\r${done}/${pcs.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const meta = {
    period: `${FROM}–${TO}`,
    source: 'SILO (Queensland Government) gridded daily climate data, CC BY 4.0; ABS Postal Areas 2021, CC BY 4.0',
    columns: ['lat', 'lon', 'state', 'tmin[12]', 'tmax[12]', 'frostDays[12]', 'rain[12]', 'lastFrostDoy', 'firstFrostDoy', 'dewpoint[12]', 'chillHours', 'chillPortions'],
    built: new Date().toISOString().slice(0, 10),
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ meta, postcodes: out }));
  console.log(`\nWrote ${Object.keys(out).length} postcodes to ${path.relative(process.cwd(), OUT)}${failed ? ` (${failed} failed; run again to retry)` : ''}`);
}
main().catch(e => { console.error(e); process.exit(1); });
