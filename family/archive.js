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
      const res=await fetch('./archive.bin',{credentials:'omit',cache:'no-store',redirect:'error'});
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
    render('tree',active);
  }catch(e){
    if(stage===2){lock();return;}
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
const sibs=id=>people.filter(q=>q.id!==id&&q.parents.some(parent=>person(id).parents.includes(parent))).map(q=>q.id);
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
    (step.length?'<div class="extras">'+tier('Stepfather',step,'step-parents')+'</div>':'')+
    (sc.length?'<div class="stem step"></div>'+tier('Stepchildren',sc,'step-children'):'')+
    (spouse.length?'<div class="extras">'+tier(spouse.length>1?'Spouses':'Spouse on record',spouse,'spouse')+'</div>':'')+
    (siblings.length?'<div class="extras">'+tier(siblings.length===1?'Sibling':'Siblings',siblings,'siblings')+'</div>':'')+
    '</aside>';
}
function chapters(){
  return '<section class="chapters"><h2>Stories from the archive</h2><div class="grid">'+data.chapters.map(([title,desc,p,id])=>'<div class="chapter"><span class="caps">Page '+p+'</span><h3>'+read(p,title)+'</h3><p>'+h(desc)+'</p><small><button data-id="'+id+'">View '+name(id)+' →</button></small></div>').join('')+'</div></section>';
}
function tree(id){
  const q=person(id);
  return '<div class="spread"><article class="profile"><p class="caps">'+h(q.role)+'</p><h1>'+name(id)+'</h1><div class="prose">'+q.bio.split('\n\n').map(p=>'<p>'+h(p)+'</p>').join('')+'</div>'+
    '<div class="footlinks">'+read(q.pages,'Read the history · pp. '+q.pages)+'<button class="light" data-tab="cousins">Ten cousins →</button></div>'+
    '<details><summary>Sources and notes ('+q.sources.length+')</summary>'+q.sources.map(source).join('')+'</details></article>'+chart(id)+'</div>'+chapters();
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
  return intro(data.subtitle,'People','Browse '+people.length+' entries by first name. Relationship labels refer to '+person(data.home).name+'. One entry preserves a place for a child whose name is unknown.')+
    '<div class="grid">'+[...people].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>personButton(p.id)).join('')+'</div>';
}
function records(){
  return intro('Research register','Sources and notes','The numbers match the family history. External links open the published source or its catalogue. Private documents are described here and remain in the family archive.')+'<div class="records">'+Object.keys(data.refs).map(source).join('')+'</div>';
}
function render(tab,id){
  page=tab;active=id;clearSearch();
  for(const b of document.querySelectorAll('nav button'))if(b.dataset.tab===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  const back='<button id="back" '+(historyStack.length?'':'disabled')+'>← Back</button>';
  main.innerHTML='<div class="bar">'+back+'<button id="start">Start at '+name(data.home)+' ↗</button></div>'+({tree,cousins,index,records})[page](id);
  main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
}
function go(tab,id=active){
  if(tab!==page||active!==id){historyStack.push([page,active]);if(historyStack.length>150)historyStack.shift();}
  render(tab,id);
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
  if(!results.hidden&&document.activeElement===query&&['ArrowDown','Enter'].includes(e.key)){
    e.preventDefault();const b=results.querySelector('button');
    if(b)e.key==='Enter'?b.click():b.focus();
  }
});
document.addEventListener('click',e=>{
  if(!data)return;
  if(!e.target.closest('.finder'))clearSearch();
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.id)go('tree',btn.dataset.id);
  else if(btn.dataset.tab)go(btn.dataset.tab);
  else if(btn.id==='brand'||btn.id==='start')go('tree',data.home);
  else if(btn.id==='back'&&historyStack.length)render(...historyStack.pop());
});
})();
