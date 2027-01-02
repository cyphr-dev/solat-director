# Solat Director

Arrange your surahs for each rakaat, then follow the whole solat in large, clear pages on a TV, monitor, tablet, laptop or phone.

**Open it at [solatdirector.cyphr.my](https://solatdirector.cyphr.my).** It's free, with no ads and no account.

![The home page at Maghrib: the day's hadith over a photo of Masjid al-Haram, the time, and the six solat times of Kuala Lumpur](docs/home.jpg)

## How it began

Solat Director began with Kamarudin Bin Kamilin. He believed that everyone should be able to fully understand what they read in solat, and that a little help could go a long way.

His child, 'Arif Akmal Bin Kamarudin, built this app to carry that belief forward.

## What it does

| Arrange the surahs | Follow the solat |
| --- | --- |
| ![The plan page for Maghrib, with Ad-Duhaa in rakaat 1, Al-Ikhlas in rakaat 2 and Al-Fatihah only in rakaat 3](docs/plan.jpg) | ![The solat screen in rakaat 1 of 3, showing Ad-Duhaa in Arabic with its transliteration and meaning](docs/solat.jpg) |

- A rakaat counter and a drawing of the position, always in sight.

- Every reading from takbir to salam, with transliteration and meaning. Show all of it, or only your surahs.
- Make your own solat, with its name, rakaat, surahs and readings, and save as many as you like.
- Plan several solat in a row, such as Terawih with Witir, each with its own surahs.
- Moves with a slide remote, TV remote or other D-pad, game controller, mouse, keyboard, touch, large on-screen buttons, a page timer, or your own movements through the camera.
- Surah meanings in 73 languages, menus in 11.
- Light, dark and pure dark, high contrast, text scaling, a turned screen for tall displays, and screen reader support.
- Official JAKIM solat times for all 69 zones of Malaysia, built into the app, and times worked out on the device for everywhere else. No solat times service is ever contacted.
- Installs as an app from the browser, and works offline after the first visit. A translation, the movement tracker and a masjid photo are each saved the first time they're used.
- No server to run. Plans and settings stay in the browser, and camera pictures never leave the device.

<img src="docs/solat-upright.jpg" width="280" alt="The same page of the solat on an upright screen, with the reading on top and the rakaat counter below">

## Moving through a solat

| With | Next | Back |
| --- | --- | --- |
| Slide remote | Forward (Page Down) | Back (Page Up) |
| Keyboard or TV remote | Right arrow, Enter or Space | Left arrow or Backspace |
| Mouse | Click | Right-click |
| Touch | Swipe left, or tap the reading | Swipe right, or tap its left edge |

Following your movements with the camera is still experimental. Put the camera in front of you, 2 to 3 metres away, try it under Settings first, and keep a remote nearby.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or later.

```sh
npm install
npm run setup   # fetches the translations and the movement tracker, about 120 MB
npm run dev
```

With `npm run dev`, `?hadith=muslim-802` at the end of the address shows that hadith on the home page, whatever the day.

`npm run build` writes the finished site to `dist/`. Any static host can serve it over HTTPS, which browsers require for the camera and for installing the app. The `Dockerfile` builds the site and serves it on `$PORT`.

It's made with React, TypeScript, Vite, Tailwind CSS and shadcn/ui. MediaPipe follows movements, and Adhan works out solat times.

### Waiting for a check

The Arabic niat, Jumaat, Aidilfitri, Aidiladha, Jenazah and the other extra kinds of solat are in the code but not on the live site, until an ustaz has checked them. They show with `npm run dev` only. The switch is `CHECKED` in `src/lib/solat.ts`.

## Change it

To publish your own copy, change the addresses in `index.html`, which point to solatdirector.cyphr.my, and read the terms under [Sources and credits](#sources-and-credits).

| To change | Edit |
| --- | --- |
| Menu words | `src/i18n/*.json`, one file a language |
| Solat types and the surahs each starts with | `src/lib/solat.ts` |
| Masjid photos on the home page | `tools/photos.py`, which makes the sizes, and `src/lib/photos.ts` |
| Arabic niat | `src/data/niat.json` |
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

The official times cover 2027. When e-Solat has the next year, change `YEAR` and `COMMIT` in `tools/zones.mjs`, run it and then `tools/zone_map.py`, and check whether any zone changed. Until then, other years use a calculation fitted to each zone, almost always within a minute of the table.

The Arabic of the solat readings is never typed by hand. `tools/build_data.py` cuts it out of published sources and stops if a source doesn't match. The niat are separate, with their sources in `src/data/niat.json`. Those for Witir of one and two rakaat were published in Latin letters only, so their Arabic was written out for this app.

## Sources and credits

The app lists every source, translator and tool under Behind the scenes.

- Quran text and most translations: [quran-api](https://github.com/fawazahmed0/quran-api), which collects them from [Tanzil](https://tanzil.net), [QuranEnc](https://quranenc.com) and other publishers.
- Home page hadith: [HadeethEnc](https://hadeethenc.com), whole and unchanged. Its terms allow republishing with the source and version named, so `src/data/hadith.json` holds them.
- Arabic of the solat readings: [hadith-api](https://github.com/fawazahmed0/hadith-api). Transliteration: [quran-json](https://github.com/risan/quran-json) (CC BY 4.0).
- Solat times of Malaysia: [JAKIM e-Solat](https://www.e-solat.gov.my), through [api-waktusolat-x](https://github.com/mptwaktusolat/api-waktusolat-x). Zone outlines: [jakim.geojson](https://github.com/mptwaktusolat/jakim.geojson), CC BY-SA 4.0, so `src/data/zone-map.json` is under that licence too. It is made simpler here, and Sarawak is redrawn for the zones of 2027.
- Masjid photos: Wikimedia Commons, each under its own licence, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) or [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `src/lib/photos.ts` names every photographer. They are cropped, made smaller and tinted here. The one pictured above is [Masjid al-Haram](https://commons.wikimedia.org/wiki/File:Masjid_al-Haram_2022.jpg) by مريم محمد الغلبان (CC0).
- Places: [GeoNames](https://www.geonames.org) (CC BY 4.0) and [city-timezones](https://github.com/kevinroberts/city-timezones) (MIT).
- The translations belong to their translators and publishers. The surah translations aren't stored in this repository, and the setup step fetches them. Tanzil offers them for non-commercial use, and QuranEnc asks for its text to stay unchanged and credited. Keep to those terms if you publish your own copy.
- Meanings of the readings other than surahs were written by AI and still need checking by people who know each language.

## Licence

The code is under the [MIT licence](LICENSE): use it, change it and share it, and keep the copyright notice. The Quran text, translations, hadith, masjid photos, places and zone outlines aren't covered by it. They keep their own terms, listed above.

Built with love by [cyphrlabs](https://cyphr.my), with help from Claude, by Anthropic.
