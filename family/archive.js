'use strict';
(() => {
const $=s=>document.querySelector(s), main=$('#main'), results=$('#results'), query=$('#query');
let data, people, active, page, pdfUrl, busy=false;
const historyStack=[];
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function err(msg){$('#error').textContent=msg;}
async function unlock(value){
  if(busy||data)return;
  err('');
  const hex=value.trim();
  $('#secret').value='';
  if(!/^[0-9a-f]{32}$/i.test(hex))return err('Use the 32 characters on the family key line, or choose the key file.');
  if(!window.crypto?.subtle)return err('Open the archive over HTTPS in a current browser.');
  busy=true;
  let stage=0;
  try{
    const encoded=document.querySelector('#embedded');
    let bytes;
    if(encoded) bytes=bin(encoded.textContent.trim());
    else{
      const res=await fetch('./archive.bin?v=2',{credentials:'omit',cache:'no-store',redirect:'error'});
      if(!res.ok)throw Error('archive');
      bytes=new Uint8Array(await res.arrayBuffer());
    }
    stage=1;
    const key=await crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),pair=>parseInt(pair,16)),'AES-GCM',false,['decrypt']);
    const buffer=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
    stage=2;
    data=JSON.parse(new TextDecoder().decode(buffer));
    people=Object.values(data.people);
    active=data.home;
    pdfUrl=URL.createObjectURL(new Blob([bin(data.pdf)],{type:'application/pdf'}));
    delete data.pdf;
    $('#download').href=pdfUrl;
    $('#brand').textContent=data.title;
    $('#gate').hidden=true;
    $('#book').hidden=false;
    sheet=0;zoom=1;render('map',active);
  }catch(e){
    if(stage===2){lock();err('The archive could not be displayed. Refresh this page to load the latest version.');return;}
    err(stage===0?'The archive could not load. Check the connection and try again.':'This key did not open the archive. Check the key file and try again.');
  }finally{busy=false;}
}
$('#open').addEventListener('submit',e=>{e.preventDefault();unlock($('#secret').value)});
$('#choose').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';
 if(!f)return;
 if(f.size>8192)return err('Choose the small text file that came with the archive.');
 try{await unlock((await f.text()).match(/^\s*([a-f0-9]{32})\s*$/im)?.[1]||'')}catch{err('The key file could not be read.')}
};
function lock(){
  if(pdfUrl)URL.revokeObjectURL(pdfUrl);
  pdfUrl=undefined;data=null;people=null;page=null;active=null;historyStack.length=0;
  $('#book').hidden=true;$('#gate').hidden=false;
  $('#brand').textContent='';$('#download').removeAttribute('href');
  main.replaceChildren();clearSearch();err('');$('#secret').value='';$('#file').value='';
  window.scrollTo(0,0);
}
$('#lock').onclick=()=>{lock();$('#secret').focus()};
window.addEventListener('pagehide',lock);
const person=id=>data.people[id], name=id=>h(person(id).name);
const children=id=>people.filter(q=>q.parents.includes(id)).map(q=>q.id);
const partners=id=>data.unions.filter(a=>a.includes(id)).map(a=>a.find(x=>x!==id));
const stepParents=id=>data.steps.filter(pair=>pair[1]===id).map(pair=>pair[0]);
const stepKids=id=>data.steps.filter(pair=>pair[0]===id).map(pair=>pair[1]);
const sibs=id=>[...new Set([...people.filter(q=>q.id!==id&&q.parents.some(parent=>person(id).parents.includes(parent))).map(q=>q.id),...data.siblingSets.filter(s=>s.includes(id)).flat().filter(a=>a!==id)])];
const personButton=id=>'<button class="person" data-id="'+id+'"><span class="link">'+name(id)+'</span><small>'+h(person(id).role)+'</small></button>';
const node=id=>'<button class="node" data-id="'+id+'">'+name(id)+'</button>';
const tier=(label,ids,type='')=>ids.length?'<section class="group '+type+'"><h3 class="caps">'+h(label)+'</h3><div class="tier">'+ids.map(node).join('')+'</div></section>':'';
const source=n=>{
  const [title,desc,url]=data.refs[n];
  const label=url&&/^https?:\/\//i.test(url)?'<a target="_blank" rel="noreferrer noopener" href="'+h(url)+'">'+h(title)+' ↗</a>':h(title);
  return '<div class="source"><span>['+n+']</span><div>'+label+(desc?'<p>'+h(desc)+'</p>':'')+'</div></div>';
};
const read=(p,text)=>'<a href="'+pdfUrl+'#page='+parseInt(p,10)+'" target="_blank" rel="noopener noreferrer">'+h(text)+' ↗</a>';
function chart(id){
  const current=person(id), parents=current.parents, spouse=partners(id), kids=children(id), siblings=sibs(id), step=stepParents(id), sc=stepKids(id);
  const expected=parents.length?parents.some(x=>data.provisional?.some(([a,b])=>a===x&&b===id)):false;
  const possible=kids.some(x=>data.provisional?.some(([a,b])=>a===id&&b===x));
  const line='<div class="stem" aria-hidden="true"></div>';
  return '<aside class="map" aria-label="Close relatives">'+
    (parents.length?tier(expected?'Parents · family account':parents.length===1?'Recorded parent':'Parents',parents,'parents')+line:'')+
    '<div class="focus">'+name(id)+'<small>Selected person</small></div>'+
    (kids.length?line+tier(possible?'Children · family account':kids.length===1?'Child':'Children',kids,'children'):'')+
    (step.length?'<div class="extras">'+tier(data.headings[step[0]]||'Stepparent',step,'step-parents')+'</div>':'')+
    (sc.length?'<div class="stem step"></div>'+tier('Stepchildren',sc,'step-children'):'')+
    (spouse.length?'<div class="extras">'+tier(spouse.length>1?'Spouses':'Spouse on record',spouse,'spouse')+'</div>':'')+
    (siblings.length?'<div class="extras">'+tier(siblings.length===1?'Sibling':'Siblings',siblings,'siblings')+'</div>':'')+
    familyNotes(id)+'</aside>';
}
function chapters(){
  return '<section class="chapters"><h2>Stories from the archive</h2><div class="grid">'+data.chapters.map(([title,desc,p,id])=>'<div class="chapter"><span class="caps">Page '+p+'</span><h3>'+read(p,title)+'</h3><p>'+h(desc)+'</p><small><button data-id="'+id+'">View '+name(id)+' →</button></small></div>').join('')+'</div></section>';
}
function tree(id){
  const q=person(id);
  return '<div class="spread"><article class="profile"><p class="caps">'+h(q.role)+'</p><h1>'+name(id)+'</h1><div class="prose">'+q.bio.split('\n\n').map(p=>'<p>'+h(p)+'</p>').join('')+'</div>'+
    '<div class="footlinks">'+read(q.pages,'Read the history · pp. '+q.pages)+'<button class="light" data-location="'+id+'">Find on map →</button></div>'+
    stories(id)+'<details><summary>Sources and notes ('+q.sources.length+')</summary>'+q.sources.map(source).join('')+'</details></article>'+chart(id)+'</div>'+chapters();
}
const intro=(label,title,text)=>'<div class="intro"><p class="caps">'+h(label)+'</p><h1>'+h(title)+'</h1><p>'+h(text)+'</p></div>';
function cousins(){
  return intro('Family groups','The ten cousins','The five sisters and their children, grouped by mother. Choose any name to explore that person’s family.')+
    '<div class="families">'+data.sisters.map(id=>{
      const kids=children(id), adults=partners(id).sort((a,b)=>stepKids(a).length-stepKids(b).length);
      return '<div class="family" data-family="'+id+'"><div><button class="link" data-id="'+id+'">'+name(id)+'</button>'+adults.map(spouse=>'<small><button data-id="'+spouse+'">'+name(spouse)+(stepKids(spouse).length?' · stepfather':'')+'</button></small>').join('')+'</div><div class="tier">'+kids.map(node).join('')+'</div></div>';
    }).join('')+'</div><div class="footlinks">'+read(20,'See the printed chart')+'</div>';
}
function index(){
  return intro(data.subtitle,'People','Browse '+people.length+' entries by first name. The starting person is '+person(data.home).name+'. One entry preserves a place for a child whose name is unknown.')+
    '<div class="grid">'+[...people].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>personButton(p.id)).join('')+'</div>';
}
function records(){
  return intro('Research register','Sources and notes','The numbers match the family history. External links open the published source or its catalogue. Private documents are described here and remain in the family archive.')+'<div class="records">'+Object.keys(data.refs).map(source).join('')+'</div>';
}
let sheet=0,zoom=1;
function diagram(i){
 const [label,title,desc,H,nodes,edges,extra]=data.maps[i];
 const height=n=>n.length===4?88:44;
 const link=(d,s)=>'<path d="'+d+'" class="edge '+(s||'')+'"/>';
 let lines='';
 for(const [from,dests,kind] of edges){
  const a=nodes[from], x=a[0], y=a[1]+height(a);
  const to=dests.map(j=>nodes[j]);
  if(kind==='list'){
    const side=to[0][0]-99;
    lines+=link('M'+x+' '+y+' V'+(y+18)+' H'+side+' V'+(to.at(-1)[1]+22));
    for(const [cx,cy] of to)lines+=link('M'+side+' '+(cy+22)+' H'+(cx-84));
  }else{
   const band=kind==='step'?148:Math.round((y+to[0][1])/2);
   for(const [cx,cy] of to){
    const offset=kind==='step'?40:0;
    const delta=to.length===1&&x!==cx?(x<cx?-22:22):0;
    lines+=link('M'+x+' '+y+' V'+band+' H'+(cx+offset+delta)+' V'+cy,kind==='step'?'dashed':kind?'tentative':'');
   }
  }
 }
 let cards=nodes.map(([x,y,...ids])=>'<g transform="translate('+(x-84)+' '+y+')">'+ids.map((id,n)=>{
  const title=data.short[id]||person(id).name;
  const words=title.split(' '),rows=[];
  let row='';
  for(const w of words){if(row&&row.length+1+w.length>20){rows.push(row);row=''}row+=(row?' ':'')+w}
  rows.push(row);
  return '<g data-id="'+id+'" class="member '+(id===active?'selected':'')+'" role="button" tabindex="0" aria-label="'+name(id)+'" transform="translate(0 '+(44*n)+')"><title>'+name(id)+'</title><rect width="168" height="44" rx="5"/><text text-anchor="middle" x="84" y="'+(rows.length===1?27:18)+'">'+rows.map((line,j)=>'<tspan x="84" dy="'+(j?16:0)+'">'+h(line)+'</tspan>').join('')+'</text></g>'
 }).join('')+'</g>').join('');
 const tabs=data.maps.map(([lab],j)=>'<button data-sheet="'+j+'" aria-pressed="'+(i===j)+'">'+h(lab)+'</button>').join('');
 return '<div class="mapnav" aria-label="Family maps">'+tabs+'</div><div class="maptitle"><div><h1>'+h(title)+'</h1><p>'+h(desc)+'</p></div><div class="zoom"><button id="minus" aria-label="Zoom out">−</button><button id="reset">Fit</button><button id="plus" aria-label="Zoom in">+</button></div></div><div class="viewport" tabindex="0" aria-label="Scrollable family tree"><svg id="familygraph" role="group" aria-label="'+h(title)+'" viewBox="0 0 1080 '+H+'" xmlns="http://www.w3.org/2000/svg">'+lines+cards+'</svg></div>'+
 (extra?'<section class="extrashelf"><h2>'+(i===3?'Oregon family circle':i===6?'Norman’s brothers':'Related profiles')+'</h2><div class="grid">'+extra.map(personButton).join('')+'</div></section>':'')+quickGallery();
}
function fit(reset=false){
 const graph=$('#familygraph'),frame=$('.viewport');
 if(!graph||!frame)return;
 graph.style.width=(zoom*100)+'%';
 graph.style.minWidth=zoom<1?'0px':(zoom*916)+'px';
 if(reset)frame.scrollLeft=Math.max(0,(frame.scrollWidth-frame.clientWidth)/2);
}
const accents={
 ink:'M28 132Q99 103 143 66T232 22L218 62L180 76L209 75Q169 113 116 92L60 124M32 143C63 155 133 123 126 147C125 158 181 128 187 144Q210 155 242 144',
 letter:'M40 41H240V148H40ZM41 42L140 110L239 42M40 147L108 88M239 148L172 88M175 44V24H258V128H241',
 wings:'M12 101Q76 82 95 114C83 73 89 44 61 17Q122 37 135 80Q148 23 191 12Q171 59 180 86Q205 49 225 68L256 80L227 84Q194 129 153 138Q122 149 35 118L69 116Z',
 waves:'M13 135Q51 117 81 135T152 135T222 135T270 135M49 104H235L210 126H72ZM134 26L134 97H62ZM143 12V97H213Z'
};
function artwork(p){
 if(data.plates[p])return '<img loading="lazy" alt="Original printed source" src="'+data.plates[p]+'">';
 return '<svg viewBox="0 0 280 180" aria-hidden="true"><path d="'+accents[p]+'" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>';
}
function quickGallery(){
 const featured=[0,1,5,7];
 return '<section class="chapters"><h2>From the collection</h2><div class="teasers">'+featured.map(i=>{
  const [label,,title,,plate]=data.gallery[i];
  return '<button data-exhibit="'+i+'"><span class="illustration '+plate+'">'+artwork(plate)+'</span><span class="caps">'+h(label)+'</span><span class="link">'+h(title)+'</span></button>';
 }).join('')+'</div></section>';
}
function gallery(){
 return '<div class="intro"><p class="caps">The family collection</p><h1>Art, letters and inventions</h1><p>Open the original catalogues, patent drawings and newspaper pages. Select a name to return to the tree.</p></div><div class="jump">'+data.gallery.map(([lab],i)=>'<button class="light" data-exhibit="'+i+'">'+h(lab)+'</button>').join('')+'</div>'+
 data.gallery.map(([label,id,title,desc,plate,links],i)=>{
   const visual='<div class="illustration '+plate+'">'+artwork(plate)+'</div>';
   return '<section tabindex="-1" id="ex'+i+'" class="exhibit"><div><a class="print" href="'+h(links[0][2])+'" target="_blank" rel="noopener noreferrer" aria-label="Open '+h(links[0][0])+'">'+visual+'</a><button class="by" data-id="'+id+'">'+name(id)+' →</button></div><div><p class="caps">'+h(label)+'</p><h2>'+h(title)+'</h2><p class="prose">'+h(desc)+'</p><div class="out">'+links.map(([a,b,u])=>'<a href="'+h(u)+'" rel="noreferrer noopener" target="_blank"><span>'+h(a)+' ↗</span><small>'+h(b)+'</small></a>').join('')+'</div></div></section>';
 }).join('');
}
function familyNotes(id){
 let other=data.groups.filter(g=>g.ids.includes(id)).map(g=>'<div class="extras">'+tier(g.label,g.ids.filter(x=>x!==id))+'</div>').join('');
 return other;
}
function stories(id){
 let list=data.gallery.map((v,i)=>[v,i]).filter(([v])=>v[1]===id);
 return list.map(([[lab,,title],i])=>'<button class="storylink" data-exhibit="'+i+'"><span class="caps">'+h(lab)+'</span><span class="link">'+h(title)+' →</span></button>').join('');
}

