# Solat Director

Arrange your surahs for each rakaat, then follow the whole solat in large, clear pages on a TV, monitor, tablet or laptop.

- Every reading from takbir to salam, with transliteration and meaning. Show all of it, or only your surahs.
- Make your own solat, with its name, rakaat, surahs and readings, and save as many as you like.
- Plan several solat in a row, such as Terawih with Witir, each with its own surahs.
- Moves with a slide remote, TV remote or other D-pad, game controller, mouse, keyboard, large on-screen buttons, or your own movements through the camera.
- Surah meanings in 73 languages, menus in 11.
- Light, dark and pure dark, high contrast, text scaling, a turned screen for tall displays, and screen reader support.
- Official JAKIM solat times for all 69 zones of Malaysia, built into the app, and times worked out on the device for everywhere else. No solat times service is ever contacted.
- No account, no server to run, no ads. Plans and settings stay in the browser, and camera pictures never leave the device.

## Run it

```sh
npm install
npm run setup   # fetches the translations and the movement tracker, about 125 MB
npm run dev
```

With `npm run dev`, `?hadith=muslim-802` at the end of the address shows that hadith on the home page, whatever the day.

`npm run build` writes the finished site to `dist/`. Any static host can serve it over HTTPS, which browsers require for the camera and for installing the app. The `Dockerfile` builds the site and serves it on `$PORT`.

## Change it

| To change | Edit |
| --- | --- |
| Menu words | `src/i18n/*.json`, one file a language |
| Solat types and the surahs each starts with | `src/lib/solat.ts` |
| Masjid outlines | `tools/masjids.py`, which writes `src/data/masjids.json` |
| Sky colours for each solat | `src/index.css` |
| App icon and the picture for shared links | `tools/icon.py`, which writes them to `public/` |
| Title, description and address for shared links | `index.html` |
| Calculation methods for solat times | `src/lib/times.ts` |
| Official times of Malaysia, once a year | `tools/zones.mjs`, which writes `src/data/zones.json` |
| Which JAKIM zone a place is in | `tools/zone_map.py`, which writes `src/data/zone-map.json` |
| Places in the location search | `tools/places.mjs` and `tools/areas.json`, which write `src/data/cities.json` and `src/data/guess.json` |
| The Behind the scenes window | `src/components/About.tsx`, `src/data/about.json` |
| Hadith on the home page | `tools/hadith.mjs`, which writes `src/data/hadith.json` |
| Meanings of the readings other than surahs | `tools/meanings.py`, then `tools/build_data.py` |
| Which translation a language uses | `tools/editions.json` and `src/data/languages.json` |

The official times cover 2027. When e-Solat has the next year, run `tools/zones.mjs` for it, and check whether any zone changed. Until then, other years use a calculation fitted to each zone, almost always within a minute of the table.

Arabic text is never typed by hand. `tools/build_data.py` cuts it out of published sources and stops if a source doesn't match.

## Sources and credits

The app lists every source, translator and tool under Behind the scenes.

- Quran text and most translations: [quran-api](https://github.com/fawazahmed0/quran-api), which collects them from [Tanzil](https://tanzil.net), [QuranEnc](https://quranenc.com) and other publishers.
- Home page hadith: [HadeethEnc](https://hadeethenc.com), whole and unchanged. Its terms allow republishing with the source and version named, so `src/data/hadith.json` holds them.
- Arabic of the solat readings: [hadith-api](https://github.com/fawazahmed0/hadith-api). Transliteration: [quran-json](https://github.com/risan/quran-json) (CC BY 4.0).
- Solat times of Malaysia: [JAKIM e-Solat](https://www.e-solat.gov.my), through [api-waktusolat-x](https://github.com/mptwaktusolat/api-waktusolat-x). Zone outlines: [jakim.geojson](https://github.com/mptwaktusolat/jakim.geojson), CC BY-SA 4.0, so `src/data/zone-map.json` is under that licence too. It is made simpler here, and Sarawak is redrawn for the zones of 2027.
- Places: [GeoNames](https://www.geonames.org) (CC BY 4.0) and [city-timezones](https://github.com/kevinroberts/city-timezones) (MIT).
- The translations belong to their translators and publishers. The surah translations aren't stored in this repository, and the setup step fetches them. Tanzil offers them for non-commercial use, and QuranEnc asks for its text to stay unchanged and credited. Keep to those terms if you publish your own copy.
- Meanings of the readings other than surahs were written by AI and still need checking by people who know each language.

Built with love by [cyphrlabs](https://cyphr.my), with help from Claude, by Anthropic.
