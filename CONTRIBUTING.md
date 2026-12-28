# Contributing

The most useful thing you can add is the country you know. It is one small file, and you can do the whole thing on the GitHub website without installing anything.

Not comfortable with files? [Open an issue](../../issues/new/choose) with the rules and a link to an official page, and someone will add it for you.

## Add a country

1. Find an official source: the law itself, a government page or the consumer protection authority. Any language is fine. Blogs, shops and law firm adverts are not enough on their own.
2. In the `data` folder, choose **Add file**, then **Create new file**. Name it with the country code in lower case, such as `no.json` for Norway.
3. Copy the example below and fill it in.
4. Open `data/index.json` and add your country in alphabetical order, such as `"NO": "no",`.
5. Open a pull request. The checks run by themselves and say what is missing.

```json
{
  "name": "Country name",
  "countries": ["XX"],
  "reviewed": "2026-12-28",
  "changedMind": {
    "right": true,
    "days": 14,
    "summary": "Online shoppers can cancel for any reason within 14 days of delivery.",
    "notes": ["Who pays the return postage, how fast the refund must come, and so on."],
    "notCovered": ["custom-made items"],
    "sources": [{ "title": "Name of the page", "url": "https://..." }]
  },
  "faulty": {
    "right": true,
    "years": 2,
    "summary": "A faulty item is covered for 2 years from delivery.",
    "notes": [],
    "sources": [{ "title": "Name of the page", "url": "https://..." }]
  },
  "late": {
    "right": true,
    "days": 30,
    "action": "deliver",
    "summary": "Unless another date was agreed, the shop must deliver within 30 days of the order.",
    "notes": [],
    "sources": [{ "title": "Name of the page", "url": "https://..." }]
  }
}
```

### What each field means

| Field | Meaning |
| --- | --- |
| `reviewed` | The day you read the sources, as `YYYY-MM-DD`. |
| `right` | `false` when the law gives no right. That is a useful answer, so please add it. |
| `days` or `years` | How long the right lasts. For `changedMind` and `faulty` it counts from delivery, for `late` from the order. |
| `limit` | Use this instead of `days` or `years` when the law sets no fixed time. Look at `data/au.json` for an example. |
| `minimum` | `true` when the period is the least a customer gets and other rules can add more. |
| `movesToWeekday` | `true` when a last day on a Saturday or Sunday moves to Monday. |
| `fullRefundDays` | Days in which a faulty item can be sent back for a full refund, before repairs come into it. |
| `action` | For `late`: `deliver` when the parcel must arrive in time, `ship` when it only has to be sent. |

### Writing the text

- Write for a support agent who has 20 seconds. Short sentences, plain words.
- Use your own words. Do not copy sentences from the source.
- Only write what the source says. If something is unclear, leave it out and mention it in the pull request.

## Correct a rule

Laws change. If a rule is wrong or out of date, edit the country's file, update `reviewed` and link the source in your pull request.

## Work on the code

You need Node 20 or newer. There is nothing to install.

```sh
npm test                    # run every check
npm run index               # rebuild data/index.json
python3 -m http.server      # then open http://localhost:8000 to see the page
```

`src/core.js` does the date work and `src/text.js` turns results into words. Neither depends on Node or a browser, so please keep it that way.
