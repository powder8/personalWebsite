'use strict';
(() => {
const $=s=>document.querySelector(s), main=$('#main'), results=$('#results'), query=$('#query');
let data, people, active, page, pdfUrl;
const historyStack=[];
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function err(msg){$('#error').textContent=msg;}
/* Visit counts for GoatCounter. Only a fixed section name is ever sent: never a person, a story or a search. */
const counted={home:'home',lineage:'tree',library:'stories',places:'places',index:'people',gallery:'gallery',map:'charts',records:'sources'};
let lastCounted;
function count(section){
 const at=section?counted[section]:'';
 if(at===undefined||at===lastCounted)return;
 lastCounted=at;
 try{
  if(!/^(www\.)?badoo\.net$/.test(location.hostname)||navigator.webdriver||localStorage.getItem('skipgc')==='t')return;
  new Image().src='https://badoo.goatcounter.com/count?p='+encodeURIComponent('/family/'+at)+'&t='+encodeURIComponent('Family archive'+(at?': '+at:''))+'&s='+screen.width+'&rnd='+Math.random().toString(36).slice(2,7);
 }catch{}
}
count();
// The website reads archive.json. The copy kept at home has everything inside the page itself.
async function start(){
  const again=$('#again');again.hidden=true;err('');$('#wait').hidden=false;
  try{
    const inside=document.querySelector('#embedded');
    if(inside)data=JSON.parse(new TextDecoder().decode(bin(inside.textContent.trim())));
    else{
      const res=await fetch('./archive.json?v=37',{credentials:'omit',redirect:'error'});
      if(!res.ok)throw Error('archive');
      data=await res.json();
    }
  }catch{data=undefined;$('#wait').hidden=true;err('The family tree could not load. Check the connection and try again.');again.hidden=false;return}
  people=Object.values(data.people);
  active=data.home;
  if(data.pdf){pdfUrl=URL.createObjectURL(new Blob([bin(data.pdf)],{type:'application/pdf'}));delete data.pdf;$('#download').href=pdfUrl;$('#download').hidden=false}
  $('#brand').textContent=data.title;
  $('#gate').hidden=true;
  $('#book').hidden=false;
  sheet=0;zoom=1;sessionStart();
}
$('#again').onclick=start;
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
const read=(p,text)=>!pdfUrl?'':'<a href="'+pdfUrl+'#page='+parseInt(p,10)+'" target="_blank" rel="noopener noreferrer">'+h(text)+' ↗</a>';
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
 if(data.plates[p])return '<img loading="lazy" alt="'+(p==='nike'?'Soldiers with a Hercules missile':'Original printed source')+'" src="'+data.plates[p]+'">';
 return '<svg viewBox="0 0 280 180" aria-hidden="true"><path d="'+accents[p]+'" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>';
}
function quickGallery(){
 const featured=[0,1,11,9];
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
const portrait=id=>'<span aria-hidden="true" class="seal">'+flag(firstName(id)[0])+'</span>';
const chip=id=>'<button class="relative" data-id="'+id+'">'+portrait(id)+'<span>'+name(id)+'</span></button>';
const badges=ids=>ids.map(chip).join('');
const storyFor=key=>data.stories.find(s=>s.key===key);
const gName=id=>h(data.short[id]||person(id).name);
function route(id){
 const first=data.home;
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
function journeys(){
 return intro('Places','Where we come from','See the villages the family left, find who lived in each, and plan a visit.')+originMap()+'<h2 class="further">Places with a story</h2>'+
 '<div class="destinations">'+data.places.map(([title,tag,lab,info,id,key,plate,links])=>
 '<article><button data-story="'+key+'" class="illustration '+plate+'" aria-label="Read '+h(title)+'">'+artwork(plate)+'</button><div class="placetext"><p class="caps">'+h(tag)+'</p><h2>'+h(title)+'</h2><b>'+h(lab)+'</b><p>'+h(info)+'</p><div class="actions"><button class="mainact" data-story="'+key+'">Read story ↗</button><button data-id="'+id+'">'+name(id)+'</button></div><div class="placelinks">'+(key===data.walkFrom?'<a target="_blank" rel="noopener noreferrer" href="'+h(data.walk)+'">Walking directions ↗</a>':'')+links.map(([n,label])=>'<a href="'+h(data.refs[n][2])+'" target="_blank" rel="noopener noreferrer">'+h(label)+' ↗</a>').join('')+'</div></div></article>').join('')+'</div>'+read(46,'Open the travel chapter');
}
let scene=null, atlasView=null, locateId=null;
// Home page, signal flags and the viewer switch
const FB='#1746d1',FY='#ffd021',FR='#e4312b',FK='#0c1a3a',FW='#fff';
const bars=(cs,v)=>cs.map((c,i)=>v?'<rect x="'+(i*60/cs.length)+'" width="'+(60/cs.length+.4)+'" height="60" fill="'+c+'"/>':'<rect y="'+(i*60/cs.length)+'" width="60" height="'+(60/cs.length+.4)+'" fill="'+c+'"/>').join('');
const quad=(a,b,c,d)=>'<path fill="'+a+'" d="M0 0h30v30H0z"/><path fill="'+b+'" d="M30 0h30v30H30z"/><path fill="'+c+'" d="M0 30h30v30H0z"/><path fill="'+d+'" d="M30 30h30v30H30z"/>';
const ground=c=>'<path fill="'+c+'" d="M0 0h60v60H0z"/>';
const flagArt={
A:ground(FW)+'<path fill="'+FB+'" d="M30 0h30L45 30l15 30H30z"/>',B:'<path fill="'+FR+'" d="M0 0h60L45 30l15 30H0z"/>',C:bars([FB,FW,FR,FW,FB]),D:bars([FY,FB,FB,FY]),E:bars([FB,FR]),
F:ground(FW)+'<path fill="'+FR+'" d="M30 0l30 30-30 30L0 30z"/>',G:bars([FY,FB,FY,FB,FY,FB],1),H:bars([FW,FR],1),I:ground(FY)+'<circle cx="30" cy="30" r="15" fill="'+FK+'"/>',J:bars([FB,FW,FB]),K:bars([FY,FB],1),
L:quad(FY,FK,FK,FY),M:ground(FB)+'<path stroke="#fff" stroke-width="12" d="M0 0l60 60M60 0L0 60"/>',N:ground(FW)+[...Array(16).keys()].filter(i=>((i>>2)+i)%2===0).map(i=>'<path fill="'+FB+'" d="M'+(i%4*15)+' '+((i>>2)*15)+'h15v15h-15z"/>').join(''),
O:ground(FR)+'<path fill="'+FY+'" d="M0 0l60 60H0z"/>',P:ground(FB)+'<path fill="#fff" d="M20 20h20v20H20z"/>',Q:ground(FY),R:ground(FR)+'<path fill="'+FY+'" d="M24 0h12v60H24zM0 24h60v12H0z"/>',S:ground(FW)+'<path fill="'+FB+'" d="M20 20h20v20H20z"/>',T:bars([FR,FW,FB],1),
U:quad(FR,FW,FW,FR),V:ground(FW)+'<path stroke="'+FR+'" stroke-width="12" d="M0 0l60 60M60 0L0 60"/>',W:ground(FB)+'<path fill="#fff" d="M10 10h40v40H10z"/><path fill="'+FR+'" d="M20 20h20v20H20z"/>',X:ground(FW)+'<path fill="'+FB+'" d="M24 0h12v60H24zM0 24h60v12H0z"/>',
Y:ground(FY)+'<path stroke="'+FR+'" stroke-width="8.5" d="M-6 18L18-6M-6 42L42-6M-6 66L66-6M18 66L66 18M42 66L66 42"/>',Z:'<path fill="'+FY+'" d="M0 0h60L30 30z"/><path fill="'+FB+'" d="M60 0v60L30 30z"/><path fill="'+FR+'" d="M0 60h60L30 30z"/><path fill="'+FK+'" d="M0 0v60l30-30z"/>'};
const flag=c=>'<svg class="flag" viewBox="0 0 60 60" aria-hidden="true">'+(flagArt[c]||ground('#dfe6f5'))+'</svg>';
const letters=s=>s.normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase();
const flagWord=(w,label)=>'<span class="flags" role="img" aria-label="'+h(label||w+' in signal flags')+'">'+[...letters(w)].map(flag).join('')+'</span>';
const firstName=id=>{const w=person(id).name.replace(/[“"][^”"]*[”"]/g,'').split(' ').filter(x=>!/^(Dr\.?|Rev\.?|Reverend|Captain|Capt\.?|Governor|Elder|Deacon|Ensign|Lieutenant|Corporal|Sir|A)$/.test(x));return letters(w[0]||'')};
function reach(from){const d=new Map([[from,0]]);for(const [id,n] of d)for(const p of person(id).parents)if(!d.has(p))d.set(p,n+1);return d}
const kinWord=n=>n===undefined?'':n===0?'You':'Your '+lnRelation(n).toLowerCase();
function years(id){
 const w=person(id).when||'';if(!w||/unknown$|uncertain|^married|^natural/.test(w)&&!w.includes('–'))return null;
 const n=[...w.matchAll(/\d{4}/g)].map(m=>+m[0]);if(!n.length)return null;
 if(w.startsWith('d.'))return null;
 return {b:n[0],d:n[1]||null,sure:!/^(c\.|before|after|b\. about)/.test(w)};
}
let year=1620,sailing=null;
function timeRow(){
 const d=reach(data.home),list=[];
 for(const [id,n] of d){if(!n)continue;const y=years(id);if(y&&y.b<=year&&year<=(y.d||y.b+65))list.push([id,year-y.b,n,y.sure])}
 list.sort((a,b)=>b[1]-a[1]);
 const m=data.front.moments.filter(x=>x[0]<=year).at(-1);
 return '<p class="tmcount"><b>'+list.length+'</b> '+(list.length===1?'ancestor was':'ancestors were')+' alive in '+year+'</p>'+(m?'<p class="tmevent"><b>'+m[0]+'</b> '+h(m[1])+'</p>':'')+
 '<div class="tmpeople">'+list.slice(0,18).map(([id,a,n,s])=>'<button data-meet="'+id+'">'+flag(firstName(id)[0])+'<span>'+name(id)+'<small>'+(s?'':'about ')+(a||'under 1')+(a===1?' year old':a?' years old':'')+'</small></span></button>').join('')+(list.length>18?'<span class="tmmore">and '+(list.length-18)+' more</span>':'')+'</div>';
}
function solid(from){const seen=new Set([from]);for(const id of seen)for(const p of person(id).parents)if(!['p','u'].includes(lnGrade(id,p)))seen.add(p);return seen}
function home(){
 const me=data.home,sure=solid(me),d=reach(me),n=d.size-1,far=Math.max(...d.values()),first=person(me).name.split(' ')[0];
 const pic=k=>data.life.pics[k];
 const near=Object.entries(data.lineage.places).filter(([k,p])=>p.xy&&p.ids.length&&pic(k)&&p.miles>2).sort((a,b)=>a[1].miles-b[1].miles).slice(0,6);
 const st=['sixfour','carrig','dromskehy','fivesib','manx','inventors','prence','bradford','marshill','notables','newengland','mayflower','farmplan','witches','concord','dunbar','shipyard'].filter(k=>data.stories.some(s=>s.key===k)&&(data.storyPics[k]||[]).length);
 return '<section class="hero"><div class="herotext">'+flagWord(first,first+', spelled in ship’s signal flags')+'<h1>'+n+' ancestors.<br>One fell off the Mayflower.</h1><p>'+(data.public?'Start with '+h(first)+' and go back '+far+' generations. Meet the people on the way, and find out where they came from.':'Hello, '+h(first)+'. Go back '+far+' generations, meet the people who got you here, and find out where they came from.')+'</p><p class="heronote">'+(sure.size-1)+' are on lines backed by records or published genealogies. The rest still need proof, and the tree says so.</p>'+
 '<div class="heroacts"><button class="big" data-tab="lineage">Explore the tree</button><button class="big alt" data-surprise="1">Meet someone at random</button></div>'+
 '<div class="viewas"><span id="viewlabel">Whose tree is it?</span><div role="group" aria-labelledby="viewlabel">'+data.front.viewers.filter(v=>data.people[v]).map(v=>'<button data-viewer="'+v+'" aria-pressed="'+(v===me)+'">'+h(person(v).name.split(' ')[0])+'</button>').join('')+'</div></div></div>'+
 '<div class="heropics" aria-hidden="true">'+['mayflower','hingham','shelburne','essex','kilkenny'].filter(pic).slice(0,4).map(k=>'<img src="'+pic(k).src+'" alt="">').join('')+'</div></section>'+
 '<section class="block"><h2>Start with one of these people</h2><div class="hooks">'+data.front.hooks.filter(x=>data.people[x[0]]&&pic(x[1])).map(([id,k,t,s,st])=>'<button class="hook" '+(st?'data-story="'+st+'"':'data-meet="'+id+'"')+'><img'+(pic(k).family?' class="face"':'')+' src="'+pic(k).src+'" alt="" loading="lazy"><span class="hooktext"><strong>'+h(t)+'</strong><span>'+h(s)+'</span><small>'+name(id)+(d.has(id)?'<br>'+(sure.has(id)?kinWord(d.get(id)):kinWord(d.get(id)).replace('Your','Possibly your')):'')+'</small><em>'+(st?'Read the story':'See their page')+' →</em></span></button>').join('')+'</div></section>'+
 (data.films&&data.films.length>1?'<section class="block"><h2>'+(data.films.length===4?'Four grandparents, four films':'Films')+'</h2><div class="films">'+data.films.map(([k,name])=>{const f=data.longform[k].film;return '<a target="_blank" rel="noopener noreferrer" href="'+h(f.url)+'"><img src="'+pic(f.pic).src+'" width="960" height="540" alt="" loading="lazy"><strong>▶ '+h(name)+'</strong></a>'}).join('')+'</div></section>':'')+
 '<section class="block time"><h2>Who was alive in…</h2><div class="tmbar"><output id="tmyear">'+year+'</output><input id="tmslide" type="range" min="1450" max="1960" value="'+year+'" aria-label="Year"><button id="tmplay" class="big alt">Sail forward</button></div><div id="tmout">'+timeRow()+'</div><small>Counts only ancestors whose birth year is known or estimated.</small></section>'+
 '<section class="block"><h2>Good stories</h2><div class="storyrow">'+st.map(k=>{const s=storyFor(k);return '<button data-story="'+k+'"><img'+(pic(data.storyPics[k][0]).family?' class="face"':'')+' src="'+pic(data.storyPics[k][0]).src+'" alt="" loading="lazy"><strong>'+h(s.title)+'</strong><span>'+h(s.deck)+'</span></button>'}).join('')+'</div><button class="textlink" data-tab="library">All '+data.stories.length+' stories</button></section>'+
 '<section class="block"><h2>Day trips from London</h2><div class="trips">'+near.map(([k,p])=>'<button data-trip="'+k+'"><img src="'+pic(k).src+'" alt="" loading="lazy"><strong>'+h(p.name)+'</strong><span>'+p.miles+' miles · '+p.ids.length+(p.ids.length===1?' ancestor':' ancestors')+'</span></button>').join('')+'</div><button class="textlink" data-tab="places">See every place on the map</button></section>'+
 '<p class="picnote">Photo credits are on each person’s page.</p>';
}
function mountHome(){
 const s=$('#tmslide'),play=$('#tmplay');if(!s)return;
 const show=()=>{$('#tmyear').textContent=year;$('#tmout').innerHTML=timeRow()};
 const stop=()=>{if(sailing)clearInterval(sailing);sailing=null;play.textContent='Sail forward'};
 s.oninput=()=>{stop();year=+s.value;show()};
 play.onclick=()=>{if(sailing)return stop();if(year>=1960)year=1450;play.textContent='Stop';sailing=setInterval(()=>{year+=2;if(year>=1960){year=1960;stop()}s.value=year;show()},220)};
 scene={cleanup:()=>{if(sailing)clearInterval(sailing);sailing=null}};
}
function surprise(){
 const pool=[...reach(data.home).keys()].filter(id=>id!==data.home&&lifeOf(id).known);
 go('lineage',pool[Math.floor(Math.random()*pool.length)]);
}
function setViewer(id){data.home=id;ln=null;active=id;historyStack.length=0;forward=[];render('home',id,0,'')}
let ln=null, lnView=null;
const lnInk={England:'#276752',Scotland:'#345f9c','Isle of Man':'#a04f26',Germany:'#7d6512',Netherlands:'#a03e62',Canada:'#75508a',Ireland:'#2f7d8c',France:'#8a3b3b'};
const lnGrade=(child,parent)=>data.lineage.link[child+'>'+parent]??'';
const lnWhere=id=>data.lineage.places[person(id).place];
const lnTint=id=>lnInk[lnWhere(id)?.country]||'#8b968f';
const lnWords={k:['Family knowledge','The family knows this first-hand.'],r:['Named in a record','A record from the time names this parent.'],'':['Published','From earlier family research or a published genealogy. Worth checking against the original record.'],p:['Probable','Several clues agree, but no single record proves it.'],u:['Unproven','Only unsourced trees say so. Treat it as a lead.']};
function lnRelation(n,down){
 const kind=down?'child':'parent';
 if(!n)return '';
 if(n===1)return down?'Child':'Parent';
 return n===2?'Grand'+kind:n===3?'Great-grand'+kind:(n-2)+'× great-grand'+kind;
}
const lnNext=id=>ln.down?children(id):person(id).parents;
function lnPaths(from,target){
 const out=[];
 (function walk(id,path){
  if(id===target)out.push(path);
  for(const n of ln.down?children(id):person(id).parents)if(!path.includes(n))walk(n,[...path,n]);
 })(from,[from]);
 return out;
}
function lnReveal(ids){
 let first=null;
 for(const id of ids)for(const path of lnPaths(ln.root,id)){
  first??=path.join('>');
  for(let i=1;i<path.length;i++)ln.open.add(path.slice(0,i).join('>'));
 }
 return first;
}
function lnStart(root,depth=4,down=false){
 ln={root,down,open:new Set(),sel:root,marks:new Set()};
 (function walk(id,key,n){if(n>=depth)return;ln.open.add(key);for(const x of lnNext(id))walk(x,key+'>'+x,n+1)})(root,root,0);
}
const lnShort=(s,n)=>s.length>n?s.slice(0,n-1).trimEnd()+'…':s;
function lnLayout(){
 const W=216,H=52,GX=62,GY=12,nodes=[];let row=0;
 const place=(id,key,depth)=>{
  const next=lnNext(id),open=ln.open.has(key)&&next.length;
  const kids=open?next.map(x=>place(x,key+'>'+x,depth+1)):[];
  const y=kids.length?(kids[0].y+kids.at(-1).y)/2:row++*(H+GY);
  const n={id,key,depth,y,x:depth*(W+GX),kids,more:next.length&&!open?next.length:0,open:!!open};
  nodes.push(n);return n;
 };
 place(ln.root,ln.root,0);
 return {nodes,W,H,width:Math.max(...nodes.map(n=>n.x))+W,height:row*(H+GY)-GY};
}
function lnWeak(key){
 const ids=key.split('>');let worst=null;
 for(let i=1;i<ids.length;i++){
  const [c,p]=ln.down?[ids[i],ids[i-1]]:[ids[i-1],ids[i]],g=lnGrade(c,p);
  if(g==='u'||(g==='p'&&worst?.g!=='u'))worst={g,c,p};
 }
 return worst;
}
function lnSvg(){
 const L=lnLayout(),{W,H}=L,sel=ln.sel;ln.layout=L;
 const wires=[],cards=[];
 for(const n of L.nodes){
  for(const k of n.kids){
   const g=ln.down?lnGrade(k.id,n.id):lnGrade(n.id,k.id),x1=n.x+W+(n.open?20:0),x2=k.x,y1=n.y+H/2,y2=k.y+H/2,m=(x1+x2)/2+4;
   const on=sel===k.key||sel.startsWith(k.key+'>');
   wires.push('<path class="lnwire g'+(g||'c')+(on?' on':'')+'" d="M'+x1+' '+y1+'H'+m+'V'+y2+'H'+x2+'"/>');
  }
  const p=person(n.id),w=lnWhere(n.id),weak=lnWeak(n.key),mark=ln.marks.has(n.id);
  const under=[p.when,w?w.name:p.where&&p.where.split(',')[0]].filter(Boolean).join(' · ')||p.role;
  const say=p.name+'. '+under+(weak?'. Depends on a link that is '+lnWords[weak.g][0].toLowerCase():'');
  cards.push('<g class="lncard'+(sel===n.key?' sel':'')+(mark?' mark':'')+(weak?' weak':'')+'" data-ln="'+h(n.key)+'" role="button" tabindex="0" aria-label="'+h(say)+'" transform="translate('+n.x+' '+n.y+')"><title>'+h(p.name)+'</title><rect class="face" width="'+W+'" height="'+H+'" rx="9"/><rect x="6" y="9" width="4" height="'+(H-18)+'" rx="2" fill="'+lnTint(n.id)+'"/><text x="19" y="22" class="nm">'+h(lnShort(p.name.split(', ')[0],25))+'</text><text x="19" y="39" class="yr">'+h(lnShort(under,33))+'</text></g>');
  if(n.more||(n.open&&n.key!==ln.root))cards.push('<g class="lnmore'+(n.open?' less':'')+'" data-toggle="'+h(n.key)+'" role="button" tabindex="0" aria-label="'+(n.open?'Hide':'Show')+' '+(ln.down?'children':'parents')+' of '+h(p.name)+'" transform="translate('+(n.x+W+10)+' '+(n.y+H/2)+')"><circle r="17" class="hit"/><circle r="10"/><path d="M-4 0H4'+(n.open?'':'M0-4V4')+'"/></g>');
 }
 return '<g id="lnstage">'+wires.join('')+cards.join('')+'</g>';
}
const lifeOf=id=>data.life.people[id]||{};
const figure=(k,small)=>{const x=data.life.pics[k];return x?'<figure class="lifepic'+(small?' small':'')+(x.doc?' doc':'')+(x.wide?' wide':'')+'">'+(x.wide?'<div class="record" tabindex="0" role="group" aria-label="Picture of the record">':'')+'<img'+(x.size?' width="'+x.size[0]+'" height="'+x.size[1]+'"':'')+' src="'+x.src+'" alt="'+h(x.cap)+'" loading="lazy">'+(x.wide?'</div>':'')+'<figcaption>'+h(x.cap)+'. '+(x.page?'<a target="_blank" rel="noopener noreferrer" href="'+h(x.page)+'">'+h(x.by==='Unknown'||x.by==='See source page'?'Source':x.by)+', '+h(x.lic)+' ↗</a>'+(x.terms?' <a target="_blank" rel="noopener noreferrer" href="'+h(x.terms)+'">Licence ↗</a>':''):h(x.by==='Unknown'?x.lic:x.by+'. '+x.lic))+'</figcaption></figure>':''};
function lifeDay(id,open){
 const k=lifeOf(id).day,x=k&&data.life.days[k];if(!x)return '';
 return '<details class="lifeday"'+(open?' open':'')+'><summary>A day in their world <small>'+h(x[0])+'</small></summary><p>'+h(x[1])+'</p><small>Reconstructed from the history of the place and period. It is not a record of this person’s own day.</small></details>';
}
function lifeSee(id){
 const l=lifeOf(id).see;if(!l)return '';
 return '<div class="lifesee"><b>See for yourself</b>'+l.map(([t,n,u])=>'<a target="_blank" rel="noopener noreferrer" href="'+h(u)+'"><span>'+h(t)+' ↗</span>'+(n?'<small>'+h(n)+'</small>':'')+'</a>').join('')+'</div>';
}
const lifeKnown=id=>lifeOf(id).known?'<p class="lifeknown"><b>Known for</b> '+h(lifeOf(id).known)+'</p>':'';
function lnPanel(){
 const key=ln.sel,ids=key.split('>'),id=ids.at(-1),p=person(id),w=lnWhere(id),weak=lnWeak(key);
 const kin=(label,list)=>list.length?'<div class="lnkin"><b>'+label+'</b>'+list.map(x=>'<button data-lngo="'+x+'">'+h(person(x).name)+'</button>').join('')+'</div>':'';
 const other=lnPaths(ln.root,id).length;
 const rel=lnRelation(ids.length-1,ln.down);
 const up=person(id).parents,g=up.length?lnGrade(id,up[0]):null;
 return '<div class="lnbio"><p class="caps">'+h(rel?rel+' of '+gName(ln.root).replace(/&[^;]+;/g,m=>({'&amp;':'&','&#39;':"'",'&quot;':'"'}[m]||m)):p.role)+'</p><h2 tabindex="-1">'+name(id)+'</h2><p class="lnwhen">'+h([p.when,p.where||(w?w.name+', '+w.county:'')].filter(Boolean).join(' · ')||p.role)+'</p><div class="hoist">'+flagWord(firstName(id),p.name+': first name in signal flags')+'</div>'+
 (data.homes?.[id]?'<div class="actions"><button class="mainact" data-id="'+id+'">Read the whole story →</button></div>':'')+
 (weak?'<p class="lnflag '+weak.g+'"><b>'+(weak.g==='u'?'Unproven line.':'Probable line.')+'</b> The connection to the family depends on '+(weak.c===id?'this person':name(weak.c))+' being a child of '+name(weak.p)+'. '+lnWords[weak.g][1]+'</p>':'')+
 lifeKnown(id)+(lifeOf(id).pics?figure(lifeOf(id).pics[0]):'')+
 p.bio.split('\n\n').map(b=>'<p>'+h(b)+'</p>').join('')+lifeDay(id)+lifeSee(id)+
 (w?'<div class="lnplace"><i style-color="'+lnTint(id)+'"></i><div><b>'+h(w.name)+', '+h(w.county===w.name?w.country:w.county)+'</b><p>'+h(w.note)+'</p>'+(w.xy?'<small>About '+w.miles+' miles from central London in a straight line</small><button data-lnmap="'+p.place+'">See it on the map →</button>':'')+'</div></div>':'')+
 kin('Parents'+(up.length?' <small class="lng '+(g||'c')+'">'+lnWords[g][0]+'</small>':''),up)+kin(partners(id).length>1?'Spouses':'Spouse',partners(id))+kin('Children in the tree',children(id))+
 (!up.length&&p.deep?'<p class="lnend">The trail stops here for now. No parents have been found.</p>':'')+
 (other>1?'<p class="lnend">This person appears '+other+' times in the tree, because cousins married further down the line.</p>':'')+
 '<div class="actions">'+(data.homes?.[id]?'':'<button class="mainact" data-id="'+id+'">Full profile'+(p.stories.length?' and stories':'')+' ↗</button>')+(id!==ln.root?'<button data-lnroot="'+id+'">Start the tree here</button>':'')+'</div>'+
 (ids.length>2?'<details><summary>The line, step by step · '+(ids.length-1)+' generations</summary><ol class="lnline">'+ids.map((x,i)=>'<li><button data-lnsel="'+h(ids.slice(0,i+1).join('>'))+'">'+h(person(x).name)+'</button>'+(i?' <small class="lng '+((ln.down?lnGrade(x,ids[i-1]):lnGrade(ids[i-1],x))||'c')+'">'+lnWords[ln.down?lnGrade(x,ids[i-1]):lnGrade(ids[i-1],x)][0]+'</small>':'')+'</li>').join('')+'</ol></details>':'')+
 '<details><summary>Sources · '+p.sources.length+'</summary>'+(p.web?'<div class="source"><span></span><div><a target="_blank" rel="noreferrer noopener" href="'+h(p.web)+'">Page for this family in Pane-Joyce ↗</a></div></div>':'')+p.sources.map(source).join('')+'</details></div>';
}
function lineage(id){
 if(!ln||(!lnView&&ln.root!==data.home))lnStart(data.home);
 if(lnView!=='keep'){
  if(id!==data.home||ln.root!==data.home){
   ln.down=false;let key=lnReveal([id]);
   if(!key){lnStart(data.home);key=lnReveal([id])}
   if(!key){lnStart(id,3,!person(id).parents.length)}
   ln.sel=key||id;
  }else ln.sel=ln.root;
 }
 const chips=data.lineage.trails.map(([label],i)=>'<button data-trail="'+i+'">'+h(label)+'</button>').join('');
 const used=[...new Set(Object.values(data.lineage.places).filter(p=>p.ids.length).map(p=>p.country))];
 return '<section class="lineage"><div class="treehead"><div><h1>Family tree</h1><span class="ncount">'+people.length+' people</span></div><div class="atools"><button data-lnmode="1">'+(ln.down?'Show ancestors':'Show descendants')+'</button><button data-lnzoom="out" aria-label="Zoom out">−</button><button data-lnzoom="fit">Fit</button><button data-lnzoom="in" aria-label="Zoom in">+</button></div></div>'+
 '<div class="jumprow"><span>Follow</span>'+chips+'<button data-lnreset="1">Reset</button><button class="visit" data-tab="places">Map of origins ↗</button><button class="visit" data-tab="atlas">Aunts, uncles and cousins ↗</button></div>'+
 '<div class="lngrid"><div class="lncanvas"><svg id="lnsvg" role="group" aria-label="Interactive family tree. Drag to move. Select a person to read about them.">'+lnSvg()+'</svg></div><aside id="lnpanel" aria-label="Selected person" aria-live="polite">'+lnPanel()+'</aside></div>'+
 '<div class="chartkey"><b>Select a person to read about them. Press + to go back a generation.</b><span><i></i>Recorded or published</span><span><i class="maybe"></i>Probable</span><span><i class="guess"></i>Unproven</span>'+used.map(c=>'<span><svg width="10" height="14" aria-hidden="true"><rect width="5" height="14" rx="2" fill="'+(lnInk[c]||'#8b968f')+'"/></svg>'+h(c)+'</span>').join('')+'</div></section>';
}
function mountLineage(){
 const svg=$('#lnsvg'),box=$('.lncanvas'),panel=$('#lnpanel');
 if(!svg||!box?.clientWidth)return;
 let v=ln.view||{x:0,y:0,z:1},stage;
 const apply=()=>{stage=$('#lnstage');stage.setAttribute('transform','translate('+v.x.toFixed(1)+' '+v.y.toFixed(1)+') scale('+v.z.toFixed(4)+')');ln.view=v};
 const at=key=>ln.layout.nodes.find(n=>n.key===key);
 const clampZ=z=>Math.max(.12,Math.min(1.8,z));
 function centre(key,z=v.z,fx=.5){const n=at(key);if(!n)return;v={z,x:box.clientWidth*fx-(n.x+ln.layout.W/2)*z,y:box.clientHeight/2-(n.y+ln.layout.H/2)*z};apply()}
 function fit(){const L=ln.layout,z=clampZ(Math.min((box.clientWidth-50)/(L.width+30),(box.clientHeight-40)/L.height,1.1));v={z,x:20,y:(box.clientHeight-L.height*z)/2};apply()}
 function opening(){const z=box.clientWidth<600?.72:Math.max(.62,Math.min(1,box.clientWidth/1420*1.25));if(ln.sel===ln.root){v.z=z;const n=at(ln.root);v={z,x:18,y:box.clientHeight/2-(n.y+ln.layout.H/2)*z};apply()}else centre(ln.sel,z,.4)}
 function draw(anchor){
  const before=anchor&&at(anchor),old=before&&{x:before.x*v.z+v.x,y:before.y*v.z+v.y};
  svg.innerHTML=lnSvg();const now=anchor&&at(anchor);
  if(old&&now)v={z:v.z,x:old.x-now.x*v.z,y:old.y-now.y*v.z};
  apply();
 }
 const show=()=>{panel.innerHTML=lnPanel();panel.scrollTop=0;for(const i of panel.querySelectorAll('[style-color]'))i.style.background=i.getAttribute('style-color')};
 function select(key,move){
  ln.sel=key;active=key.split('>').at(-1);draw(at(key)?key:null);show();
  const n=at(key);if(!n)return;
  const x=n.x*v.z+v.x,y=n.y*v.z+v.y;
  if(move||x<0||y<0||x+ln.layout.W*v.z>box.clientWidth||y+ln.layout.H*v.z>box.clientHeight)centre(key);
 }
 function goPerson(id){
  let key=lnReveal([id]);
  if(!key){lnStart(id,3,!person(id).parents.length);key=id;render('lineage',id,sheet,storyKey,'keep');return}
  select(key,true);
 }
 function toggle(key){
  if(ln.open.has(key)){ln.open.delete(key);if(ln.sel.startsWith(key+'>')){ln.sel=key;show()}}else ln.open.add(key);
  draw(key);
  const n=at(key),edge=n.kids.length?(n.kids[0].x+ln.layout.W)*v.z+v.x:0;
  if(edge>box.clientWidth-14){v.x-=edge-box.clientWidth+24;apply()}
 }
 function zoom(k,x=box.clientWidth/2,y=box.clientHeight/2){const z=clampZ(v.z*k);v={z,x:x-(x-v.x)*z/v.z,y:y-(y-v.y)*z/v.z};apply()}
 if(ln.view&&lnView==='keep'&&ln.keepView)apply();else opening();
 ln.keepView=true;show();
 const pts=new Map();let start=null,pinch=null,moved=false;
 const pos=e=>{const r=box.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 svg.onpointerdown=e=>{if(e.button)return;pts.set(e.pointerId,pos(e));if(pts.size===1){moved=false;start={p:pos(e),x:v.x,y:v.y}}if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);moved=true}};
 svg.onpointermove=e=>{
  if(!pts.has(e.pointerId))return;pts.set(e.pointerId,pos(e));
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoom(d/pinch,(a.x+b.x)/2,(a.y+b.y)/2);pinch=d;return}
  if(!start)return;const q=pos(e),dx=q.x-start.p.x,dy=q.y-start.p.y;
  if(!moved&&Math.hypot(dx,dy)>5){moved=true;svg.setPointerCapture(e.pointerId);box.classList.add('dragging')}
  if(moved){v={z:v.z,x:start.x+dx,y:start.y+dy};apply()}
 };
 svg.onpointerup=svg.onpointercancel=e=>{pts.delete(e.pointerId);start=null;if(!pts.size)box.classList.remove('dragging')};
 svg.onclick=e=>{
  if(moved){moved=false;return}
  const t=e.target.closest('[data-toggle]'),n=e.target.closest('[data-ln]');
  if(t)toggle(t.dataset.toggle);else if(n)select(n.dataset.ln);
 };
 svg.onkeydown=e=>{
  const el=e.target.closest('[data-ln],[data-toggle]');if(!el)return;
  const key=el.dataset.ln||el.dataset.toggle,n=at(key);
  let to=null;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(el.dataset.toggle)toggle(key);else select(key);to=key}
  else if(e.key==='ArrowRight'){e.preventDefault();if(!n.open&&n.more)toggle(key);to=at(key).kids[0]?.key}
  else if(e.key==='ArrowLeft'){e.preventDefault();to=key.split('>').slice(0,-1).join('>')}
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const col=ln.layout.nodes.filter(x=>x.depth===n.depth).sort((a,b)=>a.y-b.y);to=col[col.indexOf(n)+(e.key==='ArrowDown'?1:-1)]?.key}
  if(to){if(!e.key.startsWith('Enter')&&e.key!==' ')select(to);[...svg.querySelectorAll('[data-ln]')].find(x=>x.dataset.ln===to)?.focus()}
 };
 const wheel=e=>{
  const p=pos(e);
  if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(-e.deltaY*.01),p.x,p.y)}
  else if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();v={...v,x:v.x-e.deltaX};apply()}
 };
 svg.addEventListener('wheel',wheel,{passive:false});
 $('.lineage').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const s=b.dataset;
  if(s.lnzoom)s.lnzoom==='fit'?fit():zoom(s.lnzoom==='in'?1.3:1/1.3);
  else if(s.lnsel)select(s.lnsel,true);
  else if(s.lngo)goPerson(s.lngo);
  else if(s.lnmap){go('places');const pin=[...document.querySelectorAll('[data-pin]')].find(x=>x.dataset.pin===s.lnmap);pinPlace(s.lnmap);pin?.scrollIntoView({block:'center'})}
  else if(s.lnroot){lnStart(s.lnroot);render('lineage',s.lnroot,sheet,storyKey,'keep')}
  else if(s.lnmode){const id=ln.sel.split('>').at(-1);lnStart(ln.down?ln.root:id,ln.down?4:3,!ln.down);render('lineage',ln.root,sheet,storyKey,'keep')}
  else if(s.lnreset){lnStart(data.home);render('lineage',data.home,sheet,storyKey,'keep')}
  else if(s.trail){
   if(data.lineage.trails[+s.trail][2]==='bradford')return go('story','wbrad',0,'bradford');
   if(ln.root!==data.home||ln.down){lnStart(data.home);svg.innerHTML=lnSvg()}
   ln.open.clear();ln.open.add(ln.root);
   const [,ids,kind]=data.lineage.trails[+s.trail];ln.marks=new Set(ids);
   const first=lnReveal(ids);
   if(kind==='line')(function walk(id,key,n){if(n>4)return;ln.open.add(key);for(const x of person(id).parents)walk(x,key+'>'+x,n+1)})(ids[0],first,0);
   for(const x of document.querySelectorAll('[data-trail]'))x.setAttribute('aria-pressed',String(x===b));
   select(first);if(kind==='line')centre(first,.8,.2);else if(box.clientWidth<600)centre(first,.72,.62);else fit();
  }
 };
 const ro=new ResizeObserver(()=>{if(svg.isConnected)apply()});ro.observe(box);
 scene={cleanup:()=>{ro.disconnect();svg.removeEventListener('wheel',wheel)}};
}
function originMap(){
 const L=data.lineage,m=L.map,list=Object.entries(L.places).filter(([,p])=>p.xy&&p.ids.length);
 const dots=list.map(([k,p])=>'<g class="lnpin" data-pin="'+k+'" role="button" tabindex="0" aria-label="'+h(p.name+', '+p.county)+'" transform="translate('+p.xy.join(' ')+')"><title>'+h(p.name)+'</title><circle r="9" class="hit"/><circle r="'+Math.min(5.4,2.6+p.ids.length*.24).toFixed(1)+'" fill="'+(lnInk[p.country]||'#8b968f')+'"/></g>').join('');
 const near=[...list].sort((a,b)=>a[1].miles-b[1].miles).map(([k,p])=>'<button data-pin="'+k+'"><b>'+h(p.name)+'</b><small>'+h(p.county===p.name?p.country:p.county)+' · '+p.miles+' mi</small></button>').join('');
 return '<section class="origins"><h2>Where the family came from</h2><p>Each dot is a place an ancestor lived. Select one to see who. The list starts with the places closest to London, measured in a straight line.</p><div class="lnmapgrid"><div class="lnmap"><svg viewBox="'+[70,60,400,335].join(' ')+'" role="group" aria-label="Map of family origins"><g class="land">'+m.lands.map(([n,d])=>'<path d="'+d+'"/>').join('')+'</g><g class="london" transform="translate('+m.london.join(' ')+')"><path d="M-3.2 0H3.2M0-3.2V3.2"/><text x="5" y="8">London</text></g>'+dots+'</svg></div><div id="pinfo" aria-live="polite"></div></div><div class="pinlist">'+near+'</div><h3 class="farhead">Beyond this map</h3><div class="pinlist">'+Object.entries(L.places).filter(([,p])=>!p.xy&&p.ids.length).map(([k,p])=>'<button data-pin="'+k+'"><b>'+h(p.name)+'</b><small>'+h(p.county)+' · '+h(p.country)+'</small></button>').join('')+'</div></section>';
}
function pinPlace(k){
 const p=data.lineage.places[k],el=$('#pinfo');if(!p||!el)return;
 for(const x of document.querySelectorAll('[data-pin]')){x.classList.toggle('on',x.dataset.pin===k);if(x.tagName==='BUTTON')x.setAttribute('aria-pressed',String(x.dataset.pin===k))}
 el.innerHTML='<p class="caps">'+h(p.county===p.name?p.country:p.county+', '+p.country)+'</p><h3>'+h(p.name)+'</h3><p>'+h(p.note)+'</p><small>About '+p.miles+' miles from central London</small><div class="pinpeople">'+(data.life.pics[k]?figure(k):'')+p.ids.map(id=>'<button data-tree="'+id+'"><b>'+name(id)+'</b><small>'+h(person(id).when||'')+'</small></button>').join('')+'</div><a target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/search?query='+encodeURIComponent(p.name.replace(' and Douglas','')+', '+p.county)+'">Open in OpenStreetMap ↗</a>';
}
function mountOrigins(){
 if(!$('#pinfo'))return;
 const box=$('.origins');pinPlace('hingham');
 box.onclick=e=>{const b=e.target.closest('[data-pin]');if(b){pinPlace(b.dataset.pin);return}const t=e.target.closest('[data-tree]');if(t)go('lineage',t.dataset.tree)};
 box.onkeydown=e=>{const b=e.target.closest('g[data-pin]');if(b&&['Enter',' '].includes(e.key)){e.preventDefault();pinPlace(b.dataset.pin)}};
}

