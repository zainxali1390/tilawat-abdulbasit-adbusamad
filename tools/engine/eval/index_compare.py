"""Which recordings of an earlier recording index still have their audio in the current one? Compares the two indexes'
sound points directly (same fingerprint settings), no audio needed.
    git archive <commit> fp | tar -x -C OLDDIR ;  python3 index_compare.py OLDDIR/fp fp OUT.json
For every recording of the old index: its sound points (pts), and the current recording that holds most of them at one
time offset (votes, new, frac = votes/pts). Very common points are skipped, so a recording against itself scores
frac 0.04-0.09 (1st-50th percentile, 372 recordings); 0.02 or more is counted as the same audio."""
import numpy as np,json,os,sys,collections
OLD,NEW,OUT=sys.argv[1],sys.argv[2],sys.argv[3]
def shard(path):
    if not os.path.exists(path):return None,None
    b=open(path,'rb').read();c=np.frombuffer(b[:32],'<u2');e=np.frombuffer(b[32:],'<u4')
    low=np.repeat(np.arange(16,dtype=np.uint32),c.astype(np.int64));return low,e
om=json.load(open(OLD+'/manifest.json'));nm=json.load(open(NEW+'/manifest.json'))
NO,NN=len(om['recs']),len(nm['recs'])
acc=collections.Counter();tot=np.zeros(NO,np.int64)
keys=[]
for s in range(1<<16):
    p='%02x/%02x.bin'%(s>>8,s&255)
    lo,eo=shard(OLD+'/s/'+p);ln,en=shard(NEW+'/s/'+p)
    if lo is None:continue
    ro=(eo>>18).astype(np.int64);to=(eo&262143).astype(np.int64);np.add.at(tot,ro,1)
    if ln is None:continue
    rn=(en>>18).astype(np.int64);tn=(en&262143).astype(np.int64)
    for l in range(16):
        a=lo==l;b=ln==l
        na,nb=a.sum(),b.sum()
        if not na or not nb or na>60 or nb>60:continue
        RA,TA=ro[a],to[a];RB,TB=rn[b],tn[b]
        dt=(TB[None,:]-TA[:,None])//4+70000   # offset in 4-unit bins (8 frames), shifted positive
        k=(RA[:,None]*4096+RB[None,:])*200000+dt
        keys.append(k.ravel())
    if s%4096==4095 and keys:
        k=np.concatenate(keys);keys=[];u,c=np.unique(k,return_counts=True)
        for x,y in zip(u[c>=2].tolist(),c[c>=2].tolist()):acc[x]+=y
        print(s,len(acc),flush=True)
if keys:
    k=np.concatenate(keys);u,c=np.unique(k,return_counts=True)
    for x,y in zip(u[c>=2].tolist(),c[c>=2].tolist()):acc[x]+=y
best={}
for k,c in acc.items():
    pair,dt=divmod(k,200000);o,n=divmod(pair,4096)
    if c>best.get(o,(0,))[0]:best[o]=(c,n,dt)
res=[]
for o in range(NO):
    c,n,dt=best.get(o,(0,-1,0))
    res.append(dict(old=om['recs'][o][0],dur=om['recs'][o][1],pts=int(tot[o]),votes=c,new=nm['recs'][n][0] if n>=0 else None,frac=round(c/max(1,tot[o]),4)))
json.dump(res,open(OUT,'w'),ensure_ascii=False)
