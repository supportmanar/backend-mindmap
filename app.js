(function(){
const COLORS=['#4cc9f0','#f72585','#b5179e','#7209b7','#4361ee','#4895ef','#80ed99','#ffd166','#ef476f','#06d6a0','#f8961e','#90be6d','#43aa8b','#e76f51','#c77dff','#00b4d8','#ff9f1c'];
const ICONS=['🧱','💻','🗄️','🔌','📡','📨','🌐','🏠','📦','☁️','🚀','🧪','👁️','🔐','🏛️','🏁'];
const side=()=>innerWidth>700?250:0;
function norm(r,parent,ci){
  const n={name:'',desc:'',children:[],parent,collapsed:false,idx:ci};
  if(typeof r==='string')n.name=r;
  else{n.name=r[0];for(const x of r.slice(1)){if(typeof x==='string')n.desc=x;else if(Array.isArray(x))n.children=x.map((c,i)=>norm(c,n,i));}}
  n.id=(parent?parent.id+'/':'')+n.name;
  n.depth=parent?parent.depth+1:0;
  n.color=parent?(parent.depth===0?COLORS[ci+1]:parent.color):COLORS[0];
  n.icon=n.depth===0?'🧭':(n.depth===1?ICONS[ci]||'':'');
  return n;
}
const root=norm(window.RAW,null,0);
const all=[];(function c(n){all.push(n);n.children.forEach(c);})(root);
all.forEach(n=>{n.label=n.depth===1?n.name.replace(/^\d+\s*/,''):n.name;if(n.depth>=1&&n.children.length)n.collapsed=true;});
(function lv(n){n.leaves=n.children.length?n.children.flatMap(c=>{lv(c);return c.leaves;}):[n];})(root);
const leaves=root.leaves;
let learned=new Set(JSON.parse(localStorage.getItem('bm-learned')||'[]'));
const save=()=>localStorage.setItem('bm-learned',JSON.stringify([...learned]));
const done=n=>n.leaves.filter(l=>learned.has(l.id)).length;
const isLearned=n=>done(n)===n.leaves.length;
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const svg=$('map'),vp=$('viewport'),gl=$('links'),gn=$('nodes'),mm=$('mm'),mmn=$('mmn'),mmv=$('mmv');
const panel=$('panel'),crumbs=$('crumbs'),ptitle=$('ptitle'),pdesc=$('pdesc'),pstats=$('pstats'),pkids=$('pkids'),plink=$('plink'),learnedBox=$('learned'),searchEl=$('search'),resEl=$('results'),focusBox=$('focus'),sideEl=$('side');
let T={k:1,x:60,y:80},sel=null,query='',matches=[],anim=0,moved=false,mmS={s:1};
const seen=new Set();
function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function width(n){return Math.max(70,n.label.length*7.4+34+(n.icon?24:0)+(n.children.length?46:0)+(n.depth===0?20:0));}
const ROWH=38,GAP=56;
function layout(){let y=0;
  (function w(n,x){n.w=width(n);n.x=x;
    if(!n.children.length||n.collapsed){n.y=y;y+=ROWH;}
    else{n.children.forEach(c=>w(c,x+n.w+GAP));n.y=(n.children[0].y+n.children[n.children.length-1].y)/2;}
  })(root,0);}
function vis(n){return !n.parent||(!n.parent.collapsed&&vis(n.parent));}
function branchOf(n){while(n&&n.depth>1)n=n.parent;return n&&n.depth===1?n:null;}
function render(){
  layout();gl.innerHTML='';gn.innerHTML='';
  const path=new Set();for(let p=sel;p;p=p.parent)path.add(p.id);
  const br=sel?branchOf(sel):null,q=query.toLowerCase();
  all.forEach(n=>{if(!vis(n))return;
    const faded=br&&n.depth>0&&branchOf(n)!==br;
    if(n.parent){const p=n.parent,x1=p.x+p.w,y1=p.y,x2=n.x,y2=n.y,mx=(x1+x2)/2;
      el('path',{class:'link'+(path.has(n.id)?' on':'')+(faded?' faded':''),d:`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`,stroke:n.color},gl);}
    const L=isLearned(n),hit=q&&n.name.toLowerCase().includes(q),h=n.depth===0?34:28;
    const g=el('g',{class:'node'+(n.depth===0?' root':'')+(L?' learned':'')+(hit?' hit':'')+(faded?' faded':'')+(sel===n?' sel':'')+(seen.has(n.id)?'':' enter'),transform:`translate(${n.x},${n.y-h/2})`},gn);
    seen.add(n.id);
    el('title',{},g).textContent=n.desc||n.name;
    el('rect',{width:n.w,height:h,rx:h/2,fill:L?n.color:n.color+'26',stroke:n.color},g);
    el('text',{x:14,y:h/2+5},g).textContent=(L?'✓ ':'')+(n.icon?n.icon+' ':'')+n.label;
    if(n.children.length)el('text',{class:'badge',x:n.w-12,y:h/2+4,'text-anchor':'end'},g).textContent=n.collapsed?'▸ '+n.leaves.length:'▾';
    g.addEventListener('click',e=>{e.stopPropagation();if(!moved)onNode(n);});
  });
  progress();minimap();
}
function progress(){
  const p=Math.round(done(root)/leaves.length*100);
  $('bar').style.width=p+'%';$('pct').textContent=p+'% learned';
  const br=sel?branchOf(sel):null;
  items.forEach(([b,d])=>{const x=done(b);d.querySelector('.ct').textContent=x+'/'+b.leaves.length;d.querySelector('i').style.width=(x/b.leaves.length*100)+'%';d.classList.toggle('active',b===br);});
}
function apply(){vp.setAttribute('transform',`translate(${T.x},${T.y}) scale(${T.k})`);mmView();}
function minimap(){
  const vs=all.filter(vis),W=190,H=120;
  const maxX=Math.max(...vs.map(n=>n.x+n.w)),maxY=Math.max(...vs.map(n=>n.y))+20;
  const s=Math.min(W/maxX,H/maxY);mmS={s};mmn.innerHTML='';
  vs.forEach(n=>el('rect',{x:n.x*s,y:(n.y-6)*s,width:Math.max(2,n.w*s),height:Math.max(2,12*s),rx:1,fill:n.color,opacity:sel===n?1:.65},mmn));
  mmView();
}
function mmView(){const s=mmS.s;mmv.setAttribute('x',-T.x/T.k*s);mmv.setAttribute('y',-T.y/T.k*s);mmv.setAttribute('width',innerWidth/T.k*s);mmv.setAttribute('height',innerHeight/T.k*s);}
function fit(){
  const vs=all.filter(vis);
  const maxX=Math.max(...vs.map(n=>n.x+n.w)),maxY=Math.max(...vs.map(n=>n.y));
  const k=Math.min(1,(innerWidth-side()-100)/maxX,(innerHeight-140)/Math.max(maxY,1));
  T={k,x:side()+40,y:Math.max(80,(innerHeight-maxY*k)/2)};apply();
}
function goTo(n,instant){
  const k=Math.min(1.1,Math.max(T.k,.8)),tx=side()+50-n.x*k,ty=innerHeight/2-n.y*k;
  if(instant){T={k,x:tx,y:ty};apply();return;}
  const s={...T},t0=performance.now(),id=++anim;
  (function step(now){if(id!==anim)return;const p=Math.min(1,(now-t0)/450),e=1-Math.pow(1-p,3);
    T={k:s.k+(k-s.k)*e,x:s.x+(tx-s.x)*e,y:s.y+(ty-s.y)*e};apply();if(p<1)requestAnimationFrame(step);})(t0);
}
function reveal(n){
  const chain=[];for(let p=n;p;p=p.parent)chain.unshift(p);
  chain.forEach(a=>{if(a.parent&&focusBox.checked)a.parent.children.forEach(s=>{if(s!==a)s.collapsed=true;});a.collapsed=false;});
}
function select(n){sel=n;updatePanel();render();goTo(n);}
function open(n){reveal(n);select(n);}
function onNode(n){
  if(n.children.length&&n!==root){
    if(n.collapsed)reveal(n);
    else if(sel===n)n.collapsed=true;
  }
  select(n);
}
function updatePanel(){
  const n=sel;if(!n){panel.classList.add('hidden');return;}
  panel.classList.remove('hidden');
  const path=[];for(let p=n.parent;p;p=p.parent)path.unshift(p.label);
  crumbs.textContent=path.join(' › ');ptitle.textContent=(n.icon?n.icon+' ':'')+n.label;
  pdesc.textContent=n.desc||(n.children.length?'Contains '+n.leaves.length+' topics.':'Learn the basics, build something small, then compare it with alternatives.');
  pstats.textContent=done(n)+' / '+n.leaves.length+' learned';
  learnedBox.checked=isLearned(n);
  pkids.innerHTML='';
  n.children.forEach(c=>{const b=document.createElement('button');b.textContent=(isLearned(c)?'✓ ':'')+c.label;b.style.setProperty('--c',c.color);b.onclick=()=>open(c);pkids.appendChild(b);});
  plink.href='https://www.google.com/search?q='+encodeURIComponent(n.name+' backend tutorial');
}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600);}
function setLearned(n,on){
  n.leaves.forEach(l=>on?learned.add(l.id):learned.delete(l.id));save();updatePanel();render();
  const b=branchOf(n);if(on&&b&&isLearned(b))toast('🎉 Branch complete: '+b.label);
  if(on&&done(root)===leaves.length)toast('🏆 You finished the whole map!');
}
learnedBox.onchange=()=>{if(sel)setLearned(sel,learnedBox.checked);};
function next(){const l=leaves.find(x=>!learned.has(x.id));if(!l){toast('🎉 Everything learned!');return;}open(l);}
const list=$('list'),items=[];
root.children.forEach(b=>{
  const d=document.createElement('div');d.className='item';
  d.innerHTML='<span class="ic">'+b.icon+'</span><span class="nm"></span><span class="ct"></span><div class="pb"><i></i></div>';
  d.querySelector('.nm').textContent=b.label;d.style.setProperty('--c',b.color);
  d.onclick=()=>{open(b);sideEl.classList.remove('show');};
  list.appendChild(d);items.push([b,d]);
});
let drag=null,mmDrag=false,sx=0,sy=0;
svg.addEventListener('pointerdown',e=>{anim++;moved=false;sx=e.clientX;sy=e.clientY;drag={x:e.clientX-T.x,y:e.clientY-T.y};});
function mmGo(e){const r=mm.getBoundingClientRect(),s=mmS.s;T.x=(innerWidth+side())/2-((e.clientX-r.left)/s)*T.k;T.y=innerHeight/2-((e.clientY-r.top)/s)*T.k;apply();}
mm.addEventListener('pointerdown',e=>{anim++;mmDrag=true;mmGo(e);});
addEventListener('pointermove',e=>{
  if(mmDrag){mmGo(e);return;}
  if(drag){if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>5)moved=true;T.x=e.clientX-drag.x;T.y=e.clientY-drag.y;apply();}
});
addEventListener('pointerup',()=>{drag=null;mmDrag=false;setTimeout(()=>moved=false,0);});
svg.addEventListener('wheel',e=>{e.preventDefault();anim++;const f=e.deltaY<0?1.1:.9,nk=Math.min(2.5,Math.max(.25,T.k*f));
  T.x=e.clientX-(e.clientX-T.x)*(nk/T.k);T.y=e.clientY-(e.clientY-T.y)*(nk/T.k);T.k=nk;apply();},{passive:false});
