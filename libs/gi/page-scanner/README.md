# Video scanner

Reads artifacts and weapons from a recording of the in-game bag. Everything runs in the browser.

| File | What it does |
| --- | --- |
| `scan/frames.ts` | Decodes the video with [Mediabunny](https://mediabunny.dev), or plays it when that is not possible |
| `scan/card.ts` | Finds the item card in the picture and its lines of text |
| `scan/highlight.ts` | Finds the picked tile, to tell identical copies of a weapon apart |
| `scan/scan.ts` | Follows the card through the video and collects every item once |
| `scan/ocr.ts` | Reads the text with Tesseract and the game font model in `apps/frontend/assets` |
| `scan/item.ts`, `scan/names.ts` | Match the text with the game data, and flag what is uncertain |

It needs the game's text in English.
