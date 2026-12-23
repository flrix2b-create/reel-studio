# Insights data

`insights.json` is created locally by `scripts/insights.mjs import` and is gitignored. It holds only the metrics you export yourself.

## CSV format

```csv
slug,title,postedAt,views,likes,comments,saves,shares
save-an-hour,Save an hour every week,2026-12-24,1200,40,4,30,12
```

- Required columns: `slug`, `title`, `views`, `saves`, `shares`
- Optional columns: `postedAt`, `likes`, `comments`
- Header names are case-insensitive. Commas in titles must be inside quotes.
- Missing numeric cells count as zero. Do not invent numbers to fill gaps.

## Commands

```sh
node scripts/insights.mjs import path/to/export.csv
node scripts/insights.mjs report
node scripts/insights.mjs report --out reports/weekly-2026-12-24.md
```

The report ranks posts by `saves + shares`, the strongest signals that a reel was worth keeping, and shows total views and saves + shares per 1,000 views. It makes no network request and does not pull from Instagram or Postiz automatically.
