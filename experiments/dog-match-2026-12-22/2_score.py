import numpy as np, torch
torch.manual_seed(0); rng=np.random.default_rng(0)
d=np.load('emb.npz'); F,H,P,lab=d['F'],d['H'],d['P'],d['lab']
u,first=np.unique(lab,return_index=True); order=[lab[i] for i in sorted(first)]; te=order[:400]; tr=[k for k in order[400:] if (lab==k).sum()>=3]
# small trained head on frozen features (supervised contrastive), training dogs only
X=torch.tensor(F); trm=np.isin(lab,tr); Xt=X[trm]; yt=torch.tensor(np.unique(lab[trm],return_inverse=True)[1])
W=torch.nn.Linear(F.shape[1],192,bias=False); opt=torch.optim.AdamW(W.parameters(),1e-3,weight_decay=.05)
for s in range(500):
    k=torch.randperm(int(yt.max())+1)[:96]; idx=torch.isin(yt,k).nonzero()[:,0]
    z=torch.nn.functional.normalize(W(torch.nn.functional.dropout(Xt[idx],.2)),dim=1); S=z@z.T/.07; S.fill_diagonal_(-1e9)
    pos=(yt[idx][:,None]==yt[idx][None])&~torch.eye(len(idx),dtype=bool); l=-(torch.log_softmax(S,1)*pos).sum(1)/pos.sum(1); opt.zero_grad(); l.mean().backward(); opt.step()
with torch.no_grad(): G=torch.nn.functional.normalize(W(X),dim=1).numpy()
ham=lambda a,b:(a[:,None]!=b[None]).sum(2)
qi=[];gi=[]
for k in te:
    i=np.where(lab==k)[0]; q=rng.choice(i); r=[j for j in i if j!=q and (P[j]!=P[q]).sum()>10]   # drop near-duplicates of the query
    if len(r)>=2: qi.append(q); gi+=r[:3]
qi=np.array(qi);gi=np.array(gi);gl=lab[gi];ul=np.unique(gl);ql=lab[qi]; n=len(qi); print('test dogs',n,'train dogs',len(tr),'gallery photos',len(gi))
def dogs(S): return np.stack([S[:,gl==k].max(1) for k in ul],1)
true=np.searchsorted(ul,ql); hs=dogs(H[qi]@H[gi].T)
def rep(name,S):
    D=dogs(S); t=D[np.arange(n),true]; rank=1+(D>t[:,None]).sum(1)
    b=[(rank[i]<=5).mean() for i in rng.integers(0,n,(1000,n))]
    M=D.copy();M[np.arange(n),true]=-9; allimp=M[M>-9]
    hh=hs.copy();hh[np.arange(n),true]=-9; hard=np.take_along_axis(M,np.argsort(-hh,1)[:,:10],1).ravel()
    ta=np.quantile(allimp,.99);th=np.quantile(hard,.99); top=M.max(1); t5=np.quantile(top,.95)
    print(f'{name:22s} R@1 {np.mean(rank<=1):.2f} R@5 {np.mean(rank<=5):.2f} [{np.quantile(b,.025):.2f}-{np.quantile(b,.975):.2f}] R@10 {np.mean(rank<=10):.2f} median rank {np.median(rank):.0f} | accept true @1%FAR any {np.mean(t>ta):.2f} lookalike {np.mean(t>th):.2f} | found with <=5% false alarms per search {np.mean((t>t5)&(rank==1)):.2f}')
    return rank
rep('random',rng.random((n,len(gi)))); rep('pHash',-ham(P[qi],P[gi]).astype(float)/64); rep('colour histogram',H[qi]@H[gi].T)
rep('DINOv2-small as is',F[qi]@F[gi].T); rep('DINOv2 + small head',G[qi]@G[gi].T)
