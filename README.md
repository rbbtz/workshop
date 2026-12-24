# Workshop

**Four small machines. Each one takes a craft or a job with a hidden rule in it, lets you push on it and tells you what happens.**

[Open the live page](https://rbbtz.github.io/workshop/)

[![Test and publish](https://github.com/rbbtz/workshop/actions/workflows/deploy.yml/badge.svg)](https://github.com/rbbtz/workshop/actions/workflows/deploy.yml)

![The word Workshop above four color blocks, each with one flat shape](public/screenshot.png)

The Bauhaus taught in workshops: weaving, printing, metal, stage. Students learned a rule by making something with it. These four pages work the same way.

| Tool                                                        | The question                          | The hidden rule                                                                                 |
| ----------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [Loom](https://rbbtz.github.io/workshop/loom.html)          | Would this cloth hold together?       | A pattern can look woven and still come off the loom in separate layers                         |
| [Print Shop](https://rbbtz.github.io/workshop/poster.html)  | How far away can this poster be read? | Reading distance depends on the height of the letters, so a longer title costs you distance     |
| [Small Slice](https://rbbtz.github.io/workshop/fees.html)   | What does a 1% fund fee cost?         | The fee is charged on the whole balance every year, so over 30 years it takes 17% in the sample |
| [Full Clinic](https://rbbtz.github.io/workshop/clinic.html) | How many patients should we book?     | Booking exactly full wastes slots, and booking too many makes sick people wait                  |

The sample numbers are invented. Nothing here is financial or medical advice.

---

## Who it is for

- **Loom:** a weaver or textile student who wants to test a draft before spending a day threading a loom.
- **Print Shop:** someone at a school, library or gallery who makes the event poster and has no designer.
- **Small Slice:** a person choosing between two funds who sees "1%" and thinks it is small.
- **Full Clinic:** an operations lead who sets the booking rule and has to defend it to doctors.

## Decisions worth explaining

- **The answer is the headline.** Every tool states its result in a sentence and rewrites it as you move the inputs.
- **The loom checks the whole cloth, not only long threads.** A cloth is one piece only if you can get from any thread to any other by following which thread lies on top. The sample called Two layers has short skips everywhere and still separates.
- **The loom saves a WIF file.** That is the format weaving programs and computer-driven looms already read, so the work does not stop at a picture.
- **The poster file carries its typeface.** An SVG that depends on an installed font changes shape on the printer's computer.
- **The discs are drawn by area.** A disc with twice the money has twice the area. Drawing by width would exaggerate growth.
- **The clinic sets one number for the whole day.** Some systems double book the specific patients they expect to miss. That puts the longest waits on people who already face the most barriers, so this tool does not offer it.

## How the design works

Each tool gets one ground color, one typeface and a few flat shapes. The shapes carry the data: a thread, a slice, a chair. Color has one job per page. Red marks money lost on Small Slice, and yellow marks people waiting on Full Clinic.

## How it works

1. [`src/loom-math.ts`](src/loom-math.ts) finds the longest skips and tests whether the cloth holds together. The test follows C. R. J. Clapham, "When a fabric hangs together" (1980).
2. [`src/poster-math.ts`](src/poster-math.ts) lays out the sheet in millimeters, finds the largest title that fits and measures contrast and reading distance.
3. [`src/fees-math.ts`](src/fees-math.ts) grows the balance month by month and finds how much longer the costly fund needs.
4. [`src/clinic-math.ts`](src/clinic-math.ts) works out the exact chance of every turnout, then tries every booking level.

The tests check the fee math against a month by month ledger, the clinic math against 10,000 simulated days, and every poster layout in every palette for words that leave the sheet.

## Limits

- The loom ignores yarn thickness, and advice on snagging is a rule of thumb.
- Reading distance assumes good light and good eyesight.
- Growth is steady in Small Slice. Real markets are not, and inflation and taxes are left out.
- Full Clinic treats every patient as equally likely to come and every visit as the same length.
- None of this has been tested with users yet.

## Built with

| Part                            | Tool                                                                  |
| ------------------------------- | --------------------------------------------------------------------- |
| Interface                       | React 19 and TypeScript                                               |
| Checks on shared links          | Zod                                                                   |
| Build                           | Vite 8, one page per tool                                             |
| Unit tests                      | Vitest                                                                |
| Browser and accessibility tests | Playwright and axe                                                    |
| Code style                      | Biome                                                                 |
| Publishing                      | GitHub Actions, which releases the pages only after every test passes |

## Run it

Needs Node 22 or later.

```
npm install
npm run dev
```

```
npm run lint
npm test
npm run build
npm run e2e
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. More of my projects are on [my GitHub profile](https://github.com/rbbtz).

MIT License.