function overview(id){
 const a=data.atlas, pos={}, shapes=[], lines=[], w=181,unit=38, pad=6;
 const trace=new Set(route(id));
 let locations={};
 const palette={h:'#276752',b:'#935721',m:'#25597a',c:'#78527d',o:'#337573',center:'#006c59',s:'#945432'};
 const typeLabel=(x,y,title,cl='h',size=15)=>'<text class="atlas-label" x="'+x+'" y="'+y+'" fill="'+palette[cl]+'" font-size="'+size+'">'+h(title)+'</text>'
 const note=(x,y,title,size=18)=>'<text x="'+x+'" y="'+y+'" class="atlas-note" font-size="'+size+'">'+h(title)+'</text>';
 const stroke=(d,cl='',ids=[])=>'<path class="twig '+cl+(ids.length&&ids.every(i=>trace.has(i))?' selected':'')+'" d="'+d+'"/>';
 for(const [x,y,ids,color,kind] of a.groups){
   const grouped=kind==='pair', step=grouped?unit:unit+pad, height=step*ids.length-(grouped?0:pad);
   const g={x,y,ids,height,color,kind};
   if(grouped&&ids.length>1)shapes.push('<rect class="pairbox" x="'+(x-w/2-3)+'" y="'+(y-3)+'" width="'+(w+6)+'" height="'+(height+6)+'" rx="11" fill="'+palette[color]+'"/>')
   for(let i=0;i<ids.length;i++){
    const k=ids[i],yy=y+step*i,fontsize=18;
    const label=a.labels[k]||person(k).name;
    const current=id===k, other=trace.has(k)&&id!==data.home, ink=palette[color];
    pos[k]=g;locations[k]=[x,yy+unit/2];
    const wide=label.length>17||Array.from(label).reduce((l,c)=>l+('Ii .’“”ltjr·'.includes(c)?.30:'WMOwm'.includes(c)?.83:.56),0)>9.2;
    const title=name(k)+' · '+h(person(k).role);
    shapes.push('<g class="atlas-person'+(current?' current':other?' traced':'')+'" role="button" tabindex="0" aria-label="'+title+'" data-id="'+k+'" transform="translate('+(x-w/2)+' '+yy+')" color="'+ink+'"><title>'+title+'</title>'+
      '<rect class="badgeface" width="'+w+'" height="'+(unit-1)+'" rx="7"/><rect x="4" y="5" width="4" height="27" rx="2" fill="'+ink+'"/>'+
      '<text x="'+(w/2+3)+'" y="24.5" font-size="'+fontsize+'" '+(wide?'textLength="159" lengthAdjust="spacingAndGlyphs"':'')+' text-anchor="middle">'+h(label)+'</text></g>')
   }
 }
 for(const [from,tos,band,type] of a.wires){
    const g=pos[from], x=g.x, bottom=g.y+g.height, first=pos[tos[0]];
    if(type==='left'||type==='leftMaybe'){
      const cy=g.y+19,left=first.x+w/2+4;
      lines.push(stroke('M'+(x-w/2)+' '+cy+'H'+left+'m9 -6l-9 6 9 6',type==='leftMaybe'?'maybe':'',[from,tos[0]]));continue
    }
    if(type==='bend'){
      lines.push(stroke('M'+x+' '+bottom+'V131H11V291H348V'+first.y,'',[from,tos[0]]));continue
    }
    if(type==='across'){
     let right=first.x-w/2-5,cy=first.y+19;
     lines.push(stroke('M'+(x+w/2)+' '+cy+'H'+right+'m-10 -6l10 6 -10 6','',[from,tos[0]]));continue;
    }
    if(type==='sideStep'){lines.push(stroke('M'+(x-w/2)+' '+(g.y+19)+'H'+(first.x+w/2),'step'));continue}
    if(first.kind==='siblings'){
     const left=first.x-w/2-10, end=first.y-15;
     lines.push(stroke('M'+x+' '+bottom+'V'+end+'H'+left+'V'+locations[tos.at(-1)][1]))
     for(const k of tos)lines.push(stroke('M'+left+' '+locations[k][1]+'h11','',[from,k]))
     continue
    }
    const bridge=band||Math.floor((bottom+first.y)/2);
    for(const k of tos){
     const part=pos[k];
     let stop=part.x;
     const index=part.ids.indexOf(k), hasBoth=part.ids.length>1&&part.ids.every(i=>person(i).parents.length);
     if(hasBoth)stop+=index?22:-22;
     if(type==='step')stop+=30;
     lines.push(stroke('M'+x+' '+bottom+'V'+bridge+'H'+stop+'V'+part.y,type,[from,k]))
    }
 }
 const paths=lines.join('');
 const [ot,os]=a.note;
 const place='<rect x="1298" y="16" width="658" height="235" rx="17" fill="#f1f8f3" stroke="#6a9987" stroke-width="2" stroke-dasharray="7 6"/><text class="atlas-title" x="1326" y="48">'+h(ot)+'</text>'+note(1326,77,os,17)+
 '<rect x="708" y="16" width="575" height="139" rx="14" fill="#f2f8f4" stroke="#9dbbab" stroke-width="1.6" stroke-dasharray="7 6"/>'+typeLabel(729,45,a.oregon,'o')+
 '<rect x="1456" y="909" width="508" height="127" rx="14" fill="#f7f2f7" stroke="#d9cbdc" stroke-width="2"/>';
 const labels=a.tags.map(([x,y,label,t])=>typeLabel(x,y,label,t,t==='s'?13:15)).join('');
 const graphic='<svg id="wholeGraph" role="group" aria-label="All family members. Select a person to open a profile." viewBox="0 0 '+a.width+' '+a.height+'" xmlns="http://www.w3.org/2000/svg">'+typeLabel(32,26,a.tagline,'h')+'<g transform="translate(0 '+a.shift+')">'+place+labels+'</g>'+paths+shapes.join('')+'</svg>';
 const tiny=a.groups.map(([x,y,ids,c])=>'<rect x="'+(x-w/2)+'" y="'+y+'" width="'+w+'" height="'+(ids.length*unit)+'" fill="'+palette[c]+'" rx="12"/>').join('');
 const nav='<div class="miniplan" hidden><svg id="tinyGraph" aria-label="Jump to an area of the family tree" viewBox="0 0 '+a.width+' '+a.height+'">'+tiny+'<rect id="area" stroke-width="19" fill="#fff9" stroke="#c76529" rx="22"/></svg></div>'
 scene={locations};
 return '<section class="overview"><div class="overviewtools"><div class="treehead"><div><h1>The whole family</h1><span class="ncount">'+people.length+' entries</span></div><div class="atools">'+
 '<button data-fit="out" aria-label="Zoom out">−</button><button data-fit="all">Fit all</button><button data-fit="in" aria-label="Zoom in">+</button><button class="where" data-fit="locate">◎ '+gName(id)+'</button><button class="expand" aria-label="Expand the tree" title="Expand the tree" data-fit="expand">⛶</button></div></div>'+
 '<div class="jumprow"><span>Zoom to</span>'+a.sights.map(([label],i)=>'<button data-zone="'+i+'">'+h(label)+'</button>').join('')+'<button class="visit" data-tab="places">Places to visit ↗</button></div></div>'+
 '<div class="canvasframe"><div class="onhover" hidden></div><div id="scroller" tabindex="0" aria-label="Drag to pan the tree, or use arrow keys">'+graphic+'</div>'+nav+'</div>'+
 '<div class="chartkey"><b>Select any name to read their story.</b><span><i></i>Parent and child</span><span><i class="step"></i>Stepparent</span><span><i class="maybe"></i>Unconfirmed line</span><span class="gesture">Drag to move · Pinch to zoom</span></div></section>';
}
function mountOverview(id){
 const el=$('#scroller'), svg=$('#wholeGraph'), panel=$('.overview'), hint=$('.miniplan'), rect=$('#area'),mini=$('#tinyGraph');
 if(!el?.clientWidth||!svg)return;
 const a=data.atlas, spots=scene.locations, tip=$('.onhover');
 el.onpointerover=e=>{
   if(e.pointerType!=='mouse'||e.buttons)return;
   const g=e.target.closest('.atlas-person');if(!g){tip.hidden=true;return}
   const k=g.dataset.id,r=g.getBoundingClientRect(),s=el.getBoundingClientRect();
   tip.innerHTML='<b>'+name(k)+'</b><small>'+h(person(k).role)+'</small>';tip.hidden=false;
   tip.style.left=Math.max(4,Math.min(s.width-tip.offsetWidth-5,r.left-s.left+r.width/2-tip.offsetWidth/2))+'px';
   tip.style.top=(r.top-s.top>tip.offsetHeight+12?r.top-s.top-tip.offsetHeight-7:r.bottom-s.top+7)+'px'
 };
 el.onpointerout=()=>{tip.hidden=true};

 let z=1, anim=0;
 const fit=()=>Math.min(el.clientWidth/a.width,el.clientHeight/a.height);
 function remember(){
   if(!data||page!=='atlas'||!svg.isConnected)return;
   const w=el.clientWidth/z,h=el.clientHeight/z;
   const x=Math.max(0,el.scrollLeft/z),y=Math.max(0,el.scrollTop/z);
   atlasView={z,x:x+Math.min(w,a.width)/2,y:y+Math.min(h,a.height)/2,width:el.clientWidth,id,fit:Math.abs(fit()-z)<0.005}
   hint.hidden=(w>=a.width-2&&h>=a.height-2)||el.clientWidth<450;
   for(const [k,n] of Object.entries({x,y,width:Math.min(w,a.width),height:Math.min(h,a.height)}))rect.setAttribute(k,n)
 }
 function show(n,x,y,hotX=el.clientWidth/2,hotY=el.clientHeight/2){
  z=Math.max(fit(),Math.min(n,Math.max(2.35,fit()*2.2)));
  svg.style.width=(a.width*z)+'px';svg.style.height=(a.height*z)+'px';
  el.scrollLeft=z*x-hotX;el.scrollTop=z*y-hotY;
  remember();
 }
 function box(x=0,y=0,w=a.width,h=a.height){
   show(Math.min(el.clientWidth/w,el.clientHeight/h),x+w/2,y+h/2)
 }
 function focus(k){
   const [x,y]=spots[k];show(Math.max(el.clientWidth<640?.87:1.06,fit()*1.47),x,y)
 }
 function jump(e){
  const r=mini.getBoundingClientRect();show(z,(e.clientX-r.left)/r.width*a.width,(e.clientY-r.top)/r.height*a.height)
 }
 mini.onclick=jump;
 function zoomAt(scale,x,y){
    const r=svg.getBoundingClientRect(),f=el.getBoundingClientRect();
    if(x==null){x=f.left+el.clientWidth/2;y=f.top+el.clientHeight/2}
    show(scale,(x-r.left)/z,(y-r.top)/z,x-f.left,y-f.top)
 }
 function reset(){
   if(!atlasView||atlasView.id!==id){
     if(id!==data.home||el.clientWidth<760)focus(id);else box()
   }else if(atlasView.fit)box()
   else show(atlasView.z,atlasView.x,atlasView.y)
 }
 if(locateId){focus(locateId);locateId=null}else reset();
 el.onscroll=()=>{cancelAnimationFrame(anim);anim=requestAnimationFrame(remember)};
 const ro=new ResizeObserver(()=>{if(svg.isConnected)reset()});ro.observe(el);
 scene.cleanup=()=>{ro.disconnect();cancelAnimationFrame(anim)};
 const pointers=new Map();let pinch=null, start=null, moved=false;
 function touches(){return Array.from(pointers.values())}
 function span(){const [a,b]=touches();return Math.hypot(a.x-b.x,a.y-b.y)}
 function mid(){const [a,b]=touches(),r=el.getBoundingClientRect();return [(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top]}
 el.onpointerdown=e=>{
   if(e.button!==0)return;
   tip.hidden=true;if(!pointers.size){moved=false;pinch=null;start={x:e.clientX,y:e.clientY,l:el.scrollLeft,t:el.scrollTop}}
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pointers.size===2){const [x,y]=mid(),r=svg.getBoundingClientRect(),f=el.getBoundingClientRect();pinch={start:Math.max(1,span()),scale:z,x:(x+f.left-r.left)/z,y:(y+f.top-r.top)/z};moved=true}
 };
 el.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pinch&&pointers.size>1){show(pinch.scale*span()/pinch.start,pinch.x,pinch.y,...mid());return}
   if(pinch||!start)return;
   const dx=e.clientX-start.x,dy=e.clientY-start.y;
   if(Math.hypot(dx,dy)>6){if(!moved)el.setPointerCapture(e.pointerId);moved=true}
   if(moved){el.scrollLeft=start.l-dx;el.scrollTop=start.t-dy;el.classList.add('dragging')}
 };
 const release=e=>{pointers.delete(e.pointerId);if(!pointers.size){start=null;pinch=null;el.classList.remove('dragging')}};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;
 el.onpointerleave=e=>{if(!el.hasPointerCapture(e.pointerId))release(e)};
 el.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault();moved=false}},true)
 el.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoomAt(z*Math.exp(-e.deltaY*.01),e.clientX,e.clientY)}},{passive:false});
 el.ondblclick=e=>{if(!e.target.closest('[data-id],[data-story]'))zoomAt(z*1.5,e.clientX,e.clientY)};
 panel.onclick=e=>{
  const b=e.target.closest('[data-fit],[data-zone]');if(!b)return;
  const tool=b.dataset.fit;
  if(tool==='all'){panel.classList.add('fitted');box()}
  if(tool==='locate')focus(id);
  if(tool==='in'||tool==='out')zoomAt(z*(tool==='in'?1.32:1/1.32));
  if(b.dataset.zone!==undefined)box(...a.sights[+b.dataset.zone].slice(1));
  if(tool==='expand'){
    const on=panel.classList.toggle('enlarged');b.textContent=on?'×':'⛶';b.setAttribute('aria-label',on?'Close expanded tree':'Expand the tree');b.title=b.getAttribute('aria-label');reset()
  }
 };
 el.onkeydown=e=>{
  if(['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')box();else zoomAt(z*(e.key==='-'?1/1.32:1.32))}
 };
}

