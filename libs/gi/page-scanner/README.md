# Video scanner

Reads the artifacts in a recording of the in-game bag (`/scanner`). Weapons in it are skipped. Everything runs in the browser.

The steps are `Choose.tsx` with `Names.tsx` (what the player calls the Traveler and the Wanderer), `LineUp.tsx` (is the frame on the card?), `Running.tsx` and `Results.tsx`, with `Questions.tsx` for the cards that could not be read for certain and `Missing.tsx` for the items the video skipped.

`Shot.tsx` is the small window behind "Add artifact" on the Lite page. It reads a single artifact from a screenshot, with the same frame (`LineUp.tsx`), reader and form (`Questions.tsx`).

| File | What it does |
| --- | --- |
| `scan/frames.ts` | Decodes the video with [Mediabunny](https://mediabunny.dev), or plays it when that is not possible |
| `scan/preview.ts` | Shows single pictures of the video and puts the frame on the card |
| `scan/card.ts` | Finds the item card in the picture and its lines of text. Colors are ranges, because recorders change them |
| `scan/highlight.ts` | Finds the picked tile, to tell identical copies of an item apart |
| `scan/scan.ts` | Follows the card through the video, picture by picture. A card that shows in a single picture counts |
| `scan/collect.ts` | Turns the cards into items: counts identical copies by the picked tile and the pace, and notes where tiles were skipped |
| `scan/merge.ts` | Adds a short extra clip to a result, matching items by their neighbors so nothing is counted twice |
| `scan/ocr.ts` | Reads the text with Tesseract and the game font model in `apps/frontend/assets` |
| `scan/custom.ts` | Matches the names the player gave, and guesses the rest |
| `scan/single.ts` | Adds the artifact of a screenshot, or updates the one that is there already |
| `scan/item.ts`, `scan/names.ts` | Match the text with the game data, and flag what is uncertain |

It needs the game's text in English.
