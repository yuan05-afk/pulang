"""Decide when the website shows a pet, and when it may say "very close match".

python set_limits.py <export folder: scores.npz, results.json>
Every limit is chosen on the middle part of the rescuers. The test part only reports how well they hold.
"""
import json, sys
import numpy as np
from common import KINDS, SIZES, ranks, tops
out = sys.argv[1]; z = np.load(f"{out}/scores.npz"); R = json.load(open(f"{out}/results.json")); LIMIT = .05

def lists(M, t):
    """Each photo against a short list (its closest double and ten other pets) and against every pet. Returns (right pet's score, double's score, next pet's score)."""
    A = M.copy(); i = np.arange(len(t)); A[i, t] = -1; order = np.argsort(-A, 1); double, second = A[i, order[:, 0]], A[i, order[:, 1]]; r = np.random.default_rng(3)
    some = np.array([A[q][r.choice(order[q, 1:-1], 10, replace=False)].max() for q in i]); return M[i, t], dict(short=(double, some), full=(double, second))
def wrong(L, strong, lead): return {k: float(np.mean((d >= strong) & (d - x >= lead))) for k, (d, x) in L.items()}  # the right pet is not stored
def right(true, L, strong, lead): d = L["full"][0]; return float(np.mean((true >= strong) & (true - d >= lead)))        # the right pet is stored, and so is its double

for _, n in KINDS:
    M, t = z[n + " val"], z[n + " val right"]; true, L = lists(M, t); best = (-1, 0, 0)
    for lead in np.arange(.03, .1501, .01):  # always some lead, so two pets that score the same are never "very close"
        for strong in np.quantile(L["full"][0], np.linspace(.5, .999, 300)):
            if max(wrong(L, strong, lead).values()) <= LIMIT: best = max(best, (right(true, L, strong, lead), -float(strong), -float(lead))); break
    strong, lead = -best[1], round(-best[2], 2); R.setdefault("lead", {})[n] = lead
    R.setdefault("cuts", {})[n] = [dict(pets=k, strong=strong, min=float(np.quantile(tops(M, t, k), .8))) for k in SIZES]
    T, u = z[n + " test"], z[n + " test right"]; true2, L2 = lists(T, u); low = R["cuts"][n][-1]["min"]; w = wrong(L2, strong, lead)
    R["report"][n]["limits, on the test part"] = dict(right_pet_shown=round(float(np.mean((ranks(T, u) <= 5) & (true2 >= low))), 3), nothing_shown_when_absent=round(float(np.mean(L2["full"][0] < low)), 3),
        very_close_and_right=round(right(true2, L2, strong, lead), 3), very_close_but_wrong_short_list_with_a_double=round(w["short"], 3), very_close_but_wrong_every_pet_stored=round(w["full"], 3))
    print(n, f"strong {strong:.3f} lead {lead}", "| choosing part: right", round(best[0], 3), {k: round(v, 3) for k, v in wrong(L, strong, lead).items()}, "| test part:", R["report"][n]["limits, on the test part"], "| shown from", [round(c["min"], 2) for c in R["cuts"][n]])
json.dump(R, open(f"{out}/results.json", "w"), indent=1)