function render(tab,id,view=sheet){
  sheet=view;
  page=tab;active=id;clearSearch();
  for(const b of document.querySelectorAll('nav button'))if(b.dataset.tab===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  const back='<button id="back" '+(historyStack.length?'':'disabled')+'>← Back</button>';
  main.innerHTML='<div class="bar">'+back+'<button id="start">Map from '+name(data.home)+' ↗</button></div>'+({tree,cousins,index,records,map:()=>diagram(sheet),gallery})[page](id);
  if(page==="map")fit(true);
  main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
}
function go(tab,id=active,view=sheet){
  if(tab!==page||active!==id||view!==sheet){historyStack.push([page,active,sheet]);if(historyStack.length>150)historyStack.shift();}
  render(tab,id,view);
}
function clearSearch(){query.value='';results.hidden=true;results.replaceChildren()}
query.oninput=()=>{
  if(!data)return;
  const terms=normal(query.value).split(' ').filter(Boolean);
  if(!terms.length){results.hidden=true;return}
  const matches=people.filter(p=>terms.every(t=>normal(p.name+' '+p.also+' '+p.role).includes(t)));
  results.innerHTML=matches.length?matches.map(p=>personButton(p.id)).join(''):'<small>No matching names. Try a first name or nickname.</small>';
  results.hidden=false;
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')clearSearch();
  if(['Enter',' '].includes(e.key)&&e.target.matches?.('.member')){e.preventDefault();go('tree',e.target.dataset.id);return;}
  if(!results.hidden&&document.activeElement===query&&['ArrowDown','Enter'].includes(e.key)){
    e.preventDefault();const b=results.querySelector('button');
    if(b)e.key==='Enter'?b.click():b.focus();
  }
});
document.addEventListener('click',e=>{
  if(!data)return;
  if(!e.target.closest('.finder'))clearSearch();
  const btn=e.target.closest('button,[data-id]');if(!btn)return;
  if(btn.dataset.sheet!==undefined){zoom=1;go('map',active,+btn.dataset.sheet);return}
  if(btn.dataset.location){
   const next=data.maps.findIndex(m=>m[4].some(n=>n.slice(2).includes(active))||m[6]?.includes(active));
   zoom=1;go('map',active,Math.max(0,next));
   main.querySelector('.selected,[data-id="'+active+'"]')?.scrollIntoView({inline:'center',block:'nearest'});
   return;
  }
  if(btn.dataset.exhibit!==undefined){
   const n=btn.dataset.exhibit;
   if(page!=='gallery')go('gallery');
   const t=$('#ex'+n);t.focus({preventScroll:true});t.scrollIntoView({block:'start'});return;
  }
  if(['minus','plus','reset'].includes(btn.id)){
   zoom=btn.id==='reset'?0.999:Math.min(2.2,Math.max(0.67,zoom+(btn.id==='plus'?0.25:-0.25)));
   fit(true);return;
  }
  if(btn.dataset.id)go('tree',btn.dataset.id);
  else if(btn.dataset.tab)go(btn.dataset.tab);
  else if(btn.id==='brand'||btn.id==='start'){zoom=1;go('map',data.home,0)}
  else if(btn.id==='back'&&historyStack.length)render(...historyStack.pop());
});
})();
