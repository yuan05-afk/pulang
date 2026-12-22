import sys,zipfile,io,collections,time,random
import numpy as np, torch, imagehash
from PIL import Image
from transformers import AutoModel
torch.set_num_threads(8); random.seed(0); np.random.seed(0); torch.manual_seed(0)
z=zipfile.ZipFile(sys.argv[1]); g=collections.defaultdict(list)
for n in z.namelist():
    if n.lower().endswith(('.jpg','.png')): g[n.split('/')[-2]].append(n)
ids=sorted(k for k in g if len(g[k])>=4); random.shuffle(ids)
te,tr=ids[:400],ids[400:850]; print('dogs with 4+ photos',len(ids),'test',len(te),'train',len(tr))
items=[(k,n) for k in te+tr for n in sorted(random.sample(g[k],min(5,len(g[k]))))]
m=AutoModel.from_pretrained('facebook/dinov2-small').eval()
mean=torch.tensor([.485,.456,.406]).view(3,1,1); std=torch.tensor([.229,.224,.225]).view(3,1,1)
F=[];H=[];P=[];t=time.time()
for i in range(0,len(items),64):
    b=[]
    for k,n in items[i:i+64]:
        im=Image.open(io.BytesIO(z.read(n))).convert('RGB').resize((224,224)); a=np.asarray(im)
        P.append(imagehash.phash(im).hash.ravel())
        h=np.concatenate([np.histogram(np.asarray(im.convert('HSV'))[...,c],16,(0,255))[0] for c in range(3)]).astype(float); H.append(np.sqrt(h/h.sum()))
        b.append((torch.tensor(a.copy()).permute(2,0,1).float()/255-mean)/std)
    with torch.no_grad(): o=m(pixel_values=torch.stack(b)).last_hidden_state
    F.append(torch.cat([o[:,0],o[:,1:].mean(1)],1))
    if time.time()-t>200: print('time cap at',i); break
F=torch.cat(F); F=torch.nn.functional.normalize(F,dim=1); print('embedded',len(F),'in',round(time.time()-t),'s')
lab=np.array([k for k,_ in items])[:len(F)]; H=np.array(H);H/=np.linalg.norm(H,axis=1,keepdims=True); P=np.array(P)
np.savez('emb.npz',F=F.numpy(),H=H,P=P,lab=lab)
