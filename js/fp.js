/* Audio fingerprints for "Find a recitation" — the same steps as tools/fingerprint/fpcore.py (keep them in step).
   Mono 8 kHz audio → 32 ms spectrogram frames → whitened log spectrum → strongest peaks → pairs of peaks (landmarks).
   Works in the browser and in Node (for tests). */
(function(G){
const FP={sr:8000,nfft:512,hop:256,fmin:20,fmax:232,white:47,pf:5,pt:4,thresh:0.6,block:31,dtmin:2,dtmax:48,dfmax:31};
const NB=FP.fmax-FP.fmin;
/* radix-2 FFT of a real frame (size 512), magnitudes of bins fmin..fmax-1 */
const N=FP.nfft,LOG=Math.log2(N),rev=new Uint16Array(N),cosT=new Float64Array(N/2),sinT=new Float64Array(N/2),win=new Float64Array(N);
for(let i=0;i<N;i++){let r=0;for(let b=0;b<LOG;b++)r|=((i>>b)&1)<<(LOG-1-b);rev[i]=r;win[i]=0.5-0.5*Math.cos(2*Math.PI*i/(N-1))}
for(let i=0;i<N/2;i++){cosT[i]=Math.cos(2*Math.PI*i/N);sinT[i]=-Math.sin(2*Math.PI*i/N)}
const re=new Float64Array(N),im=new Float64Array(N);
function frameSpec(x,off){
  for(let i=0;i<N;i++){re[rev[i]]=x[off+i]*win[i];im[rev[i]]=0}
  /* the first two rounds need no multiplications (their factors are 1 and -i), a quarter of the work */
  for(let a=0;a<N;a+=4){const r0=re[a]+re[a+1],r1=re[a]-re[a+1],r2=re[a+2]+re[a+3],r3=re[a+2]-re[a+3];
    re[a]=r0+r2;re[a+2]=r0-r2;im[a]=0;im[a+2]=0;re[a+1]=r1;re[a+3]=r1;im[a+1]=-r3;im[a+3]=r3}
  for(let size=8;size<=N;size<<=1){const half=size>>1,step=N/size;
    for(let s=0;s<N;s+=size)for(let k=0;k<half;k++){const a=s+k,b=a+half,c=cosT[k*step],d=sinT[k*step];
      const tr=re[b]*c-im[b]*d,ti=re[b]*d+im[b]*c;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}
}
/* one frame's levels from its magnitudes (m, from o) */
function readSpec(m,o,out,o2,shiftR){
  if(!shiftR){for(let f=0,k=o+FP.fmin;f<NB;f++,k++)out[o2+f]=Math.log(m[k]+1e-3);return}
  /* pitch-shifted clip: read each bin's magnitude at the frequency it was moved to (bin k of the original sits at
     k·r in a clip raised by s semitones, r = 2^(s/12)), linearly interpolated; past the top of the clip's band: silence */
  for(let f=0;f<NB;f++){const p=(f+FP.fmin)*shiftR,a=Math.floor(p),w=p-a;
    const v=a+1<=N/2?m[o+a]*(1-w)+m[o+a+1]*w:0;out[o2+f]=Math.log(v+1e-3)}
}
/* speed (24 Dec 2026): every pitch, tempo and echo search of a clip reads the same spectrum, so its magnitudes are kept
   for the clip searched last (up to 2 minutes of it: 2 MB per 30 s), and so are its peaks. The results are the same */
const NM=N/2+1;let kept={x:null,M:null,pk:null};
function keep(x){if(kept.x!==x)kept={x,M:null,pk:new Map()};return kept}
function release(){kept={x:null,M:null,pk:null}}
function mags(x,T){
  const c=kept.x===x&&x.length<=FP.sr*120?kept:null;if(c&&c.M)return c.M;
  const M=new Float64Array(T*NM);
  for(let t=0;t<T;t++){frameSpec(x,t*FP.hop);const o=t*NM;for(let k=0;k<NM;k++)M[o+k]=Math.sqrt(re[k]*re[k]+im[k]*im[k])}
  if(c)c.M=M;return M;
}
function spectrogram(x,semis){
  const T=x.length<N?0:Math.floor((x.length-N)/FP.hop)+1,L=new Float32Array(T*NB);
  const M=mags(x,T),shiftR=semis?Math.pow(2,semis/12):0;
  for(let t=0;t<T;t++)readSpec(M,t*NM,L,t*NB,shiftR);
  return {T,L};
}
function peaks(S,perSec){
  const {T,L}=S;if(!T)return [];
  /* whitening: each bin minus its mean over ±white frames */
  const E=new Float32Array(T*NB),cs=new Float64Array((T+1)*NB),w=FP.white;
  for(let t=0;t<T;t++)for(let f=0;f<NB;f++)cs[(t+1)*NB+f]=cs[t*NB+f]+L[t*NB+f];
  for(let t=0;t<T;t++){const lo=Math.max(0,t-w),hi=Math.min(T,t+w+1),n=hi-lo;for(let f=0;f<NB;f++)E[t*NB+f]=L[t*NB+f]-Math.fround((cs[hi*NB+f]-cs[lo*NB+f])/n)}
  /* peaks: no louder point within ±pf bins and ±pt frames. Most points have a louder one right beside them, so those
     are looked at first and few points need the whole neighbourhood */
  const cand=[],pf=FP.pf,pt=FP.pt;
  for(let t=0;t<T;t++)for(let f=0,i=t*NB;f<NB;f++,i++){const v=E[i];
    if(!(v>FP.thresh)||(f>0&&E[i-1]>v)||(f<NB-1&&E[i+1]>v)||(t>0&&E[i-NB]>v)||(t<T-1&&E[i+NB]>v))continue;
    const f0=f>pf?f-pf:0,f1=f+pf<NB-1?f+pf:NB-1,t0=t>pt?t-pt:0,t1=t+pt<T-1?t+pt:T-1;let ok=true;
    for(let u=t0;u<=t1&&ok;u++){const o=u*NB;for(let g=f0;g<=f1;g++)if(E[o+g]>v){ok=false;break}}
    if(ok)cand.push([t,f,v])}
  /* the strongest per_sec in each ~1 s block */
  const byBlk=new Map();
  for(const c of cand){const b=Math.floor(c[0]/FP.block);if(!byBlk.has(b))byBlk.set(b,[]);byBlk.get(b).push(c)}
  const keep=[];
  for(const arr of byBlk.values()){arr.sort((a,b)=>b[2]-a[2]||a[0]-b[0]||a[1]-b[1]);for(let i=0;i<Math.min(perSec,arr.length);i++)keep.push(arr[i])}
  keep.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return keep;
}
function landmarks(pk,fan){
  const out=[];
  for(let i=0;i<pk.length;i++){const [t1,f1]=pk[i];let got=0;
    for(let j=i+1;j<pk.length&&got<fan;j++){const [t2,f2]=pk[j],dt=t2-t1;if(dt>FP.dtmax)break;const df=f2-f1;
      if(dt>=FP.dtmin&&df>=-FP.dfmax&&df<=FP.dfmax){out.push([(f1<<12)|((df+32)<<6)|dt,t1]);got++}}}
  return out;
}
/* the peaks of the clip kept (above), once per pitch change */
function peaksOf(x,semis,perSec){
  const c=keep(x),k=(semis||0)+"/"+perSec;let p=c.pk.get(k);if(!p)c.pk.set(k,p=peaks(spectrogram(x,semis),perSec));return p;
}
function fingerprint(x,density){return landmarks(peaks(spectrogram(x),density[0]),density[1])}
/* echo and reverb removal (a clip with added echo, or played in a hall): in each frequency band, the level a decaying
   echo of the last 4-25 frames (0.13-0.8 s) would leave is taken off, so the direct sound's peaks stand out again. Used
   only for an extra search when the plain one finds nothing: on clean clips it loses landmarks (measured on 10 clips:
   matching points 744 -> 500 clean, 113 -> 175 strong echo, 48 -> 56 hall; docs/RECOGNITION-EDITS.md) */
const DR={a:4,b:25,dec:10,beta:0.6,fl:0.2};
function dereverb(S){
  const {T,L}=S,M=new Float32Array(L.length),out=new Float32Array(L.length),g=[];
  for(let i=0;i<L.length;i++)M[i]=Math.exp(L[i]);
  for(let tau=DR.a;tau<=DR.b;tau++)g.push(Math.exp(-(tau-DR.a)/DR.dec));
  for(let t=0;t<T;t++)for(let f=0;f<NB;f++){let r=0;
    for(let tau=DR.a;tau<=DR.b&&tau<=t;tau++){const v=M[(t-tau)*NB+f]*g[tau-DR.a];if(v>r)r=v}
    const m=M[t*NB+f];out[t*NB+f]=Math.log(Math.max(m-DR.beta*r,DR.fl*m)+1e-3)}
  return {T,L:out};
}
/* the same with the echo removed; semis / k as in fingerprintShift (0 and 1: no pitch or speed change) */
function fingerprintDerev(x,density,semis,k){
  keep(x);const pk=peaks(dereverb(spectrogram(x,semis||0)),density[0]);
  if(!k||k===1)return landmarks(pk,density[1]);
  const seen=new Set(),out=[];
  for(const [t,f,v] of pk){const t2=Math.round(t*k),key=t2*256+f;if(seen.has(key))continue;seen.add(key);out.push([t2,f,v])}
  out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return landmarks(out,density[1]);
}
/* resample by a factor (for clips that were sped up or slowed down) — linear interpolation */
function resample(x,factor){const n=Math.floor(x.length/factor),y=new Float32Array(n);for(let i=0;i<n;i++){const p=i*factor,a=Math.floor(p),f=p-a;y[i]=(x[a]||0)*(1-f)+(x[a+1]||0)*f}return y}
/* a clip sped up or slowed down WITHOUT changing the pitch (what most video apps do): the peaks keep their
   frequencies and only their times are stretched by k (original length / clip length) */
function fingerprintTempo(x,density,k){
  const pk=peaksOf(x,0,density[0]),seen=new Set(),out=[];
  for(const [t,f,v] of pk){const t2=Math.round(t*k),key=t2*256+f;if(seen.has(key))continue;seen.add(key);out.push([t2,f,v])}
  out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return landmarks(out,density[1]);
}
/* a clip whose pitch was shifted by `semis` semitones (with the tempo kept), and optionally time-stretched by k: the
   spectrum is read back at the original frequencies before the peaks are picked, so the landmarks match the index again */
function fingerprintShift(x,density,semis,k){
  const pk=peaksOf(x,semis,density[0]);
  if(!k||k===1)return landmarks(pk,density[1]);
  const seen=new Set(),out=[];
  for(const [t,f,v] of pk){const t2=Math.round(t*k),key=t2*256+f;if(seen.has(key))continue;seen.add(key);out.push([t2,f,v])}
  out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return landmarks(out,density[1]);
}
/* how strongly the clip carries a slap-back echo (a delayed copy of itself, 0.13-0.85 s later): the spectral shape of each
   frame is compared with the frame d frames later; an echo leaves a bump in that similarity at its delay, which speech
   alone does not (its similarity falls off smoothly). Measured on the hard-edit set (Dec 2026): every clip with the strong
   echo 0.10-0.21; clean, noisy, low bit rate, pitch-shifted, sped-up, hall-reverb and light-echo clips 0.024 or less.
   Reads the first 60 s at most. */
function echoLook(x){
  const S=spectrogram(x.length>FP.sr*60?x.subarray(0,FP.sr*60):x,0),T=S.T,L=S.L;if(T<60)return {score:0,beat:false};
  const mean=new Float64Array(NB);for(let t=0;t<T;t++)for(let f=0;f<NB;f++)mean[f]+=L[t*NB+f]/T;
  const Z=new Float32Array(T*NB);
  for(let t=0;t<T;t++){let m=0,v=0;for(let f=0;f<NB;f++){const a=L[t*NB+f]-mean[f];Z[t*NB+f]=a;m+=a}m/=NB;
    for(let f=0;f<NB;f++){Z[t*NB+f]-=m;v+=Z[t*NB+f]*Z[t*NB+f]}v=Math.sqrt(v)||1;for(let f=0;f<NB;f++)Z[t*NB+f]/=v}
  const Sd=[0];for(let d=1;d<=28;d++){let s=0,n=0;for(let t=0;t+d<T;t++){let c=0;const a=t*NB,b=(t+d)*NB;for(let f=0;f<NB;f++)c+=Z[a+f]*Z[b+f];s+=c;n++}Sd.push(n?s/n:0)}
  let early=0,late=0;for(let d=4;d<=26;d++){const v=Sd[d]-(Sd[d-2]+Sd[d+2])/2;if(d<=13){if(v>early)early=v}else if(d>=15&&v>late)late=v;else if(d===14&&v>early)early=v}
  /* an echo fades with each repeat (after 0.5 s under 0.3 of its first bump); a beat or a swelling pad under the voice
     comes back as strong each time (0.8 and more): music, not an echo (24 Dec 2026) */
  return {score:Math.max(early,late),beat:early>=0.06&&late>=0.6*early};
}
const echoScore=x=>echoLook(x).score;
G.FPRINT={FP,spectrogram,peaks,landmarks,fingerprint,fingerprintTempo,fingerprintShift,fingerprintDerev,dereverb,resample,echoScore,echoLook,release,QUERY:[10,4],INDEX:[6,3]};
})(typeof window!=="undefined"?window:globalThis);
