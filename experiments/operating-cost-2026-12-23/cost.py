"""Monthly cost of running Pulang, from published prices and measured file sizes, next to the funds it is forecast to raise.

python cost.py            (needs numpy; see README.md for sources and assumptions)
"""
import contextlib, io, pathlib, runpy
import numpy as np
MYR = 4.176            # one US dollar, 23 December 2026
PLAN, FREE_GB, EXTRA_GB = 20, 1000, .16      # Vercel Pro: monthly fee, data included, price per extra GB from Singapore
CPU, MEMORY = .16, .0133                     # Vercel functions in Singapore: active processor hour, GB of memory for an hour
DB_HOUR, DB_GB, SMALLEST, SLEEP = .106, .35, .25, 5  # Neon Launch: compute hour, GB a month, smallest size, minutes until it sleeps
FEE = 1.25                                   # RM for each bank payment (Billplz Basic, FPX)
FIRST_VISIT_MB = 29                          # measured: page, engine and both models. Later visits reuse them
VISITS, CALLS, KEEP_MB = 3, 4, .2            # assumed: visits per user a month, server calls per visit, MB stored for each pet

def hosting(users):
    """US dollars a month. Assumes every user downloads the model again every month, which is the worst case."""
    visits = users * VISITS; awake = 730 * (1 - np.exp(-visits / (730 * 60) * SLEEP)); calls = visits * CALLS
    return dict(website=PLAN + max(0, users * FIRST_VISIT_MB / 1000 - FREE_GB) * EXTRA_GB + max(0, calls * (.05 * CPU + .3 * 2 * MEMORY) / 3600 - 20), database=awake * SMALLEST * DB_HOUR + users * KEEP_MB / 1000 * DB_GB, model=0.)

with contextlib.redirect_stdout(io.StringIO()): F = runpy.run_path(str(pathlib.Path(__file__).parent.parent / "funding-forecast-2026-12-22/forecast.py"))
raised = F["members"] + F["gifts"] + F["sponsor"]; fees = (1000 * F["pay"] + F["lost"] * F["reun"]) * FEE
def left(users): return raised - fees - sum(hosting(users).values()) * MYR / users * 1000
q = lambda a: " / ".join(f"RM{v:,.0f}".replace("RM-", "-RM") for v in np.quantile(a, [.1, .5, .9]))

if __name__ == "__main__":
    print(f"Raised by 1,000 monthly users   10% / 50% / 90%: {q(raised)}\nPayment fees                                     {q(fees)}\n")
    print("Users in total   Website  Database  Model   Hosting per 1,000   Left for care per 1,000 (10% / 50% / 90%)   Loses money")
    for u in (1000, 3000, 10000, 30000, 100000):
        h = hosting(u); n = left(u); print(f"{u:>14,}   ${h['website']:>6,.2f}  ${h['database']:>7,.2f}  ${h['model']:>4,.2f}   RM{sum(h.values()) * MYR / u * 1000:>6,.1f}             {q(n):42s} {np.mean(n < 0):6.1%}")
    b = [u for u in range(50, 5001, 10) if np.median(left(u)) > 0][0]; print(f"\nUsers needed before the middle forecast covers its costs: about {b}")
