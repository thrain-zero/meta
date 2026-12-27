# META

**Matrix of Eternally Transcendent Algorithms**

[Open META](https://thrain-zero.github.io/meta/)

A cleaner, faster front end for [Genshin Optimizer](https://github.com/frzyc/genshin-optimizer). It finds the strongest artifact builds from the inventory you already own. The damage formulas, game data and build solver are the original project's work, apart from the version 7.3 additions listed below; the interface around them is new.

META is an unofficial fan project. It is not affiliated with or endorsed by HoYoverse or the Genshin Optimizer project. Game artwork, names and text belong to HoYoverse.

## Run it from source

You need [Node.js](https://nodejs.org) 22 or newer. Yarn is included, so there is nothing else to install:

```
node .yarn/releases/yarn-3.4.1.cjs install
node .yarn/releases/yarn-3.4.1.cjs dev
```

| Command | What it does |
| --- | --- |
| `dev` | Runs the site locally and reloads as you edit |
| `build` | Builds the finished site into `dist/apps/frontend` |
| `test` | Runs every unit test |
| `typecheck` | Checks the types |
| `format` | Formats and lints the code |

## Put it online

The build is a folder of static files, so any static host works. To use GitHub Pages, push this folder to a repository with a `main` branch, then choose **Settings > Pages > Source > GitHub Actions**. The included workflow does the rest.

## Where things are

| Path | Contents |
| --- | --- |
| `apps/frontend/src/app` | Shell, navigation, search, Home, Optimize and Help |
| `apps/frontend/src/app/brand.ts` | The site's name. Also change it in `apps/frontend/index.html`, `apps/frontend/public/site.webmanifest` and the `pageTitle` entries of `ui.json` |
| `libs/gi/page-*` | One folder per page |
| `apps/frontend/src/app/pages/meta-idle.mp4` | META's loop on the homepage: the picture on top, its outline in white below. `cutout.ts` joins them. Rendered with skowt.cc's viewer |
| `libs/common/svgicons/src/icons` | Interface icons, from [Phosphor Icons](https://phosphoricons.com) (MIT) |
| `libs/gi/good/src/enka` | Turns a player profile into inventory data |
| `relay` | The small Cloudflare Worker behind Import from UID, with its setup guide |
| `libs/gi/ui` | Shared components |
| `libs/common/ui/src/theme` | Colours, type and spacing |
| `libs/gi/localization/assets/locales/en/shell.json` | Text of the redesigned screens |
| `libs/gi/sheets`, `libs/gi/wr`, `libs/gi/solver` | Formulas, calculation engine and solver, from the original project |

## Adding characters after a game update

New characters, weapons and artifact sets usually come from the original project. After they publish an update, copy the matching files from its `libs/gi` folder (`consts`, `stats`, `sheets`, `assets`, `dm-localization` and `localization`) and rebuild. Pictures here are stored as `.webp`, so convert new `.png` files and update their imports.

The version 7.3 additions (Anastasya, Danica, Silverdawn, Torrents of Spring, Blazing Lionfang, Epochal Advent and Empyrean Sojourn) were written for META before the original project had them. `libs/gi/ui/src/tests/release73.test.ts` checks them against numbers worked out separately from the game's own tables.

Based on Genshin Optimizer 10.40.0 (commit 5ef2a363).

## Import from UID

Reads the characters a player shows on their in-game profile through [Enka.Network](https://enka.network). It needs the relay in [`relay`](relay/README.md) to work in one step. New characters, weapons and sets are recognised once their ids are in `libs/gi/dm/src/mapping`.

## Video scanner

Reads artifacts and weapons from a screen recording of the bag, in the browser, without uploading anything. The code is in [`libs/gi/page-scanner`](libs/gi/page-scanner/README.md). It opens videos with [Mediabunny](https://mediabunny.dev) (MPL-2.0) and reads text with [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0).

## License

MIT. Copyright (c) 2020-present frzyc and the Genshin Optimizer contributors. See [LICENSE](LICENSE).
