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
      const res=await fetch('./archive.bin?v=3',{credentials:'omit',cache:'no-store',redirect:'error'});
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
    sheet=0;zoom=1;sessionStart();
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
  pdfUrl=undefined;data=null;people=null;page=null;active=null;historyStack.length=0;forward=[];viewHistory=[];trail='';storyKey='';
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
const intro=(label,title,text)=>'<div class="intro"><p class="caps">'+h(label)+'</p><h1>'+h(title)+'</h1><p>'+h(text)+'</p></div>';
function cousins(){
  return intro('Family groups','The ten cousins','The five sisters and their children, grouped by mother. Choose any name to explore that person’s family.')+
    '<div class="families">'+data.sisters.map(id=>{
      const kids=children(id), adults=partners(id).sort((a,b)=>stepKids(a).length-stepKids(b).length);
      return '<div class="family" data-family="'+id+'"><div><button class="link" data-id="'+id+'">'+name(id)+'</button>'+adults.map(spouse=>'<small><button data-id="'+spouse+'">'+name(spouse)+(stepKids(spouse).length?' · stepfather':'')+'</button></small>').join('')+'</div><div class="tier">'+kids.map(node).join('')+'</div></div>';
    }).join('')+'</div><div class="footlinks">'+read(20,'See the printed chart')+'</div>';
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
 const tabs='<button data-tab="cousins">Cousin list</button>'+data.maps.map(([lab],j)=>'<button data-sheet="'+j+'" aria-pressed="'+(i===j)+'">'+h(lab)+'</button>').join('');
 return '<div class="mapnav" aria-label="Family maps">'+tabs+'</div><div class="maptitle"><div><h1>'+h(title)+'</h1><p>'+h(desc)+'</p></div><div class="zoom"><button id="minus" aria-label="Zoom out">−</button><button id="reset">Fit</button><button id="plus" aria-label="Zoom in">+</button></div></div><div class="viewport" tabindex="0" aria-label="Scrollable family tree"><svg id="familygraph" role="group" aria-label="'+h(title)+'" viewBox="0 0 1080 '+H+'" xmlns="http://www.w3.org/2000/svg">'+lines+cards+'</svg></div>'+
 (extra?'<section class="extrashelf"><h2>'+(i===3?'Extended family':i===6?'Brothers':'Related profiles')+'</h2><div class="grid">'+extra.map(personButton).join('')+'</div></section>':'')+quickGallery();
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
 const featured=[0,1,5,9];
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
const stamp=id=>{
 const pub=(data.short[id]||person(id).name).split(' · ')[0].replace(/[“”]/g,'').trim().split(/\s+/);
 return h((pub[0][0]+(pub.length>1?pub.at(-1)[0]:'')).toUpperCase());
};
const portrait=id=>'<span aria-hidden="true" class="seal c'+(person(id).name.charCodeAt(0)%5)+'">'+stamp(id)+'</span>';
const chip=id=>'<button class="relative" data-id="'+id+'">'+portrait(id)+'<span>'+name(id)+'</span></button>';
const badges=ids=>ids.map(chip).join('');
const storyFor=key=>data.stories.find(s=>s.key===key);
const isLead=id=>data.research.includes(id);
const gName=id=>h(data.short[id]||person(id).name);
function route(id){
 const first=isLead(id)?data.research.at(-1):data.home;
 if(id===first)return [id];
 const queue=[[first]], visited=new Set([first]);
 for(const path of queue){
  const x=path.at(-1);
  for(const next of [...person(x).parents,...children(x),...sibs(x),...partners(x),...stepParents(x),...stepKids(x)]){
   if(visited.has(next))continue;
   if(next===id)return path.concat(next);
   visited.add(next);queue.push(path.concat(next));
  }
 }
 return [id];
}
function pathline(id){
 const list=route(id);
 const label=isLead(id)?'Research branch':list.length===1&&id!==data.home?'Family group':'Family path';
 return '<div class="pathline"><span>'+label+'</span>'+list.map((x,i)=>'<button data-id="'+x+'" '+(i===list.length-1?'aria-current="true"':'')+'>'+gName(x)+'</button>').join('<i>›</i>')+'</div>';
}
const treeTile=(x,compact=false)=>'<button class="tile '+(compact?'mini':'')+'" data-id="'+x+'" title="'+name(x)+'">'+portrait(x)+'<span>'+gName(x)+'</span></button>';
function lines(id){
 const current=person(id),parents=current.parents,kids=children(id),sib=sibs(id),partnersHere=partners(id),step=stepParents(id),sc=stepKids(id);
 const possible=(a,b)=>data.provisional.some(([x,y])=>x===a&&y===b);
 const top=parents.length?'<div class="caps treecap">'+(parents.some(a=>possible(a,id))?'Parents · family account':parents.some(a=>person(a).parents.length)?'Grandparents & parents':parents.length===1?'Recorded parent':'Parents')+'</div><div class="treeparents '+(parents.length===1?'one':'')+'">'+parents.map(a=>{
  const gp=person(a).parents;
  return '<div class="parentbranch">'+(gp.length?'<div class="grand">'+gp.map(x=>treeTile(x,true)).join('')+'</div><div class="string '+(gp.some(x=>possible(x,a))?'tent':'')+'"></div>':'')+treeTile(a)+'</div>';
 }).join('')+'</div><div class="bridge '+(parents.length===2?'two':'')+'"></div>':'';
 const bottom=kids.length?'<div class="string"></div><div class="caps treecap">'+(kids.some(x=>possible(id,x))?'Children · family account':kids.length>1?'Children':'Child')+'</div><div class="kidrow children">'+kids.map(x=>treeTile(x)).join('')+'</div>':'';
 const line=(label,ids,cl)=>ids.length?'<div class="relation '+cl+'"><h3 class="caps">'+h(label)+'</h3><div>'+badges(ids)+'</div></div>':'';
 const others=data.groups.filter(g=>g.ids.includes(id)).map(g=>line(g.label,g.ids.filter(x=>x!==id),'circle')).join('');
 const preset=data.maps.findIndex(m=>m[4].some(n=>n.slice(2).includes(id))||m[6]?.includes(id));
 return '<section class="connections" aria-label="Explore relatives"><div class="panelhead"><h2>Family tree</h2><button class="light" data-sheet="'+Math.max(0,preset)+'">Branch map ↗</button></div>'+
  '<div class="canopy">'+top+'<div class="selectedcard">'+portrait(id)+'<div><small>Selected</small>'+name(id)+'</div></div>'+bottom+'</div>'+
  '<div class="relatives">'+line(partnersHere.length===1?'Spouse':'Spouses',partnersHere,'spouse')+line(data.headings[step[0]]||'Stepparent',step,'step-parents')+
  line('Stepchildren',sc,'step-children')+line(sib.length===1?'Sibling':'Siblings',sib,'siblings')+others+'</div>'+
  '<div class="switches"><button data-tab="cousins">Ten cousins</button><button data-sheet="3">'+h(data.maps[3][0])+'</button><button data-story="plymouth">'+h(data.maps[7][0])+'</button></div></section>';
}
const evidence=(refs,label='Sources')=>'<details><summary>'+label+' · '+refs.length+'</summary>'+refs.map(source).join('')+'</details>';
const plateIndex={fog:0,art:0,crystal:1,radio:3,oregon:4,pigeons:5,norm:6,plymouth:7,frances:8,harvard:9,reports:9};
function evidencePath(){
 const rows=data.proof.map(([id,title,note])=>{
  if(id==='?')return '<li class="missing"><b>'+h(title)+'</b>'+h(note)+'</li>';
  const content='<span><strong>'+(id?name(id):h(title))+'</strong><small>'+h(note)+'</small></span>';
  return '<li><button '+(id?'data-id="'+id+'"':'data-exhibit="7"')+'>'+(id?portrait(id):'<span class="seal c1" aria-hidden="true">WB</span>')+content+'<i>›</i></button></li>';
 });
 return '<section class="proofpath"><div class="caps">Proposed line · two gaps</div><ol>'+rows.join('')+'</ol><div class="actions"><button class="mainact" data-sheet="7">Research tree ↗</button><button data-exhibit="9">Class reports ↗</button>'+read('34','View original page')+'</div></section>';
}
function articleBlock(k,expanded=false){
 const s=storyFor(k),idx=plateIndex[k];
 const blocks=s.items.map(([a,b])=>'<section class="storypart"><h3>'+h(a)+'</h3><p>'+h(b).replace(/\[[\d, –-]+\]/g,m=>'<sup>'+m+'</sup>')+'</p></section>').join('');
 const mark=k==='harvard'||k==='reports'?'<div class="actions">'+read('34','View original page')+'<button data-exhibit="9">Both reports ↗</button></div>':idx===undefined?'':'<button class="evidenceLink" data-exhibit="'+idx+'">'+artwork(s.plate)+'<span>Explore original records ↗</span></button>';
 return '<article class="longread"><div class="caps">'+h(s.tag)+'</div><h2>'+h(s.title)+'</h2><p class="deck">'+h(s.deck)+'</p>'+(k==='plymouth'?evidencePath():'')+mark+
  blocks+'<div class="storyfamily"><div class="caps">Explore people in this story</div>'+badges([...new Set([s.who,...s.related])])+'</div>'+
  evidence(s.refs,'Story sources')+'</article>';
}
const preview=(s,small=false)=>'<button class="preview '+(small?'reduced':'')+'" data-story="'+h(s.key)+'"><span class="illustration '+s.plate+'">'+artwork(s.plate)+'</span><span class="copy"><span class="caps">'+h(s.tag)+'</span><strong>'+h(s.title)+'</strong>'+(small?'':'<span class="synopsis">'+h(s.deck)+'</span>')+'</span></button>';
function tree(id){
 const q=person(id), chapters=q.stories, links=data.gallery.map((g,i)=>[g,i]).filter(([g])=>g[1]===id);
 const branch=isLead(id)?'<aside class="caution">North Brookfield research family. The link to the present family is unproved. <button data-sheet="7">See the evidence map →</button></aside>':'';
 const bio='<div class="prose">'+q.bio.split('\n\n').map(b=>'<p>'+h(b)+'</p>').join('')+'</div>';
 const other=chapters.slice(1).map(key=>preview(storyFor(key),true)).join('');
 return '<div class="mobileview"><button data-mobile="tree" aria-pressed="true">Tree</button><button data-mobile="bio" aria-pressed="false">Read profile</button></div><div class="explorer" data-mode="tree">'+lines(id)+
   '<section class="dossier profile" aria-label="Person and stories">'+branch+'<div class="identity">'+portrait(id)+'<div><p class="caps">'+h(q.role)+'</p><h1>'+name(id)+'</h1></div></div>'+bio+
   '<div class="actions"><button class="mainact" data-scroll="reading">Read '+chapters.length+(chapters.length===1?' family story':' family stories')+' ↓</button><button data-scroll="proof">'+q.sources.length+(q.sources.length===1?' source':' sources')+'</button>'+
   (links.length?'<button data-exhibit="'+links[0][1]+'">Gallery ↗</button>':'')+'</div>'+
   '<div id="reading"><div class="rlined"><span>Family stories</span></div>'+articleBlock(chapters[0])+ (other?'<h3 class="further">More from this branch</h3><div class="nextreads">'+other+'</div>':'')+'</div>'+
   '<div id="proof">'+evidence(q.sources,'Profile sources')+read(q.pages,'Read the book · pp. '+q.pages)+'</div></section></div>';
}
function collection(){
 return intro('Family library','Stories','Choose a story to read it here. Each one links to people in the tree and the records behind the account.')+
   '<div class="shelf">'+['start','plymouth','harvard',...data.stories.map(x=>x.key).filter(k=>!['start','plymouth','harvard'].includes(k))].map(k=>preview(storyFor(k))).join('')+'</div>';
}
function storyView(){
 const current=storyFor(storyKey);
 return '<div class="articlepage"><div class="connections"><div class="articleart illustration '+current.plate+'">'+artwork(current.plate)+'</div><div class="companions"><h3>In this story</h3>'+badges([...new Set([current.who,...current.related])])+'<button class="light" data-tab="library">All stories →</button></div></div>'+articleBlock(storyKey,true)+'</div>';
}
function exploreIndex(){
 const confirmed=people.filter(p=>!isLead(p.id)),historical=people.filter(p=>isLead(p.id));
 const entries=list=>'<div class="grid">'+list.sort((a,b)=>a.name.localeCompare(b.name)).map(p=>personButton(p.id)).join('')+'</div>';
 return intro('People','Family directory',confirmed.length+' family entries, including relatives whose exact place is still being researched. Search by first name, surname or nickname.')+entries(confirmed)+
 intro('Separate research branch','North Brookfield',historical.length+' people documented in the Massachusetts histories. The link to the current family is unproved.')+entries(historical);
}
let storyKey='',forward=[],viewHistory=[],pointer=0,trail='';
function render(tab,id,view=sheet,key=storyKey){
 sheet=view;page=tab;active=id;storyKey=key;clearSearch();
 const section=page==='story'?'library':page==='cousins'?'map':page;
 for(const b of document.querySelectorAll('nav button'))if(b.dataset.tab===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 const bar='<div class="crumbs"><div class="travel"><button id="back" aria-label="Back" '+(historyStack.length?'':'disabled')+'>←</button><button id="forward" aria-label="Forward" '+(forward.length?'':'disabled')+'>→</button><button id="start">Home</button></div>'+
  (page==='tree'?pathline(id):'<button class="return" data-id="'+active+'">Return to '+name(active)+' →</button>')+'</div>';
 main.innerHTML=bar+({tree,cousins,index:exploreIndex,records,map:()=>diagram(sheet),gallery,library:collection,story:storyView})[page](id);
 if(page==='map')fit(true);
 main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
}
function stateNow(){return [page,active,sheet,storyKey]}
function go(tab,id=active,view=sheet,key=storyKey){
 if(tab!==page||active!==id||view!==sheet||key!==storyKey){
  historyStack.push(stateNow());forward=[];
  if(trail){
   try{history.pushState({trail,step:pointer+1},'');viewHistory.splice(++pointer,Infinity,[tab,id,view,key]);}catch{trail=''}
  }
 }
 render(tab,id,view,key);
}
function sessionStart(){
 forward=[];pointer=0;storyKey='';viewHistory=[['tree',active,0,'']];
 try{trail=crypto.randomUUID();history.replaceState({trail,step:0},'')}catch{trail=''}
 render('tree',active,0);
}
window.addEventListener('popstate',e=>{
 if(!data||!trail||!e.state||e.state.trail!==trail)return;
 const n=e.state.step;
 if(!viewHistory[n])return;
 pointer=n;historyStack.splice(0,historyStack.length,...viewHistory.slice(0,n));
 forward=viewHistory.slice(n+1).reverse();
 render(...viewHistory[n]);
});
function travel(dir){
 if(trail){history.go(dir);return}
 const a=dir===1?forward:historyStack,b=dir===1?historyStack:forward;
 if(a.length){b.push(stateNow());render(...a.pop())}
}
function mobilePanel(mode){
 const el=$('.explorer');if(!el)return;
 el.dataset.mode=mode;
 for(const b of document.querySelectorAll('[data-mobile]'))b.setAttribute('aria-pressed',String(b.dataset.mobile===mode));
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
  if(btn.dataset.mobile){mobilePanel(btn.dataset.mobile);$('.mobileview').scrollIntoView({block:'start'});return}
  if(btn.dataset.scroll){
   const target=$('#'+btn.dataset.scroll);
   if(btn.dataset.scroll==='proof')target.querySelector('details').open=true;
   target.scrollIntoView({block:'start'});return;
  }
  if(btn.dataset.story){const s=storyFor(btn.dataset.story);go('story',active,sheet,s.key);return}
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
  if(btn.dataset.id){
   const fromOutside=page!=='tree'||!!btn.closest('.finder,.longread');
   go('tree',btn.dataset.id);
   if(fromOutside||window.matchMedia?.('(max-width:850px)').matches)mobilePanel('bio');
  }
  else if(btn.dataset.tab)go(btn.dataset.tab);
  else if(btn.id==='brand'||btn.id==='start'){zoom=1;go('tree',data.home,0,'')}
  else if(btn.id==='back')travel(-1);
  else if(btn.id==='forward')travel(1);
});
})();
