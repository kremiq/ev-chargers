#!/usr/bin/env node
// Stiahne trasy a nabíjačky z Overpass API a uloží ich do public/data/<trasa>.json,
// aby ich stránka nemusela pri každej návšteve pýtať živo (10–30 s).
// Použitie: node scripts/fetch-data.mjs [kosice praha bratislava slovensko]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { globalThis: {} };
vm.runInNewContext(readFileSync(join(root, "public/routes.js"), "utf8"), ctx);
const { ROUTES, buildQuery, OVERPASS, isValidData } = ctx.globalThis.EV_ROUTES;

const round = v => Math.round(v * 1e5) / 1e5;
const pick = (t, keys) => Object.fromEntries(keys.filter(k => t[k] != null).map(k => [k, t[k]]));

// zriedi body čiary na ~100 m (štátna hranica má inak desaťtisíce bodov)
function thin(pts, minM = 100) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1], b = pts[i];
    const dy = (b.lat - a.lat) * 110540, dx = (b.lon - a.lon) * 111320 * Math.cos(b.lat * Math.PI / 180);
    if (Math.hypot(dx, dy) >= minM) out.push(b);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// ponechá len to, čo stránka potrebuje, a zaokrúhli súradnice (~1 m)
function slim(data) {
  return data.elements.map(e => {
    const t = e.tags || {};
    const out = { type: e.type, id: e.id };
    if (t.amenity === "charging_station" || !/^(node|way|relation)$/.test(e.type)) out.tags = t;
    else if (/^(services|rest_area)$/.test(t.highway || "")) out.tags = pick(t, ["highway", "name", "brand", "operator"]);
    else if (t.boundary) out.tags = pick(t, ["boundary", "name"]);
    else out.tags = pick(t, ["highway", "ref"]);
    if (e.lat != null) { out.lat = round(e.lat); out.lon = round(e.lon); }
    if (e.center) out.center = { lat: round(e.center.lat), lon: round(e.center.lon) };
    if (e.geometry) out.geometry = e.geometry.map(g => ({ lat: round(g.lat), lon: round(g.lon) }));
    // hranica mesta – len vonkajšie čiary
    if (e.members) out.members = e.members
      .filter(m => m.type === "way" && m.role !== "inner" && m.geometry)
      .map(m => ({ geometry: thin(m.geometry).map(g => ({ lat: round(g.lat), lon: round(g.lon) })) }));
    return out;
  });
}

async function query(r) {
  const q = buildQuery(r);
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    for (const url of OVERPASS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          body: "data=" + encodeURIComponent(q),
          headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "ev-chargers-map/1.0" },
          signal: AbortSignal.timeout(180_000),
        });
        if (!res.ok) {
          const body = (await res.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          throw new Error(`${url} → HTTP ${res.status}: ${body.slice(0, 300)}`);
        }
        const data = await res.json();
        if (!isValidData(r, data)) throw new Error(`${url} → prázdna odpoveď`);
        return data;
      } catch (e) { lastErr = e; console.warn("  ", e.message, e.cause ? `(${e.cause.code || e.cause.message})` : ""); }
    }
    await new Promise(r => setTimeout(r, 60_000));
  }
  throw lastErr;
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ROUTES);
mkdirSync(join(root, "public/data"), { recursive: true });
let failed = 0;
for (const id of ids) {
  console.log(`${id}: sťahujem…`);
  try {
    const data = await query(ROUTES[id]);
    const elements = slim(data);
    const chargers = elements.filter(e => e.tags.amenity === "charging_station").length;
    const file = join(root, "public/data", id + ".json");
    writeFileSync(file, JSON.stringify({ generated: new Date().toISOString(), elements }) + "\n");
    console.log(`${id}: ${elements.length} prvkov, ${chargers} nabíjačiek v okolí → ${file}`);
  } catch (e) {
    failed++;
    console.error(`${id}: zlyhalo – ponechávam staré dáta (${e.message})`);
  }
}
process.exit(failed === ids.length ? 1 : 0);
