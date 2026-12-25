/* finderSpotScore / finderSpotEdit (js/finder.js): when one second of one recording is accepted from its sound points.
   node tools/engine/eval/test_spots.mjs */
import fs from 'node:fs';
const s=fs.readFileSync(new URL('../../../js/finder.js',import.meta.url),'utf8');
const a=s.indexOf('const FINDER_SPOT='),b=s.indexOf('async function finderSpots');
const {score,edit}=new Function(s.slice(a,b)+'return {score:finderSpotScore,edit:finderSpotEdit}')();
let bad=0;const ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);if(!v)bad++};
const right=n=>Array.from({length:n},(_,i)=>[i%2,i*40]),at=(k,n)=>Array.from({length:n},(_,i)=>[k,i*40+7]);
ok('9 moments over the clip, little elsewhere: accepted',score([...right(9),...at(200,2)],700).ok);
ok('8 moments: not enough',!score(right(8),700).ok);
ok('9 moments within 2 seconds: not accepted',!score(Array.from({length:9},(_,i)=>[0,i*5]),700).ok);
ok('another second nearly as good (a repeating beat): not accepted',!score([...right(9),...at(200,4)],700).ok);
ok('the same moment hit many times counts once',score(Array.from({length:30},()=>[0,50]),700).n===1);
ok('the place is refined by the cell with most moments',score(Array.from({length:9},(_,i)=>[4,i*40]),700).cell>=3);
const near=(x,y)=>Math.abs(x[0]-y[0])<1e-6&&Math.abs(x[1]-y[1])<1e-6;
ok('edits: plain, speed with pitch, tempo, pitch, both',near(edit('f',1),[0,1])&&near(edit('r',1/1.1),[12*Math.log2(1.1),1.1])&&near(edit('t',1.2),[0,1.2])&&near(edit('p',-3),[-3,1])&&near(edit('ef',[2,1.1]),[2,1.1]));
console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