addEventListener('resize',apply);
$('close').onclick=()=>{sel=null;updatePanel();render();};
$('menu').onclick=()=>sideEl.classList.toggle('show');
$('fit').onclick=fit;
$('next').onclick=next;
$('expand').onclick=()=>{all.forEach(n=>n.collapsed=false);render();fit();};
$('overview').onclick=()=>{all.forEach(n=>n.collapsed=n.depth>=1&&n.children.length>0);sel=null;updatePanel();render();fit();};
$('reset').onclick=()=>{if(confirm('Reset all progress?')){learned.clear();save();updatePanel();render();}};
searchEl.oninput=e=>{
  query=e.target.value.trim();resEl.innerHTML='';matches=[];
  if(query){matches=all.filter(n=>n.depth>0&&n.name.toLowerCase().includes(query.toLowerCase())).slice(0,8);
    matches.forEach(n=>{const d=document.createElement('div');const p=[];for(let x=n.parent;x&&x.depth>0;x=x.parent)p.unshift(x.label);
      d.textContent=n.label;const s=document.createElement('small');s.textContent=p.join(' › ');d.appendChild(s);
      d.onclick=()=>{open(n);resEl.innerHTML='';};resEl.appendChild(d);});}
  render();
};
addEventListener('keydown',e=>{
  if(e.target===searchEl){
    if(e.key==='Escape'){searchEl.value='';query='';matches=[];resEl.innerHTML='';searchEl.blur();render();}
    else if(e.key==='Enter'&&matches[0]){open(matches[0]);resEl.innerHTML='';searchEl.blur();}
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const n=sel||root,k=e.key;let h=true;
  const sib=d=>{const s=n.parent?n.parent.children:[];const t=s[s.indexOf(n)+d];if(t)select(t);};
  if(k==='ArrowRight'){if(!sel)select(root);else if(n.children.length){if(n.collapsed)open(n);else select(n.children[0]);}}
  else if(k==='ArrowLeft'){if(n.children.length&&!n.collapsed&&n!==root){n.collapsed=true;select(n);}else if(n.parent)select(n.parent);}
  else if(k==='ArrowDown')sib(1);
  else if(k==='ArrowUp')sib(-1);
  else if(k==='Enter'||k===' '){sel?onNode(n):select(root);}
  else if(k==='l'||k==='L'){if(sel)setLearned(sel,!isLearned(sel));}
  else if(k==='n'||k==='N')next();
  else if(k==='f'||k==='F')fit();
  else if(k==='/'){searchEl.focus();}
  else if(k==='Escape'){sel=null;updatePanel();render();}
  else h=false;
  if(h)e.preventDefault();
});
render();fit();
})();
