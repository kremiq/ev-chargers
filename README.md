# Nabíjačky na diaľnici

Mapa nabíjacích staníc pre elektroautá **priamo na diaľnici** s prepínačom trasy:

- **Bratislava – Liptov** – D1 (po Važec)
- **Bratislava – Praha** – D2 (SK, Bratislava – Kúty), D2 (CZ, Břeclav – Brno), D1 (CZ, Brno – Praha)

Trasu vyberiete prepínačom v paneli alebo odkazom `#liptov` / `#praha`.

„Priamo na diaľnici“ znamená, že nabíjačka je v areáli odpočívadla alebo čerpacej stanice na diaľnici
(`highway=services` / `highway=rest_area` v OSM, do 80 m od jeho hranice), prípadne do 150 m od vozovky diaľnice,
ak areál nie je v OSM zakreslený. Nabíjačky v mestách pri zjazdoch a súkromné nabíjačky sa nezobrazujú.

Dáta (trasa aj nabíjačky) sa načítavajú živo z OpenStreetMap cez Overpass API priamo v prehliadači
a ukladajú sa v prehliadači na 12 hodín.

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
