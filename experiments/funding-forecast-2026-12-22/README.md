# Funding forecast, 2026-12-22

> The running cost below was an assumption. It is replaced by published prices in [running cost](../operating-cost-2026-12-23/README.md), which leaves less with few users.

Question: how much could Pulang raise per 1,000 monthly users? This is a forecast from published figures, not a test with
real owners. Run `python forecast.py` (needs numpy). Output is in `results.txt`.

| Input | Range used | Source |
| --- | --- | --- |
| Paying share | 0.5% to 2.6%, most likely 1.4% | [RevenueCat 2026](https://www.revenuecat.com/state-of-subscription-apps): 1.4% median in India and Southeast Asia, 2.6% in North America |
| Price | RM7 to RM12, most likely RM10 | HomeAgain's US lost-pet membership, about $20 to $25 a year (second-hand; its own page showed no price). Two Malaysian animal groups ask supporters for RM10 a month |
| Pets lost | 1 to 3.5 a month | US estimate of one in seven over five years |
| Reunions, gifts, running cost | see script | My assumptions |

Yearly retention: 71% for monthly donors and 24% for new one-time donors
([M+R 2026 summary](https://www.truesense.com/blog/what-the-2026-mr-benchmarks-reveal-about-nonprofit-fundraising)), and 28% for free-to-start apps (RevenueCat).
Pulang would fall somewhere between an app and a monthly donation.

Limits: the paying share is measured on app installs and applied here to monthly users. The ranges are choices, so the
10% to 90% band understates the real uncertainty.

## Sponsors, added 2026-12-22

Priced from three published Facebook costs per 1,000 views in Malaysia (US$1.80, 3.42 and 5.39; read from search summaries).
Alert views per user and the share of alerts with a sponsor are assumptions. Result: about RM13 per 1,000 users a month.
