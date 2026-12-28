# return-rights

Can this customer return it? `return-rights` looks up what the law gives a customer on an online order, country by country, and works out the last day.

It is made for support teams who answer "can I send this back?" all day, and for developers whose shops, helpdesks and chatbots have to get the answer right.

**[Open the lookup page](https://irfanakram676-cloud.github.io/return-rights/)**, pick the country and the delivery date, and copy the answer. There is nothing to install.

![The lookup page, showing until when a customer in Germany can return an order](assets/preview.svg)

## What it covers

| | Changed their mind | Faulty or not as described | Late order |
| --- | --- | --- | --- |
| European Union (27 countries) | 14 days from delivery | At least 2 years | Must arrive within 30 days |
| United Kingdom | 14 days from delivery | Full refund for 30 days, claims for up to 6 years | Must arrive within 30 days |
| Australia | No legal right | Covered, the shop cannot set a cut-off date | The date given, or a reasonable time |
| New Zealand | No legal right | Covered, the shop cannot set a cut-off date | The date agreed, or a reasonable time |
| United States | No nationwide right | Covered, how long depends on the state | Must ship within 30 days |

The 30 day limits apply when no other date was agreed or advertised. Every rule links to the law or government page it comes from and shows the day it was last checked.

**Is your country missing?** It takes one small file and no coding. See [how to add it](CONTRIBUTING.md).

## Use it in your code

```sh
npm install github:irfanakram676-cloud/return-rights
```

```js
import { check } from 'return-rights';

const answer = check({ country: 'DE', delivered: '2026-12-10', asOf: '2026-12-20' });

answer.changedMind.status;   // 'open'
answer.changedMind.lastDay;  // '2026-12-24'
answer.changedMind.daysLeft; // 4
answer.faulty.lastDay;       // '2028-12-10'
```

Leave out `asOf` to check for today. For an order that has not arrived, pass `ordered` instead of `delivered` and read `answer.late`.

| `status` | Meaning |
| --- | --- |
| `open`, `closed` | The customer is still in time, or no longer is. |
| `waiting`, `overdue` | For late orders: the shop still has time, or has run out of it. |
| `no-right` | The law gives nothing here. The shop's own policy decides. |
| `no-fixed-end` | There is a right, but no set number of days. `limit` says what applies. |
| `needs-date` | Pass a date to get the last day. |

Not using JavaScript? The rules are plain JSON files in [`data`](data), so any language can read them.

## Use it on the command line

```sh
npx github:irfanakram676-cloud/return-rights UK --delivered 2026-12-10
```

Add `--json` for the full result, or run it with `--list` to see every country.

## What it does not do

- It covers goods a person buys online from a business. Services, downloads, private sales and sales between businesses often follow other rules.
- Where the law moves a last day at the weekend to Monday, it does too. It does not know public holidays.
- Some EU countries and US states give customers more than is shown here.
- It is general information, not legal advice.

## Licence

[MIT](LICENSE). The page uses the Archivo typeface, which has its own open licence, through jsDelivr.
