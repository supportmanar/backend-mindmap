(function(){
const COLORS=['#4cc9f0','#f72585','#b5179e','#7209b7','#4361ee','#4895ef','#80ed99','#ffd166','#ef476f','#06d6a0','#f8961e','#90be6d','#43aa8b','#e76f51','#c77dff','#00b4d8','#ff9f1c'];
const ICONS=['🧱','💻','🗄️','🔌','📡','📨','🌐','🏠','📦','☁️','🚀','🧪','👁️','🔐','🏛️','🏁'];
function norm(r,parent,ci){
  const n={name:'',desc:'',children:[],parent};
  let kids=[];
  if(typeof r==='string')n.name=r;
  else{n.name=r[0];for(const x of r.slice(1)){if(typeof x==='string')n.desc=x;else if(Array.isArray(x))kids=x;}}
  n.id=(parent?parent.id+'/':'')+n.name;
  n.depth=parent?parent.depth+1:0;
  n.color=parent?(parent.depth===0?COLORS[ci+1]:parent.color):COLORS[0];
  n.icon=n.depth===0?'🧭':(n.depth===1?ICONS[ci]||'':'');
  n.label=n.depth===1?n.name.replace(/^\d+\s*/,''):n.name;
  n.num=n.depth===1?(n.name.match(/^\d+/)||[''])[0].padStart(2,'0'):'';
  n.children=kids.map((c,i)=>norm(c,n,i));
  return n;
}
const root=norm(window.RAW,null,0);
const all=[];(function c(n){all.push(n);n.children.forEach(c);})(root);
(function lv(n){n.leaves=n.children.length?n.children.flatMap(c=>{lv(c);return c.leaves;}):[n];})(root);
const byId=new Map(all.map(n=>[n.id,n]));
const leaves=root.leaves;
let learned=new Set(JSON.parse(localStorage.getItem('bm-learned2')||'[]'));
const save=()=>localStorage.setItem('bm-learned2',JSON.stringify([...learned]));
const done=n=>n.leaves.filter(l=>learned.has(l.id)).length;
const isL=n=>done(n)===n.leaves.length;
const pct=n=>Math.round(done(n)/n.leaves.length*100);
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const href=n=>n===root?'#':'#'+encodeURIComponent(n.id);
const go=n=>{location.hash=n===root?'':encodeURIComponent(n.id);};
function branchOf(n){while(n&&n.depth>1)n=n.parent;return n&&n.depth===1?n:null;}
let flash=null;
function current(){
  let n=byId.get(decodeURIComponent(location.hash.slice(1)))||root;
  if(!n.children.length){flash=n.id;n=n.parent;}
  return n;
}
function card(c){
  const sub=c.desc||(c.children.slice(0,4).map(x=>x.label).join(', ')+(c.children.length>4?'…':''));
  const kind=c.children.some(x=>x.children.length)?'sections':'topics';
  return '<a class="card" href="'+href(c)+'" style="--c:'+c.color+'">'+(c.num?'<span class="num">'+c.num+'</span>':'')+'<div class="ic">'+(c.icon||'📂')+'</div><h3>'+esc(c.label)+'</h3><p>'+esc(sub)+'</p><div class="meter"><i style="width:'+pct(c)+'%"></i></div><small>'+done(c)+'/'+c.leaves.length+' learned · '+c.children.length+' '+kind+'</small></a>';
}
function render(){
  const n=current();
  const path=[];for(let p=n;p;p=p.parent)path.unshift(p);
  $('crumbs').innerHTML=path.map((p,i)=>i===path.length-1?'<b>'+(i===0?'Home':esc(p.label))+'</b>':'<a href="'+href(p)+'">'+(i===0?'Home':esc(p.label))+'</a>').join(' › ');
  const cards=n.children.filter(c=>c.children.length),items=n.children.filter(c=>!c.children.length);
  let h='<section class="hero" style="--c:'+n.color+'"><div class="big">'+(n.icon||'📂')+'</div><div><h2>'+esc(n.label)+'</h2><p>'+esc(n.desc||'Contains '+n.leaves.length+' topics.')+'</p><div class="meter"><i style="width:'+pct(n)+'%"></i></div><small>'+done(n)+' / '+n.leaves.length+' topics learned</small></div>'+(n===root?'':'<button id="all" class="ghost">'+(isL(n)?'Unmark all':'Mark all learned')+'</button>')+'</section>';
  if(cards.length)h+=(n===root?'':'<h3 class="sec">Sections</h3>')+'<div class="grid">'+cards.map(card).join('')+'</div>';
  if(items.length)h+='<h3 class="sec">Checklist</h3><ul class="list">'+items.map(i=>'<li class="'+(learned.has(i.id)?'done ':'')+(flash===i.id?'flash':'')+'"><label><input type="checkbox" data-id="'+esc(i.id)+'"'+(learned.has(i.id)?' checked':'')+'><span>'+esc(i.label)+'</span></label><a target="_blank" rel="noopener" href="https://www.google.com/search?q='+encodeURIComponent(i.name+' backend tutorial')+'">Tutorial ↗</a></li>').join('')+'</ul>';
  $('app').innerHTML=h;
  document.querySelectorAll('input[data-id]').forEach(i=>i.onchange=()=>setL(byId.get(i.dataset.id),i.checked));
  const all_=$('all');if(all_)all_.onclick=()=>setL(n,!isL(n));
  if(flash){const f=document.querySelector('.flash');if(f)f.scrollIntoView({block:'center'});flash=null;}
  $('bar').style.width=pct(root)+'%';$('pct').textContent=pct(root)+'% learned';
  document.title=(n===root?'':n.label+' · ')+'Backend Mindmap';
}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600);}
function setL(n,on){
  n.leaves.forEach(l=>on?learned.add(l.id):learned.delete(l.id));save();
  const y=scrollY;render();scrollTo(0,y);
  const b=branchOf(n);if(on&&b&&isL(b))toast('🎉 Branch complete: '+b.label);
  if(on&&done(root)===leaves.length)toast('🏆 You finished the whole map!');
}
$('next').onclick=()=>{const l=leaves.find(x=>!learned.has(x.id));if(!l){toast('🎉 Everything learned!');return;}go(l);};
$('reset').onclick=e=>{e.preventDefault();if(confirm('Reset all progress?')){learned.clear();save();render();}};
const s=$('search'),r=$('results');
let matches=[];
s.oninput=()=>{
  const q=s.value.trim().toLowerCase();r.innerHTML='';matches=[];if(!q)return;
  matches=all.filter(n=>n.depth>0&&n.name.toLowerCase().includes(q)).slice(0,8);
  matches.forEach(n=>{const d=document.createElement('div');d.textContent=n.label;const sm=document.createElement('small');const p=[];for(let x=n.parent;x&&x.depth>0;x=x.parent)p.unshift(x.label);sm.textContent=p.join(' › ')||'Top level';d.appendChild(sm);d.onclick=()=>{s.value='';r.innerHTML='';go(n);};r.appendChild(d);});
};
s.onkeydown=e=>{if(e.key==='Enter'&&matches[0]){const n=matches[0];s.value='';r.innerHTML='';s.blur();go(n);}if(e.key==='Escape'){s.value='';r.innerHTML='';s.blur();}};
addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==s){e.preventDefault();s.focus();}});
addEventListener('hashchange',()=>{render();scrollTo(0,0);});
render();
})();
