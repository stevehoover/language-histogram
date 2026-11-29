# Language histogram

Introduction dates of general-purpose programming languages and general-purpose hardware description languages
(HDLs) that gained appreciable adoption, 1950–2024, in 5-year bins.

**[View the interactive chart](https://stevehoover.github.io/language-histogram/)**, with hover notes, links to
sources, dark mode and a table view. Inclusion criteria and caveats are in its footnote.

![Histogram of language introductions](timeline.png)

## Data

[`languages.tsv`](languages.tsv) has one row per language, with year, adoption (high/medium/low, a judgment call), a
note on disputed dates, and a source. Gathered 2026-11-29.

## Rebuilding

```bash
node build.js   # languages.tsv -> index.html (served by GitHub Pages from main)
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=1520,700 \
  --screenshot=timeline.png "file://$PWD/index.html"
```
