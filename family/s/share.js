'use strict';
// One page of the archive, for anybody who has its link. The key is the part of the link after #, which browsers never send to the server.
(async()=>{
const $=s=>document.querySelector(s),main=$('#main'),fail=t=>{$('#note').textContent=t};
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
addEventListener('hashchange',()=>location.reload());
const code=location.hash.match(/^#[a-z0-9]+-([\w-]{22})$/)?.[1];
if(!code)return fail('This link is incomplete. Copy the whole of it, including the part after the # sign.');
if(!window.crypto?.subtle)return fail('Open this link over HTTPS in a current browser.');
let d;
try{
 const key=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0));
 const name=[...new Uint8Array(await crypto.subtle.digest('SHA-256',key))].slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');
 const res=await fetch('./'+name+'.bin',{credentials:'omit',cache:'no-cache',redirect:'error'});
 if(res.status===404)return fail('This link doesn’t work any more. Ask the person who sent it for a new one.');
 if(!res.ok)throw Error('load');
 const b=new Uint8Array(await res.arrayBuffer());
 const k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']);
 d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))));
}catch{return fail('The story could not load. Check the connection and try again.')}
const out=(url,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+h(t)+' ↗</a>';
const figure=k=>{const x=d.pics[k];return '<figure class="lifepic'+(x.doc?' doc':'')+(x.wide?' wide':'')+'">'+(x.wide?'<div class="record" tabindex="0" role="group" aria-label="Picture of the record">':'')+'<img src="'+x.src+'" alt="'+h(x.cap)+'" loading="lazy">'+(x.wide?'</div>':'')+'<figcaption>'+h(x.cap)+'. '+(x.page?out(x.page,(x.by==='Unknown'||x.by==='See source page'?'Source':x.by)+', '+x.lic)+(x.terms?' '+out(x.terms,'Licence'):''):h(x.by==='Unknown'?x.lic:x.by+'. '+x.lic))+'</figcaption></figure>'};
const item=([a,b,pics])=>'<section class="storypart"><h3>'+h(a)+'</h3>'+b.split('\n\n').map(x=>'<p>'+h(x).replace(/\[[\d, –-]+\]/g,m=>'<sup>'+m+'</sup>').replace(/\n/g,'<br>')+'</p>').join('')+(pics.length?'<div class="lifepics">'+pics.map(figure).join('')+'</div>':'')+'</section>';
const circle=g=>'<div class="around"><h5>'+h(g[0])+'</h5><ul>'+g[1].map(([n,w])=>'<li><b>'+h(n)+'</b>'+(w?', '+h(w):'')+'</li>').join('')+'</ul><sup>'+h(g[2])+'</sup></div>';
const jump=(i,t,y)=>'<li><button data-scroll="part'+i+'"><b>'+h(t)+'</b><small>'+h(y)+'</small></button></li>';
document.title=d.title;
main.innerHTML='<article class="longread chaptered" id="reading-top"><div class="caps">'+h(d.tag)+'</div><h2>'+h(d.title)+'</h2><p class="deck">'+h(d.deck)+'</p>'+
 '<nav class="contents" aria-label="Chapters"><h3>On this page</h3><ol>'+d.parts.map((c,i)=>jump(i,c.t,c.y)).join('')+jump('dates','Every date','One list')+'</ol></nav>'+
 d.parts.map((c,i)=>'<section class="part" id="part'+i+'"><header><small>'+h(c.y)+'</small><h3>'+h(c.t)+'</h3></header>'+c.items.map(item).join('')+
  (c.more.length?'<ul class="sharemore">'+c.more.map(l=>'<li>'+out(l[2],l[0])+' '+h(l[1])+'.</li>').join('')+'</ul>':'')+
  (c.people.length?'<details class="circles" open><summary>'+h(d.ask)+'</summary>'+c.people.map(circle).join('')+'</details>':'')+'<button class="upward" data-scroll="reading-top">Back to the chapters ↑</button></section>').join('')+
 '<section class="part" id="partdates"><header><small>One list</small><h3>Every date</h3></header><dl class="dates">'+d.dates.map(([a,b])=>'<div><dt>'+h(a)+'</dt><dd>'+h(b)+'</dd></div>').join('')+'</dl></section>'+
 '<details class="sharerefs"><summary>Sources · '+Object.keys(d.refs).length+'</summary><ol>'+Object.entries(d.refs).map(([n,r])=>'<li><b>['+n+']</b> '+(r[2]?out(r[2],r[0]):h(r[0]))+' <span>'+h(r[1])+'</span></li>').join('')+'</ol></details></article>';
main.addEventListener('click',e=>{const b=e.target.closest('[data-scroll]');if(b)document.getElementById(b.dataset.scroll).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
// One visit is counted as "shared page". The name of the page and the link are never sent.
try{if(/^(www\.)?badoo\.net$/.test(location.hostname)&&!navigator.webdriver&&localStorage.getItem('skipgc')!=='t')new Image().src='https://badoo.goatcounter.com/count?p='+encodeURIComponent('/family/shared')+'&t='+encodeURIComponent('Family archive: shared page')+'&s='+screen.width+'&rnd='+Math.random().toString(36).slice(2,7)}catch{}
})();
