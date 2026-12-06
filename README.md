# Nabíjačky na diaľnici

Mapa nabíjacích staníc pre elektroautá **priamo na diaľnici** s prepínačom trasy:

- **Bratislava – Košice** – D1 (po Košice-Budimír)
- **Bratislava** – všetky nabíjačky v meste (aj mimo diaľnice), rozlíšené podľa výkonu
- **Slovensko** – všetky nabíjačky na Slovensku, rozlíšené podľa výkonu
- **Bratislava – Praha** – D2 (SK, Bratislava – Kúty), D2 (CZ, Břeclav – Brno), D1 (CZ, Brno – Praha)

Trasu vyberiete prepínačom v paneli alebo odkazom `#kosice` / `#praha` / `#bratislava` / `#slovensko`.

„Priamo na diaľnici“ znamená, že nabíjačka je v areáli odpočívadla alebo čerpacej stanice na diaľnici
(`highway=services` / `highway=rest_area` v OSM, do 80 m od jeho hranice). Samotná blízkosť vozovky nestačí –
D1 vedie v Bratislave cez mesto. Nabíjačky v mestách pri zjazdoch a súkromné nabíjačky sa nezobrazujú.

## Dáta

Aby stránka nečakala 10–30 s na Overpass API, dáta sa sťahujú vopred:

- `scripts/fetch-data.mjs` stiahne trasy a nabíjačky z OpenStreetMap (Overpass API), zmenší ich
  a uloží do `public/data/<trasa>.json` (kosice, praha, bratislava, slovensko).
- GitHub Action `.github/workflows/refresh-data.yml` ho spúšťa **denne o 3:17 UTC** (a ručne cez *Run workflow*)
  a pri zmene dát ich commitne do `main` – Cloudflare potom web automaticky nasadí.
- Stránka načíta `data/<trasa>.json` hneď. Ak súbor chýba alebo je chybný, použije poslednú živú odpoveď
  uloženú v prehliadači (12 h) a až potom sa pýta Overpass API živo.

Definície trás (cesty, úseky, orientačné body) sú v `public/routes.js` – používa ich stránka aj skript.

Ručné obnovenie dát lokálne:

```bash
node scripts/fetch-data.mjs
```

Statický web nasadený na Cloudflare Workers: súbory z `public/`, konfigurácia `wrangler.jsonc` (Worker `ev-chargers`).

## Verzia a automatické obnovenie

Verzia je v `public/version.json` a v `<meta name="app-version">` stránky.
`public/app-version.js` ju zobrazí vľavo dole a každú minútu (aj pri návrate na kartu) kontroluje
`version.json` na serveri. Keď je tam iná verzia, stránka sa sama obnoví.

Pred každým vydaním zvýšte verziu:

```bash
scripts/bump-version.sh          # 1.0.0 -> 1.0.1
scripts/bump-version.sh 1.1.0    # konkrétna verzia
```
