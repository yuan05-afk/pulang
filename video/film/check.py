import re,json
s=open("src/index.tsx",encoding="utf-8").read(); C=json.load(open("src/cues.json",encoding="utf-8")); bad=set()
for q in re.finditer(r"""cue\('(\w+)', (?:'([^']+)'|"([^"]+)")(?:, (\d))?""",s):
    i,w,n=q[1],q[2] or q[3],int(q[4] or 1)
    if i not in C or sum(x[0]==w for x in C[i]["words"])<n: bad.add((i,w,n))
for q in re.finditer(r"(?:at|endOf)\('(\w+)'",s):
    if q[1] not in C: bad.add((q[1],"scene"))
print("missing links:",sorted(map(str,bad)))
