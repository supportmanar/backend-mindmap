(function(){
const COLORS=['#4cc9f0','#f72585','#b5179e','#7209b7','#4361ee','#4895ef','#80ed99','#ffd166','#ef476f','#06d6a0','#f8961e','#90be6d','#43aa8b','#e76f51','#c77dff','#00b4d8'];
let uid=0;
function norm(r,parent,ci){
  const n={id:'',name:'',desc:'',children:[],parent,collapsed:false};
  if(typeof r==='string'){n.name=r;}
  else{n.name=r[0];const a=r.slice(1);
    for(const x of a){if(typeof x==='string')n.desc=x;else if(Array.isArray(x))n.children=x.map((c,i)=>norm(c,n,i));}}
  n.id=(parent?parent.id+'/':'')+n.name;
  n.depth=parent?parent.depth+1:0;
  n.color=parent?(parent.depth===0?COLORS[(ci%15)+1]:parent.color):COLORS[0];
  return n;
}
function fix(r,p,i){if(typeof r==='string')return norm(r,p,i);return norm(r,p,i);}
const root=norm(window.RAW,null,0);
const all=[];(function c(n){all.push(n);n.children.forEach(c);})(root);
root.children.forEach(n=>n.children.forEach(function f(m){if(m.children.length)m.collapsed=true;}));
const leaves=all.filter(n=>!n.children.length);
let learned=new Set(JSON.parse(localStorage.getItem('bm-learned')||'[]'));
const save=()=>localStorage.setItem('bm-learned',JSON.stringify([...learned]));
const NS='http://www.w3.org/2000/svg';
const svg=document.getElementById('map'),vp=document.getElementById('viewport'),gl=document.getElementById('links'),gn=document.getElementById('nodes');
let T={k:1,x:60,y:80},sel=null,query='';
function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function width(n){return Math.max(60,n.name.length*7.4+30+(n.depth===0?20:0));}
const ROWH=34,GAP=60;
function layout(){let y=0;
  (function w(n,x){n.w=width(n);n.x=x;
    if(!n.children.length||n.collapsed){n.y=y;y+=ROWH;}
    else{n.children.forEach(c=>w(c,x+n.w+GAP));n.y=(n.children[0].y+n.children[n.children.length-1].y)/2;}
  })(root,0);}
function vis(n){return !n.parent||(!n.parent.collapsed&&vis(n.parent));}
function leavesOf(n){return n.children.length?n.children.flatMap(leavesOf):[n];}
function isLearned(n){return n.children.length?leavesOf(n).every(l=>learned.has(l.id)):learned.has(n.id);}
function render(){layout();gl.innerHTML='';gn.innerHTML='';
  const q=query.toLowerCase();
  all.forEach(n=>{if(!vis(n))return;
    if(n.parent){const p=n.parent,x1=p.x+p.w,y1=p.y,x2=n.x,y2=n.y,mx=(x1+x2)/2;
      el('path',{class:'link',d:`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`,stroke:n.color},gl);}
    const hit=q&&n.name.toLowerCase().includes(q);
    const g=el('g',{class:'node'+(n.depth===0?' root':'')+(isLearned(n)?' learned':'')+(hit?' hit':'')+(q&&!hit?' dim':'')+(sel===n?' sel':''),transform:`translate(${n.x},${n.y-13})`},gn);
    const h=n.depth===0?30:26;
    el('rect',{width:n.w,height:h,y:n.depth===0?-2:0,rx:h/2,fill:isLearned(n)?n.color:n.color+'33',stroke:n.color},g);
    const t=el('text',{x:14,y:n.depth===0?18:17},g);t.textContent=(isLearned(n)?'\u2713 ':'')+n.name;
    if(n.children.length&&n.collapsed){const b=el('text',{class:'badge',x:n.w+6,y:17},g);b.textContent='+'+leavesOf(n).length;}
    g.addEventListener('click',e=>{e.stopPropagation();select(n);if(n.children.length){n.collapsed=!n.collapsed;render();}});
  });
  progress();}
function progress(){const p=Math.round(leaves.filter(l=>learned.has(l.id)).length/leaves.length*100);
  document.getElementById('bar').style.width=p+'%';document.getElementById('pct').textContent=p+'% learned';}
function apply(){vp.setAttribute('transform',`translate(${T.x},${T.y}) scale(${T.k})`);}
function fit(){const vs=all.filter(vis);const maxX=Math.max(...vs.map(n=>n.x+n.w)),maxY=Math.max(...vs.map(n=>n.y))+30;
  const k=Math.min(1,(innerWidth-120)/maxX,(innerHeight-120)/maxY);T={k,x:40,y:80};apply();}
const panel=document.getElementById('panel');
function select(n){sel=n;panel.classList.remove('hidden');
  const path=[];for(let p=n.parent;p;p=p.parent)path.unshift(p.name);
  crumbs.textContent=path.join(' \u203a ');ptitle.textContent=n.name;
  pdesc.textContent=n.desc||(n.children.length?'Contains '+leavesOf(n).length+' topics.':'Learn the basics, build something small, then compare it with alternatives.');
  const ls=leavesOf(n);pstats.textContent=ls.filter(l=>learned.has(l.id)).length+' / '+ls.length+' learned';
  learnedBox.checked=isLearned(n);
  plink.href='https://www.google.com/search?q='+encodeURIComponent(n.name+' backend tutorial');render();}
const crumbs=document.getElementById('crumbs'),ptitle=document.getElementById('ptitle'),pdesc=document.getElementById('pdesc'),pstats=document.getElementById('pstats'),plink=document.getElementById('plink'),learnedBox=document.getElementById('learned');
learnedBox.onchange=()=>{if(!sel)return;leavesOf(sel).forEach(l=>learnedBox.checked?learned.add(l.id):learned.delete(l.id));save();select(sel);};
document.getElementById('close').onclick=()=>{panel.classList.add('hidden');sel=null;render();};
svg.addEventListener('click',()=>{});
let drag=null;
svg.addEventListener('pointerdown',e=>{drag={x:e.clientX-T.x,y:e.clientY-T.y};});
addEventListener('pointermove',e=>{if(drag){T.x=e.clientX-drag.x;T.y=e.clientY-drag.y;apply();}});
addEventListener('pointerup',()=>drag=null);
svg.addEventListener('wheel',e=>{e.preventDefault();const f=e.deltaY<0?1.1:0.9,nk=Math.min(2.5,Math.max(.25,T.k*f));
  T.x=e.clientX-(e.clientX-T.x)*(nk/T.k);T.y=e.clientY-(e.clientY-T.y)*(nk/T.k);T.k=nk;apply();},{passive:false});
document.getElementById('expand').onclick=()=>{all.forEach(n=>n.collapsed=false);render();fit();};
document.getElementById('collapse').onclick=()=>{all.forEach(n=>n.collapsed=n.depth>=1&&n.children.length>0);root.collapsed=false;render();fit();};
document.getElementById('fit').onclick=fit;
document.getElementById('reset').onclick=()=>{if(confirm('Reset all progress?')){learned.clear();save();render();}};
document.getElementById('search').oninput=e=>{query=e.target.value.trim();
  if(query){all.forEach(n=>n.collapsed=true);root.collapsed=false;
    all.filter(n=>n.name.toLowerCase().includes(query.toLowerCase())).forEach(n=>{for(let p=n.parent;p;p=p.parent)p.collapsed=false;});}
  render();};
render();fit();
})();
