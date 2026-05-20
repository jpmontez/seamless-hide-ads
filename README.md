# Seamless / GrubHub Ad Hider

A small userscript that removes sponsored restaurant listings from [Seamless](https://www.seamless.com) and [GrubHub](https://www.grubhub.com) — search results, homepage carousels, and featured rails — so you only see organic results.

## Install

1. Install a userscript manager:
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Edge, Safari, Firefox)
   - [Violentmonkey](https://violentmonkey.github.io/) (Chrome, Edge, Firefox)
   - [Greasemonkey](https://www.greasespot.net/) (Firefox)
2. **[Click here to install the script.](https://raw.githubusercontent.com/jpmontez/seamless-hide-ads/main/seamless-hide-ads.user.js)**

Your userscript manager will intercept the `.user.js` URL and prompt you to install. Updates are pulled from `main` automatically.

## What it hides

- Search-result cards marked with an "Ad" badge (`data-testid="sponsored-result"`).
- Homepage carousel tiles where the card root carries `"sponsored":"true"` in its `customvars` payload.
- Empty carousel sections left behind after every tile in them is hidden — including their nav arrows and headings.

## How it works

The script runs at `document-idle` and watches for both DOM mutations (lazy-loaded content, carousel slides) and SPA navigation (React Router `pushState`, `popstate`). Each pass:

1. Collects ad badges and sponsored-card roots.
2. Walks up to the card ancestor (`sponsored-result`, `featured-topic-cards`, `<li>`, or `<article>`).
3. Sets `display: none !important` on the card, then checks whether the surrounding carousel still has anything visible — if not, collapses the wrapper too.

A 250 ms debounce coalesces bursts of mutations. `@noframes` keeps the script out of nested ad iframes.

## Development

The whole thing is one file: [`seamless-hide-ads.user.js`](./seamless-hide-ads.user.js). To iterate locally, point your userscript manager at the local path (Tampermonkey: *Utilities → Import from URL → file:///...*), or paste the contents into a new script in the dashboard.

If Seamless/GrubHub change their markup and an ad slips through, the two selectors to check first are:

- `span[color="secondaryText"]` (the "Ad" badge)
- `[customvars*='"sponsored":"true"']` (the card-level sponsorship flag)

Bug reports and selector updates welcome via [issues](https://github.com/jpmontez/seamless-hide-ads/issues).

## License

[MIT](./LICENSE)
