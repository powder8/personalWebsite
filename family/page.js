'use strict';
// Counts one visit to a page such as /family/martha with GoatCounter. Nothing else is sent.
try{if(/^(www\.)?badoo\.net$/.test(location.hostname)&&!navigator.webdriver&&localStorage.getItem('skipgc')!=='t')new Image().src='https://badoo.goatcounter.com/count?p='+encodeURIComponent(location.pathname.replace(/(index\.html|\/)$/,''))+'&t='+encodeURIComponent(document.title)+'&s='+screen.width+'&rnd='+Math.random().toString(36).slice(2,7)}catch{}
