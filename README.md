# Catch Your Homie

Pixelová GPS hra do mobilu. Kolem tebe se náhodně objevují smolaři, kterým nevyšel velký sen. Dojdi za nimi, splň malý quest a naplň album.

**Hrát:** https://mikimikulas.github.io/catch-your-homie/

- 40 postav v `cast.js`. Všechny jsou smyšlené a hra nic nefotí.
- Questy: kvíz z lore, rozhovor, dárek a postřeh. Legendární postavy chtějí tři po sobě.
- Vlastní postavu si hráč složí v Profilu.
- Hráči můžou z připravených dílů a vět vytvořit postavu pro ostatní. Od deseti takových postav se smolaři přestanou objevovat.
- Bez účtu je všechno jen v prohlížeči. S účtem se profil a album ukládají do Supabase (`supabase/schema.sql`), poloha nikdy. Mapové podklady se stahují z OpenStreetMap a knihovna Leaflet z unpkg.
- Testy: `npm test`
