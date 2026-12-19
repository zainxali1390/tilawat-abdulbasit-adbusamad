#!/usr/bin/env python3
"""The sound index turned around by recording, for the verse-narrowed search (js/finder.js finderNarrow).

fp/s/XX/YY.bin holds, for each landmark hash, the recordings and times where it occurs. This writes, for each
recording, its landmarks in 2-minute pieces: OUT/<recording index>/<piece>.bin, each a little-endian uint32 array of
(hash << 11) | (time - piece * PIECE), time in index units (manifest tunit frames), sorted by time. Built from the index
alone (no audio), so it always matches the index it was made from; run after every index build.

    python3 tools/fingerprint/invert_index.py fp OUT
"""
import json,os,sys
import numpy as np
PIECE=1875   # index units per piece: 1875 * 2 frames * 32 ms = 120 s (js/finder.js FINDER_REC.chunk)
def jsnum(v):
  return str(int(v)) if isinstance(v,float) and v.is_integer() else (repr(v) if isinstance(v,float) else str(v))
def build_id(m):
  """FINDER.build in js/finder.js (FNV-1a of the build date and the recording list): the finder uses these files only
  when it matches the index it is searching, since a recording's number changes when the list changes"""
  st=(m.get('built') or '')+'|'+'|'.join(f'{r[0]}/{jsnum(r[1])}' for r in m['recs'])
  h=0x811c9dc5
  for ch in st:
    h^=ord(ch);h=(h*0x01000193)&0xffffffff
  n=h;d='0123456789abcdefghijklmnopqrstuvwxyz';o=''
  while True:
    o=d[n%36]+o;n//=36
    if not n:break
  return o
def main(fp,out):
  H=[];R=[];T=[]
  for a in range(256):
    for b in range(256):
      p=f'{fp}/s/{a:02x}/{b:02x}.bin'
      if not os.path.exists(p):continue
      buf=open(p,'rb').read()
      if len(buf)<32:continue
      cnt=np.frombuffer(buf[:32],dtype='<u2').astype(np.int64);ent=np.frombuffer(buf[32:32+4*int(cnt.sum())],dtype='<u4')
      H.append((((a<<8|b)<<4)|np.repeat(np.arange(16,dtype=np.uint32),cnt)).astype(np.uint32))
      R.append((ent>>18).astype(np.uint32));T.append((ent&262143).astype(np.uint32))
  H=np.concatenate(H);R=np.concatenate(R);T=np.concatenate(T)
  o=np.lexsort((T,R));H,R,T=H[o],R[o],T[o];C=T//PIECE
  key=R.astype(np.int64)*1000000+C;cut=np.flatnonzero(np.diff(key))+1
  n=0
  for s,e in zip(np.r_[0,cut],np.r_[cut,len(key)]):
    r,c=int(R[s]),int(C[s]);d=f'{out}/{r}';os.makedirs(d,exist_ok=True)
    ((H[s:e]<<11)|(T[s:e]-c*PIECE)).astype('<u4').tofile(f'{d}/{c}.bin');n+=1
  m=json.load(open(f'{fp}/manifest.json'))
  json.dump({'v':1,'build':build_id(m),'piece':PIECE,'tunit':m.get('tunit',1),'built':m.get('built'),'hashes':int(len(H)),'files':n},open(f'{out}/manifest.json','w'))
  print(len(H),'points,',n,'files')
if __name__=='__main__':main(sys.argv[1],sys.argv[2])
