# Running cost, 2026-12-23

Question: what does Pulang cost to run each month, and what is left for rescue animals? Run `python cost.py` (needs numpy). Output is in `results.txt`. It replaces the assumed RM5 to RM50 running cost in the [funding forecast](../funding-forecast-2026-12-22/README.md) with published prices.

| All users together | Hosting and database per 1,000 users | Model | Left for care per 1,000 users: low / middle / high |
| --- | --- | --- | --- |
| 1,000 | RM107 | RM0 | RM7 / RM60 / RM124 |
| 10,000 | RM16 | RM0 | RM98 / RM151 / RM215 |
| 100,000 | RM15 | RM0 | RM100 / RM153 / RM217 |

**Why the first line is so costly:** hosting has a fixed fee of US$20 a month, however few people visit. The middle forecast covers its costs from about 590 users. **Why the model costs nothing:** it runs on the visitor's own device, so there is no model server. The price of that is a 29 MB download, which is counted here.

| Input | Value | Kind |
| --- | --- | --- |
| Website | US$20 a month, 1 TB of data included, then US$0.16 a GB from Singapore | [Published](https://vercel.com/docs/plans/pro-plan), [Singapore prices](https://vercel.com/docs/pricing/regional-pricing/sin1) |
| Database | US$0.106 a compute hour, US$0.35 a GB, sleeps after 5 minutes | [Published](https://neon.com/pricing) |
| Bank payment | RM1.25 each | Billplz Basic, read in a [competitor's comparison](https://hitpayapp.com/my/hitpay-vs-billplz) |
| First visit | 29 MB | Measured on the live site |
| Visits | 3 a user each month, 4 server calls each, and every user downloads the model again every month | Assumed. The last one is the worst case |
| US$1 | RM4.176 | Rate on 23 December 2026 |

Not included: wages, support, tax, a sender for sign-in emails, card payments, or a fee for running the platform. No load test has been run.
