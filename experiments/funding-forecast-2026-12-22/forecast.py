"""Monthly funding per 1,000 active users. Every range is an input we chose; see README.md for sources."""
import numpy as np
rng = np.random.default_rng(0); n = 200_000
tri = lambda lo, mid, hi: rng.triangular(lo, mid, hi, n)
x = {
    "paying share": tri(.005, .014, .026),        # RevenueCat 2026: 1.4% India/SEA median, 2.6% North America median
    "price (RM/month)": tri(7, 10, 12),           # HomeAgain about RM7-9; Malaysian groups ask RM10
    "pets lost per 1,000 a month": tri(1, 2.4, 3.5),  # US: one in seven over five years
    "share reunited through us": tri(.02, .10, .30),  # assumption
    "thank-you gift (RM)": tri(20, 60, 200),      # assumption, below advertised rewards
    "running cost (RM)": tri(5, 25, 50),          # assumption until measured
}
pay, price, lost, reun, gift, run = x.values()
members, gifts = 1000 * pay * price, lost * reun * gift
fees = 1000 * pay + lost * reun                   # RM1 per payment
net = members + gifts - fees - run
q = lambda a: " / ".join(f"RM{v:,.0f}" for v in np.quantile(a, [.1, .5, .9]))
for k, v in dict(memberships=members, gifts=gifts, fees=fees, running=run, net=net).items(): print(f"{k:12s} 10% / 50% / 90%: {q(v)}")
print(f"chance the month loses money: {np.mean(net < 0):.1%}")
print(f"users needed for one RM2,200 surgery a month (median): {2200 / np.median(net) * 1000:,.0f}")
rank = lambda a: a.argsort().argsort()
print("what moves the result most (rank correlation with net):")
for k, v in sorted(x.items(), key=lambda t: -abs(np.corrcoef(rank(t[1]), rank(net))[0, 1])): print(f"  {k:30s} {np.corrcoef(rank(v), rank(net))[0, 1]:+.2f}")
for name, keep in [("one-time donors", .24), ("subscription apps", .28), ("monthly donors", .71)]:
    print(f"still paying after 12 months, {name}: {keep:.0%}")

# Local sponsors, added 2026-12-22. Kept separate so the figures above stay the same.
views = tri(1000, 3000, 8000)                     # alert views per 1,000 users a month: assumption
cpm = tri(1.80, 3.42, 5.39) * 4.187               # Facebook price per 1,000 views in Malaysia, three published figures; USD to MYR on the day
filled = tri(.05, .20, .50)                       # share of alerts with a sponsor: assumption
sponsor = views / 1000 * cpm * filled
print(f"sponsors     10% / 50% / 90%: {q(sponsor)}")
print(f"net with sponsors             {q(net + sponsor)}")
