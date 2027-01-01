function engine(){
const L="ABCDEFGHI",x=p=>p%9,y=p=>Math.floor(p/9),goal=(p,i)=>y(p)===(i?0:8),name=p=>L[x(p)]+(y(p)+1),id=s=>L.indexOf(s[0])+9*(+s[1]-1);
const walls=[];
for(let o of "HV")for(let r=0;r<8;r++)for(let c=0;c<8;c++)walls.push(o+name(c+9*r));
function fresh(){return {p:[4,76],n:[10,10],w:[],g:Array.from({length:81},(_,a)=>[a-9,a+9,a-1,a+1].filter(b=>b>=0&&b<81&&Math.abs(x(a)-x(b))<=1)),h:[[4],[76]]}}
function moves(s,i){
let a=s.p[i],b=s.p[1-i],m=[];
for(let t of s.g[a]){
if(t!==b)m.push(t);
else if(s.g[b].includes(2*b-a))m.push(2*b-a);
else m.push(...s.g[b].filter(q=>q!==a&&Math.abs(q-b)!==Math.abs(a-b)));
}
return m;
}
function map(g,i){
let d=Array(81).fill(99),q=[];
for(let a=0;a<81;a++)if(goal(a,i)){d[a]=0;q.push(a)}
for(let a of q)for(let b of g[a])if(d[b]===99){d[b]=d[a]+1;q.push(b)}
return d;
}
function distances(s){return s.d||(s.d=[map(s.g,0),map(s.g,1)])}
function dist(s,i){return distances(s)[i][s.p[i]]}
function route(s,i){
let a=s.p[i],d=distances(s)[i],r=[a];
while(d[a]>0&&d[a]<99){a=s.g[a].find(b=>d[b]<d[a]);r.push(a)}
return r;
}
function play(s,i,a){
let p=s.p.slice(),n=s.n.slice(),h=s.h.slice();
if(typeof a==="number"){p[i]=a;h[i]=h[i].concat(a);return {...s,p,h}}
if(!n[i])return "No walls remaining";
if(!walls.includes(a))return "Invalid wall";
let k=id(a.slice(1)),v=a[0]==="V",u=v?1:9,t=10-u;
if(s.w.includes((v?"H":"V")+a.slice(1)))return "Walls cannot cross";
let g=s.g.slice();
for(let b of [k,k+t]){
if(!g[b].includes(b+u))return "Walls cannot overlap";
g[b]=g[b].filter(q=>q!==b+u);g[b+u]=g[b+u].filter(q=>q!==b);
}
n[i]--;
let z={g,p,n,w:s.w.concat(a),h:[[p[0]],[p[1]]]};
let b0=dist(z,0)===99,b1=dist(z,1)===99;
if(b0||b1)return "No route for "+(b0&&b1?"either player":b0?"Blue":"Red");
return z;
}
let cache;
function solve(g){
if(cache&&cache.g===g)return cache;
let rev=Array.from({length:13122},()=>[]),v=new Int8Array(13122),d=new Int16Array(13122),left=new Int8Array(13122),q=[];
for(let i of [0,1])for(let a=0;a<81;a++)for(let b=0;b<81;b++){
if(a===b||goal(a,i)||goal(b,1-i))continue;
let k=i*6561+a*81+b,m=moves({g,p:i?[b,a]:[a,b]},i);
if(m.some(t=>goal(t,i))){v[k]=1;d[k]=1;q.push(k);continue}
left[k]=m.length;
for(let t of m)rev[(1-i)*6561+b*81+t].push(k);
}
for(let k of q)for(let j of rev[k])if(!v[j]&&(v[k]<0||!--left[j])){v[j]=-v[k];d[j]=d[k]+1;q.push(j)}
return cache={g,v,d};
}
/* ---------- fast search core (typed arrays, make/unmake) ---------- */
const params={step:100,tempo:30,wall:150,wallK:[99,14,10,8,7,6],lmr:0,lmrFrom:4,lead2:0,wallFirst:0,wallFirstN:3,tempoClose:0,quiet:6,quietDepth:2,quietRoot:1,wallCap:0,wallUse:0,wallUseMin:3,wallUseLead:0,plans:0,planK:4,planDepth:1,planRootK:10,planAdj:0,evalV2:0,raceSolve:0,book:1,verify:0,verifyK:3,verifyFrac:.4,verifyMargin:100,verifyP:{quiet:6,quietDepth:1,quietRoot:1}};
const WIN=30000,INF=32000,MAXP=64,TT_BITS=19,TT_MASK=(1<<TT_BITS)-1,TIMEOUT={};
const NB=new Int8Array(324).fill(-1),BLK=new Uint8Array(324),AD=new Int8Array(324);
for(let a=0;a<81;a++){
if(y(a)<8)NB[a*4]=a+9;
if(y(a)>0)NB[a*4+1]=a-9;
if(x(a)<8)NB[a*4+2]=a+1;
if(x(a)>0)NB[a*4+3]=a-1;
}
AD.set(NB);
const HW=new Uint8Array(64),VW=new Uint8Array(64);
const Q=new Uint8Array(81),PD=new Int8Array(81),CONE=Array.from({length:(MAXP+2)*2},()=>new Uint8Array(81)),CL=Array.from({length:(MAXP+2)*2},()=>new Uint8Array(81)),CN=new Int16Array((MAXP+2)*2);
const stamp=new Int32Array(128);let stampId=0;
// zobrist keys, two independent 32-bit words
let rs=2463534242;const rnd=()=>{rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return rs|0};
const Z1p=[Array.from({length:81},rnd),Array.from({length:81},rnd)],Z2p=[Array.from({length:81},rnd),Array.from({length:81},rnd)];
const Z1w=Array.from({length:128},rnd),Z2w=Array.from({length:128},rnd);
const Z1n=[Array.from({length:11},rnd),Array.from({length:11},rnd)],Z2n=[Array.from({length:11},rnd),Array.from({length:11},rnd)];
const Z1s=rnd(),Z2s=rnd();
const tk=new Int32Array(TT_MASK+1),tv=new Int16Array(TT_MASK+1),td=new Int8Array(TT_MASK+1),tf=new Int8Array(TT_MASK+1),tm=new Int16Array(TT_MASK+1);
const pool=Array.from({length:(MAXP+2)*2},()=>new Int8Array(81));
const dp=[Array(MAXP+2),Array(MAXP+2)];
const MV=Array.from({length:MAXP+2},()=>new Int16Array(200)),SC=Array.from({length:MAXP+2},()=>new Int32Array(200)),PMB=Array.from({length:MAXP+2},()=>new Int8Array(8)),TMP=new Int8Array(8);
const pk1=new Int32Array(MAXP+2),pk2=new Int32Array(MAXP+2),lastWall=new Int8Array(MAXP+2);
const pos=[0,0],nw=[0,0];
let nodes=0,endTime=0,rootHist=[];

function pawnMoves(a,b,out){
let n=0;
for(let d=0;d<4;d++){
if(BLK[a*4+d])continue;
const c=NB[a*4+d];if(c<0)continue;
if(c!==b){out[n++]=c;continue}
const f=NB[b*4+d];
if(f>=0&&!BLK[b*4+d]){out[n++]=f;continue}
const e0=d<2?2:0;
for(let e=e0;e<e0+2;e++)if(!BLK[b*4+e]&&NB[b*4+e]>=0)out[n++]=NB[b*4+e];
}
return n;
}
function bfsGoal(out,pl){
out.fill(99);let h=0,t=0;const base=pl?0:72;
for(let k=0;k<9;k++){out[base+k]=0;Q[t++]=base+k}
while(h<t){
const a=Q[h++],da=out[a]+1,i=a<<2;
let c=AD[i];if(c>=0&&out[c]===99){out[c]=da;Q[t++]=c}
c=AD[i+1];if(c>=0&&out[c]===99){out[c]=da;Q[t++]=c}
c=AD[i+2];if(c>=0&&out[c]===99){out[c]=da;Q[t++]=c}
c=AD[i+3];if(c>=0&&out[c]===99){out[c]=da;Q[t++]=c}
}
}
// like bfsGoal, but stops as soon as the pawn cell and its move targets are settled (only those entries of `out` are valid)
// cells lying on some shortest path of the pawn at p, given its goal distance map D
function cone(ply,slot,p,D){
const sl=ply*2+slot,mark=CONE[sl],list=CL[sl],lim=D[p];
mark.fill(0);PD.fill(99);PD[p]=0;Q[0]=p;let h=0,t=1,n=0;
while(h<t){
const a=Q[h++];
if(PD[a]+D[a]===lim){mark[a]=1;list[n++]=a}
if(PD[a]>=lim)continue;
const pa=PD[a]+1,i=a<<2;
let c=AD[i];if(c>=0&&PD[c]===99){PD[c]=pa;Q[t++]=c}
c=AD[i+1];if(c>=0&&PD[c]===99){PD[c]=pa;Q[t++]=c}
c=AD[i+2];if(c>=0&&PD[c]===99){PD[c]=pa;Q[t++]=c}
c=AD[i+3];if(c>=0&&PD[c]===99){PD[c]=pa;Q[t++]=c}
}
CN[sl]=n;
}
const goalSq=(p,t)=>t?p<9:p>71;
function effD(a,b,D){
const n=pawnMoves(a,b,TMP);let best=99;
for(let k=0;k<n;k++){const v=D[TMP[k]]+1;if(v<best)best=v}
return best;
}
function structural(w){
const o=w>>6,r=(w>>3)&7,c=w&7,k=r*8+c;
if(o===0)return !HW[k]&&!VW[k]&&!(c>0&&HW[k-1])&&!(c<7&&HW[k+1]);
return !VW[k]&&!HW[k]&&!(r>0&&VW[k-8])&&!(r<7&&VW[k+8]);
}
// quiet candidates: walls that do not touch a shortest path now but extend an existing wall into a longer line (offset 2 along the line)
const QW=new Int16Array(64);
function quietList(){
let q=0;
for(let r=0;r<8;r++)for(let c=0;c<8;c++){
const k=r*8+c;
if(HW[k]){if(c>=2)QW[q++]=k-2;if(c<=5)QW[q++]=k+2}
if(VW[k]){if(r>=2)QW[q++]=64+k-16;if(r<=5)QW[q++]=64+k+16}
}
return q;
}
function setWall(w,on){
const o=w>>6,r=(w>>3)&7,c=w&7,k=r*8+c,a1=r*9+c,v=on?1:0;
if(o===0){
HW[k]=v;
BLK[a1*4]=v;BLK[(a1+9)*4+1]=v;BLK[(a1+1)*4]=v;BLK[(a1+10)*4+1]=v;
if(on){AD[a1*4]=-1;AD[(a1+9)*4+1]=-1;AD[(a1+1)*4]=-1;AD[(a1+10)*4+1]=-1}
else{AD[a1*4]=a1+9;AD[(a1+9)*4+1]=a1;AD[(a1+1)*4]=a1+10;AD[(a1+10)*4+1]=a1+1}
}else{
VW[k]=v;
BLK[a1*4+2]=v;BLK[(a1+1)*4+3]=v;BLK[(a1+9)*4+2]=v;BLK[(a1+10)*4+3]=v;
if(on){AD[a1*4+2]=-1;AD[(a1+1)*4+3]=-1;AD[(a1+9)*4+2]=-1;AD[(a1+10)*4+3]=-1}
else{AD[a1*4+2]=a1+1;AD[(a1+1)*4+3]=a1;AD[(a1+9)*4+2]=a1+10;AD[(a1+10)*4+3]=a1+9}
}
}
// does wall w block an edge that lies on the shortest-path DAG of the pawn in `slot`?
function hitsDag(w,ply,slot,D){
const o=w>>6,r=(w>>3)&7,c=w&7,a1=r*9+c,m=CONE[ply*2+slot];
let e1,e2,f1,f2;
if(o===0){e1=a1;e2=a1+9;f1=a1+1;f2=a1+10}else{e1=a1;e2=a1+1;f1=a1+9;f2=a1+10}
return (m[e1]&&m[e2]&&Math.abs(D[e1]-D[e2])===1)||(m[f1]&&m[f2]&&Math.abs(D[f1]-D[f2])===1);
}
// candidate walls: each one blocks an edge on a shortest path of the target pawn
function addCandidates(ply,slot,D,list,n){
const sl=ply*2+slot,m=CONE[sl],cl=CL[sl];
for(let k=0;k<CN[sl];k++){
const a=cl[k];
for(let d=0;d<4;d++){
const c=AD[a*4+d];
if(c<0||!m[c]||D[c]!==D[a]-1)continue;
let w1,w2=-1;
if(d<2){
const r=Math.min(y(a),y(c)),cc=x(a);
w1=r*8+cc;if(cc>0)w2=r*8+cc-1;
if(cc===8)w1=w2,w2=-1;
}else{
const r=y(a),cc=Math.min(x(a),x(c));
w1=64+r*8+cc;if(r>0)w2=64+(r-1)*8+cc;
if(r===8)w1=w2,w2=-1;
}
if(stamp[w1]!==stampId&&structural(w1)&&(!params.planAdj||nearWall(w1))){stamp[w1]=stampId;list[n++]=w1}
if(w2>=0&&stamp[w2]!==stampId&&structural(w2)&&(!params.planAdj||nearWall(w2))){stamp[w2]=stampId;list[n++]=w2}
}
}
return n;
}
// apply wall w for mover t at ply; leaves child maps in dp[*][ply+1]. Returns false (and undoes) if illegal.
function wallMaps(w,t,ply){
setWall(w,true);
const D0=dp[0][ply],D1=dp[1][ply];
const u=1-t,Du=u?D1:D0,Dt=t?D1:D0;
const hitU=hitsDag(w,ply,u,Du);
let nU=Du,nT=Dt;
if(hitU){nU=pool[(ply+1)*2+u];bfsGoal(nU,u);if(nU[pos[u]]>=99){setWall(w,false);return false}}
if(hitsDag(w,ply,t,Dt)){nT=pool[(ply+1)*2+t];bfsGoal(nT,t);if(nT[pos[t]]>=99){setWall(w,false);return false}}
if(u){dp[0][ply+1]=nT;dp[1][ply+1]=nU}else{dp[0][ply+1]=nU;dp[1][ply+1]=nT}
return true;
}

const INV=new Float64Array(21);for(let i=1;i<=20;i++)INV[i]=1/i;
function evalFor(t,ply){
const u=1-t,a=pos[t],b=pos[u],Dt=t?dp[1][ply]:dp[0][ply],Du=t?dp[0][ply]:dp[1][ply];
const own=effD(a,b,Dt),opp=effD(b,a,Du);
if(opp<=1&&!nw[t])return -(WIN-100);
let lead=opp-own,wc=params.wallCap,v=lead*params.step+params.tempo+(wc?Math.min(nw[t],wc)-Math.min(nw[u],wc):nw[t]-nw[u])*params.wall;
if(params.lead2)v+=params.lead2*lead*(lead<0?-lead:lead);
if(params.wallFirst)v+=params.wallFirst*(Math.min(nw[t],params.wallFirstN)-Math.min(nw[u],params.wallFirstN));
if(params.tempoClose&&own<=3&&opp<=3)v+=params.tempoClose;
if(params.evalV2)v+=params.evalV2*(INV[own<1?1:own>20?20:own]-INV[opp<1?1:opp>20?20:opp]);
return v;
}

// walls in hand are only worth what they can still do: count the walls of side r that would lengthen the opponent's shortest path
const UT=new Int16Array(200);
function usefulWalls(r,ply){
const o=1-r,Do=o?dp[1][ply]:dp[0][ply],b=pos[o],base=Do[b];
stampId++;cone(ply,o,b,Do);
const c=addCandidates(ply,o,Do,UT,0);let u=0;
for(let k=0;k<c;k++){
const w=UT[k];
if(!wallMaps(w,r,ply))continue;
const g=(o?dp[1][ply+1]:dp[0][ply+1])[b]-base;
setWall(w,false);
if(g>=1)u++;
}
return u;
}
// leaf evaluation: when one side holds a big wall lead but is behind in the race, credit only the walls that can still be used
function evalLeaf(t,ply){
const v=evalFor(t,ply);
if(!params.wallUse)return v;
const u=1-t,d=nw[t]-nw[u];
const r=d>=params.wallUseMin?t:d<=-params.wallUseMin?u:-1;
if(r<0)return v;
const a=pos[r],b=pos[1-r],Dr=r?dp[1][ply]:dp[0][ply],Do=r?dp[0][ply]:dp[1][ply];
if(effD(b,a,Do)-effD(a,b,Dr)>=params.wallUseLead)return v;
const eff=Math.min(nw[r],usefulWalls(r,ply)),removed=Math.min(nw[r]-eff,d<0?-d:d)*params.wall;
return r===t?v-removed:v+removed;
}

// "plans": walls that block an edge on ANY route whose length is at most `plans` steps over the shortest one (not only on shortest routes).
// Such walls do nothing to the opponent's path now, but they cut the opponent's alternative plans and prepare barriers.
const PW=new Int16Array(400),PSL=new Int8Array(400);
function planCandidates(ply,u,Du,cap,out){
const b=pos[u],lim=Du[b],sl=params.plans;let cnt=0;
PD.fill(99);PD[b]=0;Q[0]=b;let h=0,tl=1;
while(h<tl){
const a=Q[h++];
if(PD[a]>=lim+sl)continue;
for(let d=0;d<4;d++){
if(BLK[a*4+d])continue;
const c=NB[a*4+d];
if(c>=0&&PD[c]===99){PD[c]=PD[a]+1;Q[tl++]=c}
}
}
for(let a=0;a<81;a++){
if(PD[a]>=99)continue;
for(let d=0;d<4;d++){
if(BLK[a*4+d])continue;
const c=NB[a*4+d];
if(c<0)continue;
const len=PD[a]+1+Du[c];
if(len>lim+sl)continue;
let w1,w2=-1;
if(d<2){
const r=Math.min(y(a),y(c)),cc=x(a);
w1=r*8+cc;if(cc>0)w2=r*8+cc-1;
if(cc===8)w1=w2,w2=-1;
}else{
const r=y(a),cc=Math.min(x(a),x(c));
w1=64+r*8+cc;if(r>0)w2=64+(r-1)*8+cc;
if(r===8)w1=w2,w2=-1;
}
const ex=len-lim;
if(stamp[w1]!==stampId&&structural(w1)){stamp[w1]=stampId;PW[cnt]=w1;PSL[cnt]=ex;cnt++}
if(w2>=0&&stamp[w2]!==stampId&&structural(w2)){stamp[w2]=stampId;PW[cnt]=w2;PSL[cnt]=ex;cnt++}
}
}
// closest plans first
let n=0;
for(let e=0;e<=sl&&n<cap*4;e++)for(let k=0;k<cnt;k++)if(PSL[k]===e&&n<400)out[n++]=PW[k];
return n;
}
function nearWall(w){
const r=(w>>3)&7,c=w&7,R=params.planAdj;
for(let rr=Math.max(0,r-R);rr<=Math.min(7,r+R);rr++)for(let cc=Math.max(0,c-R);cc<=Math.min(7,c+R);cc++){const k=rr*8+cc;if((HW[k]||VW[k])&&!(rr===r&&cc===c&&(w>>6)===0&&HW[k]&&false))return true}
return false;
}
const PLT=new Int16Array(400);
// exact pawn-race solver (no walls in hand): retrograde over (mover,a,b) on the current wall layout, cached per layout
const RS_CACHE=new Map(),RS={nodes:0,calls:0,builds:0,buildMs:0};
function raceTable(){
RS.calls++;
const kw=[0,0,0,0];
for(let k=0;k<64;k++){if(HW[k])kw[k>>5]|=1<<(k&31);if(VW[k])kw[2+(k>>5)]|=1<<(k&31)}
const key=kw.join(",");let T=RS_CACHE.get(key);if(T)return T;
const t0=performance.now();RS.builds++;
const N=13122,v=new Int8Array(N),d=new Int16Array(N),left=new Int8Array(N),head=new Int32Array(N).fill(-1),nxt=new Int32Array(N*6),src=new Int32Array(N*6),q=new Int32Array(N),pm=new Int8Array(8);
let ne=0,qt=0;
for(let t=0;t<2;t++)for(let a=0;a<81;a++)for(let b=0;b<81;b++){
if(a===b||goalSq(a,t)||goalSq(b,1-t))continue;
const k=t*6561+a*81+b,n=pawnMoves(a,b,pm);let win=false;
for(let z=0;z<n;z++)if(goalSq(pm[z],t)){win=true;break}
if(win){v[k]=1;d[k]=1;q[qt++]=k;continue}
left[k]=n;
for(let z=0;z<n;z++){const r=(1-t)*6561+b*81+pm[z];src[ne]=k;nxt[ne]=head[r];head[r]=ne++}
}
for(let h=0;h<qt;h++){const k=q[h];for(let e=head[k];e>=0;e=nxt[e]){const j=src[e];if(!v[j]&&(v[k]<0||!--left[j])){v[j]=-v[k];d[j]=d[k]+1;q[qt++]=j}}}
T={v,d};
if(RS_CACHE.size>=64)RS_CACHE.clear();
RS_CACHE.set(key,T);RS.buildMs+=performance.now()-t0;
return T;
}
function node(t,depth,alpha,beta,ply,h1,h2){
if((++nodes&511)===0&&performance.now()>endTime)throw TIMEOUT;
const u=1-t,a=pos[t],b=pos[u],pm=PMB[ply],np=pawnMoves(a,b,pm);
for(let k=0;k<np;k++)if(goalSq(pm[k],t))return WIN-ply;
if(params.raceSolve&&!nw[0]&&!nw[1]){RS.nodes++;const T=raceTable(),k=t*6561+a*81+b,r=T.v[k];if(r===0)return 0;const sc=WIN-(ply+T.d[k]-1);return r>0?sc:-sc}
if(ply>=MAXP-1)return evalLeaf(t,ply);
pk1[ply]=h1;pk2[ply]=h2;
const lw=lastWall[ply];
for(let k=ply-2;k>=0&&k>=lw;k-=2)if(pk1[k]===h1&&pk2[k]===h2)return 0;
if(lw<0)for(let k=0;k<rootHist.length;k++)if(rootHist[k][0]===h1&&rootHist[k][1]===h2)return 0;
if(depth<=0){
const Du=t?dp[0][ply]:dp[1][ply];
if(nw[t]&&effD(b,a,Du)<=1&&ply<MAXP-8)depth=1;
else return evalLeaf(t,ply);
}
const idx=h1&TT_MASK;let ttm=-1;
if(tk[idx]===h2&&tf[idx]>=0){
ttm=tm[idx];
if(td[idx]>=depth){
let v=tv[idx];
if(v>WIN-200)v-=ply;else if(v<-WIN+200)v+=ply;
const f=tf[idx];
if(f===0)return v;
if(f===1){if(v>alpha)alpha=v}else if(v<beta)beta=v;
if(alpha>=beta)return v;
}
}
const L=MV[ply],S=SC[ply],Dt=t?dp[1][ply]:dp[0][ply],Du=t?dp[0][ply]:dp[1][ply];
let n=0;
dp[0][ply+1]=dp[0][ply];dp[1][ply+1]=dp[1][ply];
for(let k=0;k<np;k++){
const m=pm[k];
pos[t]=m;
L[n]=m;S[n]=-evalFor(u,ply+1);
pos[t]=a;
if(m===ttm)S[n]=1e7;n++;
}
const wallStart=n;
if(nw[t]){
stampId++;
cone(ply,u,b,Du);cone(ply,t,a,Dt);
const c=addCandidates(ply,u,Du,L,n);
let kept=n;
nw[t]--;
for(let k=n;k<c;k++){
const w=L[k];
if(!wallMaps(w,t,ply))continue;
const sc=-evalFor(u,ply+1);
setWall(w,false);
L[kept]=100+w;S[kept]=100+w===ttm?1e7:sc;kept++;
}
nw[t]++;
n=kept;
}
const wk=params.wallK[Math.min(depth,params.wallK.length-1)];
// keep only the best `wk` walls by static score
if(n-wallStart>wk){
for(let k=0;k<wk;k++){
let bi=k+wallStart;
for(let q=bi+1;q<n;q++)if(S[q]>S[bi])bi=q;
let tl=L[k+wallStart];L[k+wallStart]=L[bi];L[bi]=tl;let ts=S[k+wallStart];S[k+wallStart]=S[bi];S[bi]=ts;
}
// a transposition-table wall must survive the cut
n=wallStart+wk;
}
if(params.quiet&&nw[t]&&depth>=params.quietDepth){
const qn=quietList();let added=0;
nw[t]--;
for(let z=0;z<qn&&added<params.quiet;z++){
const w=QW[z];
if(stamp[w]===stampId||!structural(w))continue;
stamp[w]=stampId;
if(!wallMaps(w,t,ply))continue;
const sc=-evalFor(u,ply+1);
setWall(w,false);
L[n]=100+w;S[n]=sc;n++;added++;
}
nw[t]++;
}
if(params.plans&&nw[t]&&depth>=params.planDepth){
const pc=planCandidates(ply,u,Du,params.planK,PLT);let added=0;
nw[t]--;
for(let z=0;z<pc&&added<params.planK;z++){
const w=PLT[z];
if(!wallMaps(w,t,ply))continue;
const sc=-evalFor(u,ply+1);
setWall(w,false);
L[n]=100+w;S[n]=sc;n++;added++;
}
nw[t]++;
}
let best=-INF,bestM=-1;const alpha0=alpha;
for(let i=0;i<n;i++){
let bi=i;for(let q=i+1;q<n;q++)if(S[q]>S[bi])bi=q;
if(bi!==i){const tl=L[i];L[i]=L[bi];L[bi]=tl;const ts=S[i];S[i]=S[bi];S[bi]=ts}
const m=L[i];
let nh1=h1^Z1s,nh2=h2^Z2s,v;
if(m<100){
pos[t]=m;
nh1^=Z1p[t][a]^Z1p[t][m];nh2^=Z2p[t][a]^Z2p[t][m];
dp[0][ply+1]=dp[0][ply];dp[1][ply+1]=dp[1][ply];
lastWall[ply+1]=lw;
}else{
const w=m-100;
if(!wallMaps(w,t,ply))continue;
nw[t]--;
nh1^=Z1w[w]^Z1n[t][nw[t]+1]^Z1n[t][nw[t]];nh2^=Z2w[w]^Z2n[t][nw[t]+1]^Z2n[t][nw[t]];
lastWall[ply+1]=ply+1;
}
if(i===0)v=-node(u,depth-1,-beta,-alpha,ply+1,nh1,nh2);
else{
const red=(params.lmr&&depth>=3&&i>=params.lmrFrom&&m>=100)?1:0;
v=-node(u,depth-1-red,-alpha-1,-alpha,ply+1,nh1,nh2);
if(red&&v>alpha)v=-node(u,depth-1,-alpha-1,-alpha,ply+1,nh1,nh2);
if(v>alpha&&v<beta)v=-node(u,depth-1,-beta,-alpha,ply+1,nh1,nh2);
}
if(m<100)pos[t]=a;else{setWall(m-100,false);nw[t]++}
if(v>best){best=v;bestM=m}
if(v>alpha)alpha=v;
if(alpha>=beta)break;
}
if(bestM<0)return evalFor(t,ply);
let sv=best;
if(sv>WIN-200)sv+=ply;else if(sv<-WIN+200)sv-=ply;
if(td[idx]<=depth||tk[idx]!==h2){tk[idx]=h2;tv[idx]=sv;td[idx]=depth;tm[idx]=bestM;tf[idx]=best<=alpha0?2:best>=beta?1:0}
return best;
}

function hashOf(t){
let h1=t?Z1s:0,h2=t?Z2s:0;
for(let p=0;p<2;p++){h1^=Z1p[p][pos[p]]^Z1n[p][nw[p]];h2^=Z2p[p][pos[p]]^Z2n[p][nw[p]]}
for(let w=0;w<64;w++){if(HW[w]){h1^=Z1w[w];h2^=Z2w[w]}if(VW[w]){h1^=Z1w[64+w];h2^=Z2w[64+w]}}
return [h1,h2];
}
function loadState(s){
BLK.fill(0);AD.set(NB);HW.fill(0);VW.fill(0);
for(const w of s.w){const o=w[0]==="V"?1:0,k=id(w.slice(1));setWall(o*64+y(k)*8+x(k),true)}
pos[0]=s.p[0];pos[1]=s.p[1];nw[0]=s.n[0];nw[1]=s.n[1];
}
const decode=m=>m<100?m:((m-100)>>6?"V":"H")+L[(m-100)&7]+(((m-100)>>3&7)+1);

function think(s,i,ms,maxDepth,full){
loadState(s);
tk.fill(0);tf.fill(-1);
nodes=0;endTime=performance.now()+ms;
const h0=hashOf(i);
// positions reached since the last wall, for repetition detection
rootHist=[];
{
const hs=s.h,steps=hs[0].length+hs[1].length-2;
if(steps>0){
// moves alternate, so the player who moved first after the last wall follows from parity
const m0=steps%2?1-i:i,keep=[pos[0],pos[1]];
for(let k=0;k<steps;k++){
const a0=Math.ceil(k/2),a1=Math.floor(k/2);
pos[m0]=hs[m0][a0];pos[1-m0]=hs[1-m0][a1];
rootHist.push(hashOf(k%2?1-m0:m0));
}
pos[0]=keep[0];pos[1]=keep[1];
}
}
bfsGoal(pool[0],0);bfsGoal(pool[1],1);
dp[0][0]=pool[0];dp[1][0]=pool[1];
lastWall[0]=-1;pk1[0]=h0[0];pk2[0]=h0[1];
const j=1-i,a=pos[i],b=pos[j];
const L0=[];
const pm=new Int8Array(8),np=pawnMoves(a,b,pm);
for(let k=0;k<np;k++)L0.push({m:pm[k],v:-INF});
if(nw[i]){
stampId++;
const Dt=dp[i][0],Du=dp[j][0];
cone(0,j,b,Du);cone(0,i,a,Dt);
const tmp=new Int16Array(200);
const c=addCandidates(0,j,Du,tmp,0);
for(let k=0;k<c;k++){
const w=tmp[k];
if(wallMaps(w,i,0)){setWall(w,false);L0.push({m:100+w,v:-INF})}
}
if(params.quiet&&params.quietRoot){
const qn=quietList();
for(let z=0;z<qn;z++){
const w=QW[z];
if(stamp[w]===stampId||!structural(w))continue;
stamp[w]=stampId;
if(wallMaps(w,i,0)){setWall(w,false);L0.push({m:100+w,v:-INF})}
}
}
if(params.plans){
const pc=planCandidates(0,j,Du,params.planRootK,PLT);let added=0;
for(let z=0;z<pc&&added<params.planRootK;z++){
const w=PLT[z];
if(wallMaps(w,i,0)){setWall(w,false);L0.push({m:100+w,v:-INF});added++}
}
}
}
// static ordering of root moves
dp[0][1]=dp[0][0];dp[1][1]=dp[1][0];
for(const r of L0){
if(r.m<100){
pos[i]=r.m;dp[0][1]=dp[0][0];dp[1][1]=dp[1][0];
r.s=-evalFor(j,1);pos[i]=a;
}else{
wallMaps(r.m-100,i,0);nw[i]--;r.s=-evalFor(j,1);nw[i]++;setWall(r.m-100,false);
}
r.v=r.s;
}
L0.sort((p,q)=>q.s-p.s);
let result={m:L0[0].m,depth:1,score:L0[0].s};
let done=1;
if(maxDepth<=1||L0.length===1)return {...result,nodes,list:L0,done};
try{
for(let d=2;d<=maxDepth;d++){
let alpha=-INF,bestIdx=-1,bestV=-INF;
for(let k=0;k<L0.length;k++){
const r=L0[k],m=r.m;
let nh1=h0[0]^Z1s,nh2=h0[1]^Z2s;
if(m<100){
pos[i]=m;nh1^=Z1p[i][a]^Z1p[i][m];nh2^=Z2p[i][a]^Z2p[i][m];
dp[0][1]=dp[0][0];dp[1][1]=dp[1][0];lastWall[1]=-1;
}else{
const w=m-100;
wallMaps(w,i,0);nw[i]--;
nh1^=Z1w[w]^Z1n[i][nw[i]+1]^Z1n[i][nw[i]];nh2^=Z2w[w]^Z2n[i][nw[i]+1]^Z2n[i][nw[i]];
lastWall[1]=1;
}
let v;
try{
if(full)v=-node(j,d-1,-INF,INF,1,nh1,nh2);
else if(k===0)v=-node(j,d-1,-INF,-alpha,1,nh1,nh2);
else{
v=-node(j,d-1,-alpha-1,-alpha,1,nh1,nh2);
if(v>alpha)v=-node(j,d-1,-INF,-alpha,1,nh1,nh2);
}
}finally{
if(m<100)pos[i]=a;else{setWall(m-100,false);nw[i]=s.n[i]}
}
r.v=v;
if(v>alpha){alpha=v;bestV=v;bestIdx=k;result={m,depth:d,score:v}}
}
// best first for the next iteration, others by value
const top=L0[bestIdx];
L0.sort((p,q)=>q.v-p.v);
if(L0[0]!==top){L0.splice(L0.indexOf(top),1);L0.unshift(top)}
done=d;
if(Math.abs(result.score)>WIN-200)break;
if(performance.now()-(endTime-ms)>ms*0.5)break;
}
}catch(e){if(e!==TIMEOUT)throw e;
// restore any state disturbed by the timeout
loadState(s);
}
return {...result,nodes,list:L0,done};
}

/*BOOK*/const BOOK={"1|31,49|9,10|HE3":"HE6","1|31,48|7,9|HE3HE4HG3VD4":"C6","1|31,48|6,8|HE3HE4HF5HG3VD4VG4":"VD2","1|31,48|8,10|HE3VE4":"HD5","1|33,56|6,8|HE3HE4HF5HG3VD4VG4":"HD6","1|42,57|5,7|HC5HE3HE4HE6HF5HG3VD4VG4":"HC6","1|40,48|9,10|HE3":"HE6","1|31,48|7,9|HD4HE3VC5VF4":"E6"};/*ENDBOOK*/
function choose(s,i,ms=3000,level=3){
let start=performance.now(),j=1-i,A=s.p[i],B=s.p[j],h=s.h[i];
let available=moves(s,i),winning=available.find(a=>goal(a,i));
let result=(a,why,extra={})=>({a,why,depth:0,nodes:0,time:Math.round(performance.now()-start),...extra});
if(winning!==undefined)return result(winning,"Immediate win");
if(!s.n[i]&&!s.n[j]){
let {v,d}=solve(s.g),key=j*6561+B*81;
let repeat=a=>h.slice(-10).filter(b=>b===a).length;
let cost=a=>distances(s)[i][a]*100+Math.min(65,repeat(a)*15+(a===h[h.length-2]?22:0))+Math.abs(x(a)-4);
let score=a=>-v[key+a]*(100000-d[key+a])*10000-cost(a);
let a=available.sort((a,b)=>score(b)-score(a))[0],t=i*6561+A*81+B;
return result(a,"Exact endgame",{outcome:v[t],plies:d[t]});
}
if(level===3&&params.book){
const bk=BOOK[i+"|"+s.p+"|"+s.n+"|"+s.w.slice().sort().join("")];
if(bk){const ba=/^\d+$/.test(bk)?+bk:(bk.length===2?id(bk):bk);const z=play(s,i,ba);if(typeof z!=="string")return result(ba,"Repertoire",{book:1})}
}
const maxDepth=level===0?1:level===1?1:level===2?3:40;
const vf=level===3&&params.verify?params.verifyFrac:0;
const r=think(s,i,level===2?Math.min(ms,750):ms*(1-vf),maxDepth);
if(vf&&r.list&&r.list.length>1&&Math.abs(r.score)<WIN-200){
const top=r.list.slice().sort((p,q)=>q.v-p.v).slice(0,params.verifyK).filter(c=>c.v>=r.list.reduce((m,c2)=>Math.max(m,c2.v),-INF)-params.verifyMargin);
if(top.length>1){
const save={};for(const k in params.verifyP){save[k]=params[k];params[k]=params.verifyP[k]}
let bestC=null,bestV=-INF;
try{
for(const c of top){
const s2=play(s,i,decode(c.m));if(typeof s2==="string")continue;
const o=think(s2,j,ms*vf/top.length,40);
const val=Math.min(c.v,-o.score);
if(val>bestV){bestV=val;bestC=c}
}
}finally{for(const k in save)params[k]=save[k]}
if(bestC)r.m=bestC.m;
}
}
let a;
if(level===0){const top=r.list.slice(0,3);a=decode(top[Math.floor(Math.random()*top.length)].m)}
else a=decode(r.m);
const why=level===0?"Practice":level===1?"Static evaluation":"Tactical search";
return result(a,why,{depth:r.depth,nodes:r.nodes,checked:r.list.length,score:r.score});
}
return {RS,fresh,choose,play,distances,moves,goal,name,id,walls,x,y,solve,route,dist,params,think,pawnMoves,loadState};
}
if(typeof module!=="undefined")module.exports=engine;