function pathline(id){
 const list=route(id);
 const label=list.length===1&&id!==data.home?'Family group':'Family path';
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

 return '<section class="connections" aria-label="Explore relatives"><div class="panelhead"><h2>Close family</h2><button class="light" data-findtree="1">See in family tree ↗</button></div>'+
  '<div class="canopy">'+top+'<div class="selectedcard">'+portrait(id)+'<div><small>Selected</small>'+name(id)+'</div></div>'+bottom+'</div>'+
  '<div class="relatives">'+line(partnersHere.length===1?'Spouse':'Spouses',partnersHere,'spouse')+line(data.headings[step[0]]||'Stepparent',step,'step-parents')+
  line('Stepchildren',sc,'step-children')+line(sib.length===1?'Sibling':'Siblings',sib,'siblings')+others+'</div>'+
  '<div class="switches"><button data-location="1">Branch map</button><button data-tab="cousins">Ten cousins</button><button data-sheet="3">'+h(data.maps[3][0])+'</button><button data-story="plymouth">'+h(data.maps[7][0])+'</button></div></section>';
}
const evidence=(refs,label='Sources')=>'<details><summary>'+label+' · '+refs.length+'</summary>'+refs.map(source).join('')+'</details>';
const plateIndex={crystal:1,radio:3,oregon:4,norm:6,plymouth:7,frances:8,harvard:9,wedding:11,badger:13,nayland:15,hollow:15,manx:16,census:16,visit:15};
function bradfordPath(){
 const T=data.front.lanes;
 const line=to=>{let hit=null;(function walk(id,path){if(hit)return;if(id===to){hit=path;return}for(const x of person(id).parents)walk(x,[...path,x])})(data.home,[data.home]);return hit&&hit.reverse()};
 const row=id=>'<li><button data-id="'+id+'">'+portrait(id)+'<span><strong>'+name(id)+'</strong><small>'+h(person(id).when||person(id).role)+'</small></span><i>›</i></button></li>';
 const a=line('jcar'),b=line('wbrad');
 if(!a||!b)return '';
 return '<section class="twolines" aria-label="Two connections"><div class="proofpath"><h3>By descent</h3><p>'+h(T[0])+'</p><ol>'+b.map(row).join('')+'</ol></div>'+
 '<div class="proofpath"><h3>By marriage</h3><p>'+h(T[3])+'</p><ol>'+row('wbrad')+row('alicar')+'<li class="sister">Her sister</li>'+a.map(row).join('')+'</ol></div></section>';
}
function evidencePath(){
 const rows=data.proof.map(([id,title,note])=>{
  if(id==='?')return '<li class="missing"><b>'+h(title)+'</b>'+h(note)+'</li>';
  const content='<span><strong>'+(id?name(id):h(title))+'</strong><small>'+h(note)+'</small></span>';
  return '<li><button '+(id?'data-id="'+id+'"':'data-exhibit="7"')+'>'+(id?portrait(id):'<span class="seal c1" aria-hidden="true">WB</span>')+content+'<i>›</i></button></li>';
 });
 return '<section class="proofpath"><div class="caps">Twelve generations · one step still probable</div><ol>'+rows.join('')+'</ol><div class="actions"><button class="mainact" data-sheet="7">View branch map ↗</button><button data-exhibit="9">Class reports ↗</button>'+read('37','View the lineage')+'<button data-exhibit="10">Read the obituary ↗</button></div></section>';
}
const storyPart=([a,b],pics=[])=>'<section class="storypart"><h3>'+h(a)+'</h3>'+b.split('\n\n').map(x=>'<p>'+h(x).replace(/\[[\d, –-]+\]/g,m=>'<sup>'+m+'</sup>').replace(/\n/g,'<br>')+'</p>').join('')+(pics.length?'<div class="lifepics">'+pics.map(x=>figure(x)).join('')+'</div>':'')+'</section>';
// A whole life on one page: a list of chapters, then each chapter with its pictures and the people who were around at the time.
function chapterBlock(s,f){
 const circle=g=>'<div class="around"><h5>'+h(g[0])+'</h5><ul>'+g[1].map(([n,w,id])=>'<li>'+(id?'<button class="linkname" data-id="'+id+'">'+h(n)+'</button>':'<b>'+h(n)+'</b>')+(w?', '+h(w):'')+'</li>').join('')+'</ul><sup>'+h(g[2])+'</sup></div>';
 return (f.film?'<a class="film" target="_blank" rel="noopener noreferrer" href="'+h(f.film.url)+'"><img src="'+data.life.pics[f.film.pic].src+'" width="960" height="540" alt=""><span><b>▶ '+h(f.film.title)+'</b><small>'+h(f.film.note)+'</small></span></a>':'')+'<nav class="contents" aria-label="Chapters"><h3>On this page</h3><ol>'+f.chapters.map((c,i)=>'<li><button data-scroll="part'+i+'"><b>'+h(c.t)+'</b><small>'+h(c.y)+'</small></button></li>').join('')+(f.dates?'<li><button data-scroll="partdates"><b>Every date</b><small>One list</small></button></li>':'')+'</ol></nav>'+
  f.chapters.map((c,i)=>'<section class="part" id="part'+i+'"><header><small>'+h(c.y)+'</small><h3>'+h(c.t)+'</h3></header>'+s.items.slice(c.from,c.to).map((x,j)=>storyPart(x,c.pics[j])).join('')+
   (c.x.length?'<div class="actions">'+c.x.map(e=>'<button data-exhibit="'+e+'">'+h(data.gallery[e][2])+': original records ↗</button>').join('')+'</div>':'')+
   (c.people.length?'<details class="circles" open><summary>'+h(f.ask)+'</summary>'+c.people.map(circle).join('')+'</details>':'')+'<button class="upward" data-scroll="reading-top">Back to the chapters ↑</button></section>').join('')+
  (f.dates?'<section class="part" id="partdates"><header><small>One list</small><h3>Every date</h3></header><dl class="dates">'+f.dates.map(([a,b])=>'<div><dt>'+h(a)+'</dt><dd>'+h(b)+'</dd></div>').join('')+'</dl></section>':'');
}
function articleBlock(k,expanded=false){
 const s=storyFor(k),idx=plateIndex[k],f=(data.longform||{})[k];
 const blocks=f?chapterBlock(s,f):s.items.map(x=>storyPart(x)).join('');
 const mark=k==='harvard'?'<div class="actions">'+read('34','View original page')+'<button data-exhibit="9">Both reports ↗</button></div>':idx===undefined?'':'<button class="evidenceLink" data-exhibit="'+idx+'">'+artwork(s.plate)+'<span>Explore original records ↗</span></button>';
 return '<article class="longread'+(f?' chaptered':'')+'"'+(f?' id="reading-top"':'')+'><div class="caps">'+h(s.tag)+'</div><h2>'+h(s.title)+'</h2><p class="deck">'+h(s.deck)+'</p>'+(!f&&(data.storyPics[k]||[]).length?'<div class="lifepics">'+data.storyPics[k].map(x=>figure(x)).join('')+'</div>':'')+(k==='plymouth'?evidencePath():k==='bradford'?bradfordPath():'')+mark+
  blocks+'<div class="storyfamily"><div class="caps">Explore people in this story</div>'+badges([...new Set([s.who,...s.related])])+'</div>'+
  evidence(s.refs,'Story sources')+'</article>';
}
const preview=(s,small=false)=>'<button class="preview '+(small?'reduced':'')+'" data-story="'+h(s.key)+'">'+((data.storyPics[s.key]||[]).length?'<img class="storypic'+(data.life.pics[data.storyPics[s.key][0]].family?' face':'')+'" src="'+data.life.pics[data.storyPics[s.key][0]].src+'" alt="" loading="lazy">':'<span class="illustration '+s.plate+'">'+artwork(s.plate)+'</span>')+'<span class="copy"><span class="caps">'+h(s.tag)+'</span><strong>'+h(s.title)+'</strong>'+(small?'':'<span class="synopsis">'+h(s.deck)+'</span>')+'</span></button>';
function tree(id){
 const q=person(id), chapters=q.stories, links=data.gallery.map((g,i)=>[g,i]).filter(([g])=>g[1]===id);
 const g=q.parents.length?data.lineage.link[id+'>'+q.parents[0]]:null;
 const bio=(g!=null?'<p class="sure '+g+'"><b>Parents: '+lnWords[g][0].toLowerCase()+'.</b> '+lnWords[g][1]+'</p>':'')+lifeKnown(id)+'<div class="prose">'+q.bio.split('\n\n').map(b=>'<p>'+h(b)+'</p>').join('')+'</div>'+(lifeOf(id).pics?'<div class="lifepics">'+lifeOf(id).pics.map(k=>figure(k)).join('')+'</div>':'')+lifeDay(id,true)+lifeSee(id);
 const other=chapters.slice(1).map(key=>preview(storyFor(key),true)).join('');
 return '<div class="mobileview"><button data-mobile="tree" aria-pressed="true">Tree</button><button data-mobile="bio" aria-pressed="false">Read profile</button></div><div class="explorer" data-mode="tree">'+lines(id)+
   '<section class="dossier profile" aria-label="Person and stories"><div class="identity">'+portrait(id)+'<div><p class="caps">'+h(q.role)+'</p><h1>'+name(id)+'</h1></div></div><div class="hoist">'+flagWord(firstName(id),person(id).name+': first name in signal flags')+'</div>'+bio+
   '<div class="actions">'+(chapters.length?'<button class="mainact" data-scroll="reading">Read '+chapters.length+(chapters.length===1?' family story':' family stories')+' ↓</button>':'')+'<button data-scroll="proof">'+q.sources.length+(q.sources.length===1?' source':' sources')+'</button>'+
   (links.length?'<button data-exhibit="'+links[0][1]+'">Gallery ↗</button>':'')+'</div>'+
   '<div id="reading"><div class="rlined"><span>Family stories</span></div>'+(chapters.length?((data.longform||{})[chapters[0]]&&(data.links||storyFor(chapters[0]).who!==id)?'<div class="nextreads">'+preview(storyFor(chapters[0]))+'</div>':articleBlock(chapters[0])):'<p class="lnend">No longer story has been written about '+name(id)+' yet.</p>')+ (other?'<h3 class="further">More from this branch</h3><div class="nextreads">'+other+'</div>':'')+'</div>'+
   '<div id="proof">'+evidence(q.sources,'Profile sources')+(q.web?'<a target="_blank" rel="noreferrer noopener" href="'+h(q.web)+'">'+(q.web.includes('wikitree')?'Records and discussion on WikiTree':'Page for this family in Pane-Joyce')+' ↗</a>':'')+(q.pages?read(q.pages,'Read the book · pp. '+q.pages):'')+'</div></section></div>';
}
function collection(){
 return intro('Family library','Stories','Choose a story to read it here. Each one links to people in the tree and the records behind the account.')+
   '<div class="shelf">'+['start','sixfour','fivesib','inventors','prence','bradford','notables','newengland','mayflower','visit','nayland','manx','everett','plymouth','wedding','harvard','badger',...data.stories.map(x=>x.key).filter(k=>!['start','sixfour','fivesib','inventors','prence','bradford','notables','newengland','mayflower','visit','nayland','manx','everett','plymouth','wedding','harvard','badger'].includes(k))].map(k=>preview(storyFor(k))).join('')+'</div>';
}
function storyView(){
 const current=storyFor(storyKey);
 return '<div class="articlepage"><div class="connections"><div class="articleart illustration '+current.plate+'">'+artwork(current.plate)+'</div><div class="companions"><h3>In this story</h3>'+badges([...new Set([current.who,...current.related])])+'<button class="light" data-tab="library">All stories →</button></div></div>'+articleBlock(storyKey,true)+'</div>';
}
function exploreIndex(){
 const entries=list=>'<div class="grid">'+list.sort((a,b)=>a.name.localeCompare(b.name)).map(p=>personButton(p.id)).join('')+'</div>';
 return intro('People','Family directory',people.length+' family entries, including relatives whose exact place is still being researched. Search by first name, surname or nickname.')+entries([...people]);
}
let storyKey='',forward=[],viewHistory=[],pointer=0,trail='';
function render(tab,id,view=sheet,key=storyKey,keep=null){
 lnView=keep;
 scene?.cleanup?.();scene=null;main.classList?.toggle('whole',tab==='atlas'||tab==='lineage');
 sheet=view;page=tab;active=id;storyKey=key;clearSearch();
 const section=page==='story'?'library':page==='cousins'?'map':page==='atlas'||page==='tree'?'lineage':page;
 for(const b of document.querySelectorAll('nav button'))if(b.dataset.tab===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 count(section);
 const bar='<div class="crumbs"><div class="travel"><button id="back" aria-label="Back" '+(historyStack.length?'':'disabled')+'>←</button><button id="forward" aria-label="Forward" '+(forward.length?'':'disabled')+'>→</button><button id="start">Whole tree</button></div>'+
  (page==='atlas'?'<button class="return" data-tab="lineage">Back to the interactive tree →</button>':page==='tree'?pathline(id):'<button class="return" data-id="'+active+'">Return to '+name(active)+' →</button>')+'</div>';
 main.innerHTML=(tab==='lineage'||tab==='home'?'':bar)+({home,lineage,places:journeys,atlas:overview,tree,cousins,index:exploreIndex,records,map:()=>diagram(sheet),gallery,library:collection,story:storyView})[page](id);
 if(page==='map')fit(true);
 if(page==='atlas')mountOverview(id);
 if(page==='lineage')mountLineage();
 if(page==='home')mountHome();
 if(page==='places')mountOrigins();
 main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
}
function stateNow(){return [page,active,sheet,storyKey]}
// On the website, some lives have a page of their own (badoo.net/family/martha). Everything about them leads there.
function leave(slug){try{history.replaceState({...history.state,resume:[data.home,stateNow()]},'')}catch{}location.href=slug+'/'}
function go(tab,id=active,view=sheet,key=storyKey){
 const own=tab==='tree'?data.homes?.[id]:tab==='story'?data.links?.[key]:'';
 if(own)return leave(own);
 if(tab!==page||active!==id||view!==sheet||key!==storyKey){
  historyStack.push(stateNow());forward=[];
  if(trail){
   try{history.pushState({trail,step:pointer+1},'');viewHistory.splice(++pointer,Infinity,[tab,id,view,key]);}catch{trail=''}
  }
 }
 render(tab,id,view,key);
}
// Where to begin: where the reader left off, or where a link such as #person=adele, #tree=frank or #story=manx points
function opening(){
 let back;try{back=history.state?.resume}catch{}
 if(back&&data.people[back[0]]&&data.people[back[1][1]]){data.home=back[0];return back[1]}
 const [,kind,key]=(location.hash||'').match(/^#(person|tree|story)=(\w+)$/)||[],has=o=>Object.prototype.hasOwnProperty.call(o,key);
 if(kind==='story'){const s=data.stories.find(x=>x.key===key);if(s&&!data.links?.[key])return ['story',s.who,0,key]}
 else if(kind&&has(data.people))return [kind==='tree'||data.homes?.[key]?'lineage':'tree',key,0,''];
 return ['home',active,0,''];
}
function sessionStart(){
 const first=opening();
 forward=[];pointer=0;storyKey='';viewHistory=[first];
 try{trail=crypto.randomUUID();history.replaceState({trail,step:0},'',location.pathname)}catch{trail=''}
 render(...first);if(first[0]==='tree')mobilePanel('bio');
}
window.addEventListener('hashchange',()=>{if(/^#(person|tree|story)=/.test(location.hash))location.reload()}); // such a link was opened while the site was already open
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
  if(e.key==='Escape'){clearSearch();$('.enlarged [data-fit="expand"]')?.click()}
  if(['Enter',' '].includes(e.key)&&e.target.matches?.('.atlas-person,.atlas-feature')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}
  if(['Enter',' '].includes(e.key)&&e.target.matches?.('.member')){e.preventDefault();go('tree',e.target.dataset.id);return;}
  if(!results.hidden&&document.activeElement===query&&['ArrowDown','Enter'].includes(e.key)){
    e.preventDefault();const b=results.querySelector('button');
    if(b)e.key==='Enter'?b.click():b.focus();
  }
});
document.addEventListener('click',e=>{
  if(!data)return;
  if(!e.target.closest('.finder'))clearSearch();
  const btn=e.target.closest('button,[data-id],.atlas-feature');if(!btn)return;
  if(btn.dataset.findtree){go('lineage');return}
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
  else if(btn.dataset.tab){
   if(btn.dataset.tab==='atlas'&&page==='atlas')atlasView=null;
   go(btn.dataset.tab);
   if(btn.dataset.tab==='tree')mobilePanel('bio')
  }
  else if(btn.dataset.meet)go('lineage',btn.dataset.meet);
  else if(btn.dataset.surprise)surprise();
  else if(btn.dataset.viewer)setViewer(btn.dataset.viewer);
  else if(btn.dataset.trip){go('places');pinPlace(btn.dataset.trip);$('.origins')?.scrollIntoView?.()}
  else if(btn.id==='brand')go('home',data.home,0,'');
  else if(btn.id==='brand'||btn.id==='start'){zoom=1;atlasView=null;ln=null;go('lineage',data.home,0,'');if(!ln)render('lineage',data.home,0,'')}
  else if(btn.id==='back')travel(-1);
  else if(btn.id==='forward')travel(1);
});
const gateFlags=$('#gateflags');if(gateFlags)gateFlags.innerHTML=flagWord('WELCOME','Welcome, spelled in ship’s signal flags');
start();
})();
