// Definície trás a dotaz do Overpass API.
// Používa ho stránka (index.html) aj skript scripts/fetch-data.mjs, ktorý dáta stiahne vopred.
const SEARCH_DIST = 400;      // m – okruh hľadania okolo diaľnice v Overpass
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const CACHE_TTL = 12 * 3600 * 1000;
const MOTORWAY = '["highway"="motorway"]';

const ROUTES = {
  kosice: {
    title: "Bratislava – Košice",
    legend: "Diaľnica D1",
    bounds: [[47.95, 17.0], [49.35, 21.45]],
    // D1 po Košice (Budimír) – bez pokračovania na východ k Michalovciam
    roads: [
      ["SK", "D1", "47.70,16.80,49.65,21.40", p => p[1] <= 21.335],
    ],
    waypoints: [
      ["Bratislava", 48.140, 17.135], ["Bratislava-Vajnory", 48.195, 17.200], ["Senec", 48.215, 17.380],
      ["Trnava", 48.360, 17.570], ["Piešťany", 48.585, 17.810], ["Nové Mesto nad Váhom", 48.745, 17.840],
      ["Trenčín", 48.890, 18.030], ["Ilava / Dubnica", 49.000, 18.180], ["Púchov", 49.110, 18.320],
      ["Považská Bystrica", 49.130, 18.430], ["Žilina", 49.215, 18.650], ["Lietavská Lúčka", 49.170, 18.740],
      ["Martin / Vrútky", 49.115, 18.910], ["Turany", 49.135, 19.050], ["Ružomberok", 49.080, 19.300],
      ["Ivachnová", 49.100, 19.420], ["Liptovský Mikuláš", 49.090, 19.600], ["Liptovský Hrádok", 49.040, 19.720],
      ["Važec", 49.050, 19.980], ["Štrba", 49.060, 20.080], ["Poprad", 49.050, 20.290],
      ["Spišský Štvrtok", 49.000, 20.480], ["Levoča", 49.020, 20.590], ["Spišské Podhradie", 49.000, 20.750],
      ["Branisko", 49.000, 20.880], ["Prešov", 48.990, 21.240], ["Košice", 48.790, 21.300],
    ],
  },
  bratislava: {
    type: "city",
    title: "Bratislava",
    wikidata: "Q1780", // hlavné mesto SR Bratislava – hranica mesta v OSM
    bounds: [[48.0, 16.95], [48.27, 17.25]],
    place: "v Bratislave",
    borderLabel: "Hranica mesta",
    note: "Všetky nabíjačky v Bratislave (v hraniciach mesta), aj súkromné. Dáta: OpenStreetMap, obnovované denne.",
  },
  slovensko: {
    type: "city",
    title: "Slovensko",
    wikidata: "Q214", // Slovenská republika – štátna hranica v OSM
    bounds: [[47.7, 16.8], [49.65, 22.6]],
    place: "na Slovensku",
    borderLabel: "Hranica Slovenska",
    showCity: true,
    note: "Všetky nabíjačky na Slovensku, aj súkromné. Dáta: OpenStreetMap, obnovované denne.",
  },
  praha: {
    title: "Bratislava – Praha",
    legend: "Diaľnica D2 (SK) · dálnice D2 a D1 (CZ)",
    bounds: [[48.1, 14.4], [50.1, 17.3]],
    roads: [
      // D2 z Bratislavy (Lafranconi) na sever po hranicu pri Kútoch – bez úseku na juh k Maďarsku
      ["SK", "D2", "48.14,16.85,48.80,17.25", p => p[0] >= 48.142],
      // D2 Břeclav – Brno
      ["CZ", "D2", "48.60,16.55,49.20,17.10", () => true],
      // D1 Brno – Praha (bez pokračovania z Brna na Ostravu)
      ["CZ", "D1", "49.05,14.40,50.10,16.80", p => p[1] <= 16.675],
    ],
    waypoints: [
      ["Bratislava", 48.145, 17.100], ["Bratislava-Lamač", 48.190, 17.050], ["Stupava", 48.275, 17.030],
      ["Malacky", 48.440, 17.020], ["Kúty", 48.660, 17.030], ["Břeclav", 48.760, 16.880],
      ["Hustopeče", 48.940, 16.730], ["Brno", 49.150, 16.660], ["Brno-západ", 49.170, 16.500],
      ["Velká Bíteš", 49.290, 16.220], ["Velké Meziříčí", 49.350, 16.010], ["Měřín", 49.390, 15.890],
      ["Jihlava", 49.430, 15.620], ["Humpolec", 49.540, 15.380], ["Loket", 49.650, 15.130],
      ["Soutice", 49.730, 15.050], ["Hvězdonice", 49.870, 14.800], ["Mirošovice", 49.910, 14.700],
      ["Praha", 50.030, 14.500],
    ],
    // zoznam rozdeliť podľa štátu
    byCountry: true,
  },
};

function buildQuery(r) {
  if (r.type === "city") {
    return `[out:json][timeout:120];
area["wikidata"="${r.wikidata}"]["boundary"="administrative"]->.city;
rel(pivot.city)->.b;
.b out geom;
nwr(area.city)["amenity"="charging_station"];
out center tags;`;
  }
  const areas = [...new Set(r.roads.map(x => x[0]))];
  let q = `[out:json][timeout:120];\n`;
  for (const c of areas) q += `area["ISO3166-1"="${c}"][admin_level=2]->.a${c};\n`;
  r.roads.forEach(([c, ref, bbox], i) =>
    q += `way(area.a${c})${MOTORWAY}["ref"~"(^|;)${ref}(;|$)"](${bbox})->.r${i};\n`);
  q += `(${r.roads.map((_, i) => `.r${i};`).join(" ")})->.roads;\n`;
  // každý úsek zvlášť, pred ním značka s jeho poradím (D2 je v SK aj CZ – inak by sa nedali rozlíšiť)
  r.roads.forEach((_, i) => q += `make roadset idx=${i};\nout;\n.r${i} out geom tags;\n`);
  q += `
nwr(around.roads:${SEARCH_DIST})["highway"~"^(services|rest_area)$"]->.svc;
way.svc->.sw;
.sw out geom tags;
node.svc->.sn;
.sn out tags;
rel.svc->.sr;
.sr out center tags;
nwr(around.roads:${SEARCH_DIST})["amenity"="charging_station"];
out center tags;`;
  return q;
}

// sú dáta použiteľné? (prázdna alebo chybná odpoveď Overpass sa nesmie uložiť)
function isValidData(r, d) {
  if (!d || !Array.isArray(d.elements)) return false;
  if (r.type === "city") return d.elements.some(e => e.tags?.amenity === "charging_station");
  return d.elements.some(e => e.type === "way" && e.tags?.highway === "motorway");
}

globalThis.EV_ROUTES = { ROUTES, buildQuery, OVERPASS, isValidData };
