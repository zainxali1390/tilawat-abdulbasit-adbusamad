/* Recognition engine, stage "melody" (docs/RECOGNITION-DESIGN.md §3.1, §4.2): the tune of a recitation as a pitch contour,
   and a comparison of two contours that does not care about key (pitch shift), tempo (speed), EQ or most echo.
   One implementation for the browser (clips) and Node (the archive's melody store, tools/engine/build_melody.mjs).

   MELODY.f0(pcm16k)            → Float32Array of MIDI pitch per 50 ms frame (NaN = no voice)
   MELODY.pack(f0) / unpack(u8) → the stored form: 1 byte per frame (0 = no voice, else 1 + quarter-semitones above MIDI 36)
   MELODY.match(q, ref, opts)   → best alignment of clip contour q inside ref:
                                  {score 0..1, at (s, in ref), k (ref seconds per clip second), shift (semitones), cover}
*/
(function(G){
const SR=16000,HOP=800,WIN=1024,FPS=SR/HOP,FMIN=75,FMAX=700,TMIN=Math.floor(SR/FMAX),TMAX=Math.ceil(SR/FMIN);

/* ---------- pitch: YIN per 50 ms frame, then voicing by continuity and octave repair ---------- */
/* second-order band-pass (RBJ biquad), forward only: keeps the voice's pitch region and lowest harmonics (90-1100 Hz), where
   pink noise, hum and hiss would otherwise swamp the periodicity */
function bandpass(x,lo,hi){
  const y=new Float32Array(x.length);let z=x;
  for(const [type,fc] of [["hp",lo],["lp",hi]]){
    const w=2*Math.PI*fc/SR,c=Math.cos(w),al=Math.sin(w)/(2*0.707);
    let b0,b1,b2;if(type==="lp"){b0=(1-c)/2;b1=1-c;b2=(1-c)/2}else{b0=(1+c)/2;b1=-(1+c);b2=(1+c)/2}
    const a0=1+al,a1=-2*c,a2=1-al;let x1=0,x2=0,y1=0,y2=0;const o=new Float32Array(z.length);
    for(let i=0;i<z.length;i++){const v=(b0*z[i]+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=z[i];y2=y1;y1=v;o[i]=v}
    z=o}
  return z;
}
function f0(x,opts){
  if(!opts||opts.filter!==false)x=bandpass(x,90,1100);
  const T=Math.max(0,Math.floor((x.length-WIN)/HOP)+1),ap=new Float32Array(T),hz=new Float32Array(T),rms=new Float32Array(T);
  const d=new Float64Array(TMAX+2),W=WIN-TMAX;
  let all=0;for(let i=0;i<x.length;i+=4)all+=x[i]*x[i];all=Math.sqrt(all/Math.max(1,x.length/4));
  for(let t=0;t<T;t++){
    const o=t*HOP;let m=0;for(let i=0;i<WIN;i++)m+=x[o+i];m/=WIN;
    let e=0;for(let i=0;i<WIN;i++){const v=x[o+i]-m;e+=v*v}rms[t]=Math.sqrt(e/WIN);
    let run=0;d[0]=1;
    for(let tau=1;tau<=TMAX+1;tau++){let s=0;for(let j=0;j<W;j+=2){const v=x[o+j]-x[o+j+tau];s+=v*v}run+=s;d[tau]=run>0?s*tau/run:1}
    let bt=0,best=1;
    for(let tau=TMIN;tau<=TMAX;tau++)if(d[tau]<0.25){while(tau<TMAX&&d[tau+1]<d[tau])tau++;bt=tau;best=d[tau];break}
    if(!bt)for(let tau=TMIN;tau<=TMAX;tau++)if(d[tau]<best){best=d[tau];bt=tau}
    let tf=bt;if(bt>TMIN&&bt<=TMAX){const y0=d[bt-1],y1=d[bt],y2=d[bt+1],den=y0-2*y1+y2;if(Math.abs(den)>1e-9)tf=bt+Math.max(-1,Math.min(1,0.5*(y0-y2)/den))}
    ap[t]=best;hz[t]=tf?SR/tf:0;
  }
  const midi=new Float32Array(T).fill(NaN);
  const loud=t=>rms[t]>0.06*all;
  /* strongly periodic frames are voice; weaker ones (old, noisy tapes) count when they continue a voiced neighbour
     within 1.5 semitones: noise rarely holds a pitch line */
  const m0=new Float32Array(T);for(let t=0;t<T;t++)m0[t]=hz[t]?69+12*Math.log2(hz[t]/440):NaN;
  for(let t=0;t<T;t++)if(ap[t]<0.3&&loud(t))midi[t]=m0[t];
  for(let pass=0;pass<2;pass++)for(let dir of [1,-1])for(let t=dir>0?1:T-2;dir>0?t<T:t>=0;t+=dir){
    if(!isNaN(midi[t])||ap[t]>=0.5||!loud(t))continue;const p=midi[t-dir];if(isNaN(p))continue;
    let v=m0[t];for(const k of [-12,12])if(Math.abs(v+k-p)<Math.abs(v-p))v+=k;
    if(Math.abs(v-p)<1.5)midi[t]=v}
  /* octave repair: a frame an octave away from the median of its voiced neighbours (±0.5 s) is folded back */
  const out=midi.slice();
  for(let t=0;t<T;t++){if(isNaN(midi[t]))continue;const nb=[];for(let u=Math.max(0,t-10);u<=Math.min(T-1,t+10);u++)if(!isNaN(midi[u]))nb.push(midi[u]);
    if(nb.length<5)continue;nb.sort((a,b)=>a-b);const med=nb[nb.length>>1];let v=midi[t];
    while(v-med>7)v-=12;while(med-v>7)v+=12;out[t]=v}
  /* lone voiced frames (under 3 in a row) are dropped */
  for(let t=0;t<T;){if(isNaN(out[t])){t++;continue}let u=t;while(u<T&&!isNaN(out[u]))u++;if(u-t<3)for(let k=t;k<u;k++)out[k]=NaN;t=u}
  return out;
}
const pack=m=>{const b=new Uint8Array(m.length);for(let i=0;i<m.length;i++)b[i]=isNaN(m[i])?0:Math.max(1,Math.min(255,Math.round((m[i]-36)*4)+1));return b};
const unpack=b=>{const m=new Float32Array(b.length);for(let i=0;i<b.length;i++)m[i]=b[i]?(b[i]-1)/4+36:NaN;return m};

/* ---------- key-free shape: pitch minus its local average (2 s), gaps bridged; 0 where no voice ---------- */
function shape(m,secs){
  const n=m.length,w=Math.max(3,Math.round((secs||2)*FPS))|1,v=new Uint8Array(n),f=new Float64Array(n);
  let last=NaN,first=-1;for(let i=0;i<n;i++)if(!isNaN(m[i])){if(first<0)first=i;last=m[i];v[i]=1;f[i]=m[i]}else f[i]=last;
  if(first<0)return {h:new Float64Array(n),v};
  for(let i=0;i<first;i++)f[i]=m[first];
  const cs=new Float64Array(n+1);for(let i=0;i<n;i++)cs[i+1]=cs[i]+f[i];const r=w>>1,h=new Float64Array(n);
  for(let i=0;i<n;i++){const a=Math.max(0,i-r),b=Math.min(n,i+r+1);const avg=(cs[b]-cs[a])/(b-a);h[i]=v[i]?Math.max(-6,Math.min(6,f[i]-avg)):0}
  return {h,v};
}
function stretch(m,k){const n=Math.max(4,Math.round(m.length*k)),o=new Float32Array(n);for(let i=0;i<n;i++){const p=i/k,a=Math.floor(p),w=p-a;
  const x0=m[Math.min(m.length-1,a)],x1=m[Math.min(m.length-1,a+1)];o[i]=isNaN(x0)||isNaN(x1)?(w<0.5?x0:x1):x0*(1-w)+x1*w}return o}
const TEMPI=(()=>{const o=[];for(let i=0;i<19;i++)o.push(Math.exp(Math.log(0.78)+i*(Math.log(1.28)-Math.log(0.78))/18));return o})();

/* speed (26 Dec 2026): the reference's shape and spectrum are kept for the reference used last, the turning factors come from
   a table, two tempi share one transform (one as the real part, one as the imaginary), and only the best few offsets are
   picked instead of sorting them all. The same answers (tools/engine/eval/test_melody_fast.mjs), 2 to 4 times faster */
const TW=new Map();
function twiddle(n){let t=TW.get(n);if(!t){t={c:new Float64Array(n>>1),s:new Float64Array(n>>1),r:new Uint32Array(n)};for(let i=0;i<n>>1;i++){t.c[i]=Math.cos(2*Math.PI*i/n);t.s[i]=-Math.sin(2*Math.PI*i/n)}
  const bits=Math.log2(n);for(let i=1;i<n;i++)t.r[i]=(t.r[i>>1]>>1)|((i&1)<<(bits-1));if(TW.size>6)TW.clear();TW.set(n,t)}return t}
function fftT(re,im){const n=re.length,{c,s,r}=twiddle(n);
  for(let i=0;i<n;i++){const j=r[i];if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let h=1,st=n>>1;h<n;h<<=1,st>>=1)for(let i=0;i<n;i+=h<<1)for(let j=0,w=0;j<h;j++,w+=st){const a=i+j,b=a+h,x=re[b]*c[w]-im[b]*s[w],y=re[b]*s[w]+im[b]*c[w];re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}
/* the best place of clip contour q in reference contour ref (both MIDI per frame, NaN = no voice) */
let lastRef=null;
function match(q,ref,opts){
  opts=opts||{};const tempi=opts.tempi||TEMPI,top=opts.top||5,n=ref.length;let best={score:-1};
  /* the same stretch of the same recording again (a view on the same memory whose values have not changed) */
  let C=lastRef;if(!C||C.buf!==ref.buffer||C.off!==ref.byteOffset||C.n!==n||!same(C.copy,ref)){
    const R=shape(ref),cs=new Float64Array(n+1);for(let i=0;i<n;i++)cs[i+1]=cs[i]+R.h[i]*R.h[i];C=lastRef={buf:ref.buffer,off:ref.byteOffset,n,copy:ref.slice(),h:R.h,e:cs,ft:new Map()}}
  const e=C.e,J=[];
  for(const k of tempi){const qs=stretch(q,k),Q=shape(qs),L=qs.length;let vq=0;for(let i=0;i<L;i++)vq+=Q.v[i];
    if(L>=n||vq<0.25*L)continue;let N=1;while(N<n+L)N<<=1;J.push({k,qs,h:Q.h,L,N})}
  const ftOf=N=>{let f=C.ft.get(N);if(!f){f={re:new Float64Array(N),im:new Float64Array(N)};f.re.set(C.h);fftT(f.re,f.im);C.ft.set(N,f)}return f};
  /* the correlation of the reference with x + i·y (two clips): real part x's, imaginary part y's */
  const corr=(x,y,N)=>{const f=ftOf(N),re=new Float64Array(N),im=new Float64Array(N);re.set(x);if(y)im.set(y);fftT(re,im);
    /* conj(ref) * clip, transformed once more: that gives conj-ordered correlation at offset o directly */
    const a=new Float64Array(N),b=new Float64Array(N);for(let i=0;i<N;i++){a[i]=f.re[i]*re[i]+f.im[i]*im[i];b[i]=f.re[i]*im[i]-f.im[i]*re[i]}
    fftT(a,b);for(let i=0;i<N;i++){a[i]/=N;b[i]/=N}return [a,b]};
  for(let ji=0;ji<J.length;){const A=J[ji++],B=ji<J.length&&J[ji].N===A.N?J[ji++]:null,[ca,cb]=corr(A.h,B&&B.h,A.N);A.ar=ca;if(B)B.ar=cb}
  for(const {k,qs,h,L,ar} of J){
    let qq=0;for(let i=0;i<L;i++)qq+=h[i]*h[i];qq=Math.sqrt(qq)||1;
    const bs=[],bo=[];
    for(let o=0;o+L<=n;o++){const v=ar[o]/(Math.sqrt(Math.max(1e-9,e[o+L]-e[o]))*qq);
      if(bs.length<top||v>bs[bs.length-1]){let i=bs.length;while(i>0&&v>bs[i-1])i--;bs.splice(i,0,v);bo.splice(i,0,o);if(bs.length>top){bs.pop();bo.pop()}}}
    /* re-score the best offsets: one constant pitch difference (the key change), the rest measured in semitones,
       octave errors folded, the error capped so a few bad frames don't dominate */
    for(const o of bo){
      const dif=[];for(let i=0;i<L;i++){const a=ref[o+i],b=qs[i];if(!isNaN(a)&&!isNaN(b))dif.push(a-b)}
      if(dif.length<0.3*L)continue;
      dif.sort((a,b)=>a-b);const sh=dif[dif.length>>1];let err=0;
      for(const dv of dif){let x=dv-sh;while(x>6)x-=12;while(x<-6)x+=12;err+=Math.min(Math.abs(x),2)}
      err/=dif.length;const cover=Math.min(1,dif.length/(0.5*L)),s=(1-err/2)*cover;
      if(s>best.score)best={score:s,at:o/FPS,k,shift:sh,cover:dif.length/L,frame:o};
    }
  }
  /* fine pass around the best: tempo in 0.5 % steps (the grid above is ~2.7 % apart) and the offset frame by frame */
  if(best.score>0&&opts.refine!==false){
    const k0=best.k,o0=best.frame;
    for(let d=-0.02;d<=0.0201;d+=0.005){const k=k0*(1+d),qs=stretch(q,k),L=qs.length;
      for(let o=Math.max(0,o0-8);o<=Math.min(n-L,o0+8);o++){const s=robust(ref,qs,o,L);if(s&&s.score>best.score)best={...s,at:o/FPS,k,frame:o}}}
  }
  return best;
}
function robust(ref,qs,o,L){
  const dif=[];for(let i=0;i<L;i++){const a=ref[o+i],b=qs[i];if(!isNaN(a)&&!isNaN(b))dif.push(a-b)}
  if(dif.length<0.3*L)return null;
  dif.sort((a,b)=>a-b);const sh=dif[dif.length>>1];let err=0;
  for(const dv of dif){let x=dv-sh;while(x>6)x-=12;while(x<-6)x+=12;err+=Math.min(Math.abs(x),2)}
  err/=dif.length;return {score:(1-err/2)*Math.min(1,dif.length/(0.5*L)),shift:sh,cover:dif.length/L};
}
const same=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i]&&!(a[i]!==a[i]&&b[i]!==b[i]))return false;return true};

/* ---------- melody hashes (Step 8; design §3.2): a search by tune that needs no landmarks ----------
   The pitch line's turning points (peaks and dips that move at least `th` semitones) are found with a zig-zag over the
   lightly smoothed line. Every run of four turning points gives one hash:
     three pitch steps between them, in whole semitones (−7…+7): the key cancels out;
     two ratios of the gaps between them, log2 in half steps (−4…+4): the tempo cancels out.
   15³ × 9² × 4 combinations = 1,093,500 values (21 bits), stored with the time of the first turning point. */
function turns(m,th){
  th=th||0.75;const n=m.length,s=new Float32Array(n);
  /* median of 5 voiced frames: removes single-frame jumps of the tracker */
  for(let i=0;i<n;i++){if(isNaN(m[i])){s[i]=NaN;continue}const w=[];for(let j=i-2;j<=i+2;j++)if(j>=0&&j<n&&!isNaN(m[j]))w.push(m[j]);w.sort((a,b)=>a-b);s[i]=w[w.length>>1]}
  /* zig-zag: before the first move of th semitones both the lowest and highest frame are tracked; then the current
     extreme is followed until the line turns back by th, which makes it a turning point */
  const T=[],P=[];let dir=0,ext=-1,lo=-1,hi=-1;
  for(let i=0;i<n;i++){const v=s[i];if(isNaN(v))continue;
    if(dir===0){if(lo<0){lo=hi=i;continue}if(v<s[lo])lo=i;if(v>s[hi])hi=i;
      if(s[hi]-s[lo]>=th){if(hi>lo){T.push(lo);P.push(s[lo]);dir=1;ext=hi}else{T.push(hi);P.push(s[hi]);dir=-1;ext=lo}}continue}
    if(dir===1){if(v>s[ext])ext=i;else if(s[ext]-v>=th){T.push(ext);P.push(s[ext]);dir=-1;ext=i}}
    else{if(v<s[ext])ext=i;else if(v-s[ext]>=th){T.push(ext);P.push(s[ext]);dir=1;ext=i}}
  }
  return {T,P};
}
const HCOMB=[[0,1,2,3],[0,1,2,4],[0,1,3,4],[0,2,3,4]];
/* opts: th (turning size, semitones), skip (also the combinations that leave out one turning point, so one missed or
   extra turning point does not break every hash around it), expand (queries: near a bin edge, also the neighbouring
   bin; up to 8 keys per moment) */
function hashes(m,opts){
  opts=typeof opts==="number"?{th:opts}:(opts||{});
  const {T,P}=turns(m,opts.th||0.6),out=[],combs=opts.skip===false?HCOMB.slice(0,1):HCOMB;
  const qv=d=>{const x=Math.max(-7,Math.min(7,d));const r=Math.round(x);const alt=opts.expand&&Math.abs(x-r)>0.3&&Math.abs(r)<7?[r,r+(x>r?1:-1)]:[r];return alt.map(v=>v+7)};
  const rv=g=>{const x=Math.max(-4,Math.min(4,2*Math.log2(g)));const r=Math.round(x);const alt=opts.expand&&Math.abs(x-r)>0.3&&Math.abs(r)<4?[r,r+(x>r?1:-1)]:[r];return alt.map(v=>v+4)};
  for(let i=0;i<T.length;i++)for(const c of combs){
    if(i+c[3]>=T.length)continue;
    const t=c.map(j=>T[i+j]),p=c.map(j=>P[i+j]);
    const g1=t[1]-t[0],g2=t[2]-t[1],g3=t[3]-t[2];if(g1<2||g2<2||g3<2)continue;
    if(t[3]-t[0]>6*FPS)continue;   /* across a long pause the gaps say little */
    for(const a of qv(p[1]-p[0]))for(const b of qv(p[2]-p[1]))for(const d of qv(p[3]-p[2]))for(const e of rv(g2/g1))for(const f of rv(g3/g2))
      out.push([(((((a*15+b)*15+d)*9+e)*9+f)*4+HCOMB.indexOf(c))>>>0,t[0]]);
  }
  return out;
}
/* an index over many recordings: Map hash → Uint32Array of (rec << 18 | frame) ; frames up to 2^18 (3.6 h at 20 fps) */
function hashIndex(contours,opts){
  const lists=new Map();
  contours.forEach((m,rec)=>{for(const [h,t] of hashes(m,opts)){let l=lists.get(h);if(!l)lists.set(h,l=[]);l.push((rec<<18|Math.min(t,262143))>>>0)}});
  const idx=new Map();for(const [h,l] of lists)idx.set(h,Uint32Array.from(l));return idx;
}
/* vote: every clip hash found in a recording suggests (tempo k, offset b) with ref frame = k·clip frame + b, over the
   tempo grid; the cell with most distinct clip moments wins per recording. lookup(h) → Uint32Array or undefined. */
function hashVote(q,lookup,opts){
  opts=opts||{};const tempi=opts.tempi||TEMPI,maxPost=opts.maxPost||400,qh=hashes(q,Object.assign({expand:true},opts.hash||{})),cells=new Map();
  /* opts.avgPost (the index's mean list length): a hit on a rare hash counts more than one on a common hash
     (measured on the whole archive: 29 → 31 of 40 edited clips in the top 30) */
  const wOf=n=>opts.avgPost?Math.log(1+10*opts.avgPost/n):1;
  for(const [h,tq] of qh){
    const l=lookup(h);if(!l||l.length>maxPost)continue;const w=wOf(l.length);
    for(const e of l){const rec=e>>>18,tr=e&262143;
      for(let ki=0;ki<tempi.length;ki++){const b=Math.round((tr-tempi[ki]*tq)/10);const key=(rec*32+ki)*100000+(b+50000);
        let s=cells.get(key);if(!s)cells.set(key,s=new Map());if(!(s.get(tq)>=w))s.set(tq,w)}}
  }
  const sum=s=>{if(!s)return 0;let v=0;for(const x of s.values())v+=x;return v};
  const best=new Map();
  for(const [key,s] of cells){const rec=Math.floor(key/3200000),ki=Math.floor(key/100000)%32,b=key%100000-50000;
    /* neighbouring offset cells (half a second apart) are counted together */
    const n=sum(s)+(sum(cells.get(key-1))+sum(cells.get(key+1)))*0.5;
    const o=best.get(rec);if(!o||n>o.votes)best.set(rec,{rec,votes:n,k:tempi[ki],t:b*10/FPS})}
  return {hashes:qh.length,list:[...best.values()].sort((a,b)=>b.votes-a.votes).slice(0,opts.top||50)};
}
/* the clip's melody aligned in one recording around a suggested start t (seconds): the full alignment (match) on a
   window of the recording only, so it is quick. Re-ranks hash candidates: on the whole archive the right recording,
   when among the vote's first 30, came first after this in every local test (31/31). */
function alignNear(q,ref,t,pad,opts){
  pad=pad==null?15:pad;const a=Math.max(0,Math.round((t-pad)*FPS)),z=Math.min(ref.length,Math.round((t+q.length/FPS/0.75+pad)*FPS));
  if(z-a<q.length*0.8)return {score:0};
  const r=match(q,ref.subarray(a,z),opts||{});return r.score>0?{...r,at:a/FPS+r.at}:{score:0};
}
G.MELODY={f0,pack,unpack,shape,match,bandpass,FPS,TEMPI,turns,hashes,hashIndex,hashVote,alignNear};
})(typeof window!=="undefined"?window:globalThis);
