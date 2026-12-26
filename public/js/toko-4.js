/* ===== Pionz admin bridge: menerapkan data dari admin ke situs ===== */
(function(){
const KEY='pnz_admin_db';let DB=null;
window.WAN=function(){return(DB&&DB.settings&&DB.settings.waMain)||'6280000000000'};
const T2={Tersedia:'T',Booking:'B',Terjual:'X'};
const pn=w=>{w=String(w||'').replace(/[\s-]/g,'');if(w[0]=='+')w=w.slice(1);if(w[0]=='0')w='62'+w.slice(1);return w};
const show=w=>{w=pn(w);return w?'+'+w.replace(/^62/,'62 ').replace(/(\d{3,4})(?=\d)/g,'$1-').replace(/-$/,''):''};
function fontLink(f){if(!f||f=='Outfit'||f=='Plus Jakarta Sans')return;const id='pf-'+f.replace(/\W/g,'');if(document.getElementById(id))return;const l=document.createElement('link');l.id=id;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f).replace(/%20/g,'+')+':wght@400;500;600;700&display=swap';document.head.appendChild(l)}
function apply(db){
 if(!db)return;DB=db;
 try{
 const s=db.settings||{},th=db.theme||{},m=db.media||{},R=document.documentElement.style;
 /* tema */
 const M={ac:['--ac','--cyan'],bg:['--bg'],bar:['--bar'],card:['--card'],card2:['--card2'],line:['--line'],blue:['--blue'],acink:['--acink'],ink:['--ink'],mute:['--mute']};
 const lum=h=>{h=String(h||'').replace('#','');if(h.length==3)h=h.replace(/./g,'$&$&');const n=parseInt(h.slice(0,6),16);return isNaN(n)?1:(0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255};
 const pr=th.preset,deflt=!pr||pr=='neon'||pr=='sky',dark=!deflt&&lum(th.bg)<.45;
 document.documentElement.classList.toggle('dk',dark);try{localStorage.setItem('pnz_dk',dark?'1':'0')}catch(e){}
 if(!deflt)for(const k in M)if(th[k])M[k].forEach(v=>R.setProperty(v,th[k]));
 if(!deflt&&th.radius!=null)R.setProperty('--r',th.radius+'px');
 let st=document.getElementById('pnz-theme');if(!st){st=document.createElement('style');st.id='pnz-theme';document.head.appendChild(st)}
 const rd=!deflt&&th.radius!=null?+th.radius:16;
 st.textContent=`.pc,.ac,.jp,.sc,.box,.panel,.hc,.ph2{border-radius:${rd}px}.btn,input,select,textarea{border-radius:${Math.max(rd-4,6)}px}`+(th.font?`body,h1,h2,h3,h4,.btn,input,select,textarea,.brand b,.pc .pp,.jp .price{font-family:"${th.font}",system-ui,sans-serif!important}`:'')+(s.warnOn===false?'.warn{display:none!important}':'')+(th.hideHelp?'.help{display:none!important}':'');
 fontLink(th.font);
 /* teks & identitas */
 const nm=s.siteName||'Pionz Store';document.title=nm+(s.tagline?' - '+s.tagline:'');
 const fb=document.querySelector('.fbr b');if(fb)fb.textContent=nm;
 const fd=document.querySelector('.fd');if(fd&&s.footerText)fd.textContent=s.footerText;
 const cr=document.querySelector('.cr');if(cr)cr.textContent=s.copyright||('© 2026 '+nm);
 const md=document.querySelector('meta[name="description"]')||Object.assign(document.head.appendChild(document.createElement('meta')),{name:'description'});if(s.metaDesc)md.content=s.metaDesc;
 /* media */
 if(m.logo){LOGO=m.logo;R.setProperty('--logo','url('+m.logo+')');document.querySelectorAll('.fbr img,.ph2 img,.pc .pi img').forEach(i=>i.src=m.logo)}
 if(m.wordmark){document.querySelectorAll('.brand img').forEach(i=>i.src=m.wordmark)}
 if(m.qris)QR=m.qris;
 const bn=(db.banners||[]).filter(b=>b.on!==false&&b.img);
 const bEl=document.querySelector('.bn');clearInterval(window.__bt);
 if(bEl&&bn.length){const img=bEl.querySelector('img');let i=0;const set=()=>{const b=bn[i%bn.length];img.src=b.img;img.alt=b.t||nm;bEl.setAttribute('href',b.link&&b.link!='#joki'&&b.link!='#laporan'?b.link:'https://jbpionzstore.web.id/')};set();if(bn.length>1)window.__bt=setInterval(()=>{i++;set()},(s.bannerSec||4)*1000)}
 else if(bEl&&m.banner){bEl.querySelector('img').src=m.banner}
 /* aturan */
 if(s.expiry)TTL=s.expiry*60e3;if(s.maxPerHour)MAXH=+s.maxPerHour;
 if(s.warning)WARN=s.warning;document.querySelectorAll('.wm div').forEach(e=>e.textContent=WARN);
 /* WhatsApp */
 const tpl=s.waTemplate||'Halo {toko}, saya tertarik dengan {produk} ({harga}). Masih tersedia?';
 wa=(a)=>'https://wa.me/'+WAN()+'?text='+encodeURIComponent(tpl.replace('{toko}',nm).replace('{produk}',a.t+' ('+a.g+')').replace('{harga}',rp(a.p)));
 document.querySelectorAll('a[href*="6280000000000"],a[data-wa]').forEach(a=>{a.href='https://wa.me/'+WAN()});
 /* katalog: akun + produk digital */
 accs.length=0;
 (db.accounts||[]).filter(a=>a.s!=='Draft').forEach(a=>accs.push({id:+a.id,t:a.t,g:a.g,d:a.d||'',p:+a.p||0,o:+a.o||0,s:T2[a.s]||'T',img:a.img||'',imgs:[a.img,a.img2,a.img3].filter(Boolean),lv:a.lv,rk:a.rk,ft:a.featured}));
 gs.length=0;gs.push('Semua');accs.forEach(a=>{if(!gs.includes(a.g))gs.push(a.g)});if(!gs.includes(gf))gf='Semua';
 /* kontak */
 cts.length=0;const now=Date.now();
 (db.contacts||[]).filter(c=>c.ap==='Aktif'&&!c.bl&&c.pay==='Lunas'&&(!c.until||new Date(c.until).getTime()>now-864e5)).forEach(c=>cts.push({n:c.n,d:c.d||'',b:c.b&&c.b!='-'?c.b:'',c:c.c||'Jasa',k:+c.k||0,w:pn(c.w)}));
 bl.length=0;(db.blocked||[]).forEach(b=>bl.push(pn(b.w)));
 /* paket joki */
 PKS.length=0;(db.packages||[]).filter(p=>p.on!==false).forEach(p=>PKS.push({id:p.id,t:p.t,d:p.d||'',e:p.days+' hari',p:+p.p||0,x:(p.feat||'').split('\n').map(x=>x.trim()).filter(Boolean),hot:p.hot}));
 const pk=document.getElementById('pks');if(pk)pk.innerHTML=PKS.map(p=>`<div class="jp rv in"><h3>${esc(p.t)}${p.hot?' <span class="bd">Terlaris</span>':''}</h3><p class="mute sm">${esc(p.d)}</p><ul><li>${sv('clock')}Estimasi pengerjaan ${esc(p.e)}</li>${p.x.map(x=>`<li>${sv('ok')}${esc(x)}</li>`).join('')}</ul><div class="price">${rp(p.p)}</div><a class="btn" href="#pesan-${p.id}">Pesan Paket ${sv('arrow')}</a></div>`).join('')||'<p class="mute">Belum ada paket aktif.</p>';
 FREE.length=0;(db.freebies||[]).filter(f=>f.on!==false).forEach(f=>FREE.push(f));if(!document.getElementById('v-gratis').hidden)drawG();buildNav();drawFT();
 ADD.length=0;(db.addons||[]).filter(a=>a.on!==false).forEach(a=>ADD.push([a.id,a.t,a.d||'',+a.p||0]));
 /* kartu beranda */
 const pc=document.getElementById('pk');
 if(pc&&db.homeCards){pc.innerHTML=db.homeCards.filter(c=>c.on!==false).map(c=>{let price=+c.price;if(!price){if(c.auto=='joki')price=Math.min(...PKS.map(p=>p.p),1e12);else if(c.auto&&c.auto.startsWith('game:')){const l=accs.filter(a=>a.g==c.auto.slice(5)&&a.s!='X').map(a=>a.p);price=l.length?Math.min(...l):0}}
  const gm=c.auto&&c.auto.startsWith('game:')?`catalog('${c.auto.slice(5).replace(/'/g,'')}')`:'';
  return `<div class="pc rv in"><div class="pi"><img src="${c.img||LOGO}" alt=""><span class="tg">${esc(c.tag||'')}</span></div><div class="pb"><h3>${esc(c.t)}</h3><span class="fr">Harga mulai dari</span><span class="pp">${price&&price<1e12?rp(price):'-'}</span><a class="btn" href="${esc(c.link||'#produk')}"${gm?` onclick="${gm}"`:''}>${esc(c.btn||'Lihat')} ${sv('arrow')}</a></div></div>`}).join('')}
 /* informasi */
 const P=db.pages||{};
 const ctk=(l,sub,u)=>`<a class="lk" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(l)}</b><span class="mute sm">${esc(sub)}</span></a>`;
 const wl=[];if(s.waJoki)wl.push(ctk('WA Joki Kontak',show(s.waJoki)+' · Tanya paket push kontak','https://wa.me/'+pn(s.waJoki)));if(s.waJual)wl.push(ctk('WA Jual / Beli',show(s.waJual)+' · Beli dan jual akun','https://wa.me/'+pn(s.waJual)));if(!wl.length&&s.waMain)wl.push(ctk('WhatsApp Admin',show(s.waMain),'https://wa.me/'+WAN()));
 const sc=[];if(s.channel)sc.push(ctk('Saluran WhatsApp','Info dan pengumuman',s.channel));if(s.group)sc.push(ctk('Grup WhatsApp','Gabung grup '+nm,s.group));
 const so=[];if(s.instagram)so.push(ctk('Instagram','@'+s.instagram.replace(/^@|.*instagram\.com\//g,''),'https://instagram.com/'+s.instagram.replace(/^@|.*instagram\.com\//g,'')));if(s.tiktok)so.push(ctk('TikTok','@'+s.tiktok.replace(/^@/,''),'https://tiktok.com/@'+s.tiktok.replace(/^@/,'')));
 const para=t=>'<div class="mute" style="white-space:pre-line">'+esc(t||'')+'</div>';
 const faq=(db.faq||[]).map(f=>`<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
 const steps=(db.steps||[]).map(x=>`<div><h3>${esc(x.t)}</h3><p class="mute sm">${esc(x.d)}</p></div>`).join('');
 const O={};O['Cara pesan']='<div class="steps">'+steps+'</div>';O['FAQ']=faq||'<p class="mute">Belum ada pertanyaan.</p>';
 O['Syarat']=para(P.syarat);O['Anti-penipuan']=para(String(P.anti||'').replace(/\s*Laporkan nomor mencurigakan di halaman Laporan\./g,''));
 O['Kontak']=(s.contactNote?'<p class="mute sm" style="margin-bottom:6px">'+esc(s.contactNote)+'</p>':'')+(wl.length?'<h3 style="margin:18px 0 8px">WhatsApp</h3><div class="two" style="margin-top:0">'+wl.join('')+'</div>':'')+(sc.length?'<h3 style="margin:18px 0 8px">Saluran dan Grup</h3><div class="two" style="margin-top:0">'+sc.join('')+'</div>':'')+(so.length?'<h3 style="margin:18px 0 8px">Media sosial</h3><div class="two" style="margin-top:0">'+so.join('')+'</div>':'');
 O['Privasi']=para(P.privasi);O['Tentang']=para(P.tentang);
 for(const k in info)delete info[k];for(const k in O)info[k]=O[k];if(!info[it])it='Cara pesan';
 /* tile beranda */
 const tl=document.getElementById('tiles');if(tl&&db.tiles){tl.innerHTML=db.tiles.filter(t=>t.on!==false&&t.link!='#gratis'&&t.link!='#laporan').map(t=>`<a class="tile" href="${esc(t.link)}"${t.link=='#informasi'&&t.tab?` onclick="it='${t.tab}';drawI()"`:''}>${sv(t.icon||'info')}<b>${esc(t.t)}</b></a>`).join('')}
 if(typeof drawStats=='function')drawStats();
 /* mode pemeliharaan */
 let mo=document.getElementById('pnz-mt');
 if(s.maintenance){if(!mo){mo=document.createElement('div');mo.id='pnz-mt';mo.style.cssText='position:fixed;inset:0;z-index:99;background:var(--bg);display:grid;place-items:center;text-align:center;padding:24px';document.body.appendChild(mo)}mo.innerHTML='<div><img src="'+(m.logo||LOGO)+'" style="width:min(260px,70vw);height:auto;margin-bottom:18px"><h1 style="font-size:32px;margin-bottom:10px">Sedang pemeliharaan</h1><p class="mute" style="max-width:44ch;margin:auto">'+esc(s.maintenanceMsg||'Kami sedang memperbarui situs. Silakan kembali beberapa saat lagi.')+'</p></div>'}else if(mo)mo.remove();
 if(s.announce&&s.announceOn){let an=document.getElementById('pnz-an');if(!an){an=document.createElement('div');an.id='pnz-an';an.className='tick';document.body.insertBefore(an,document.body.firstChild)}an.innerHTML=esc(s.announce)}else{const an=document.getElementById('pnz-an');if(an)an.remove()}
 /* gambar kartu */
 document.querySelectorAll('.cu').length;
 if(typeof drawP=='function'&&!document.getElementById('v-produk').hidden)drawP();
 if(typeof drawC=='function'&&document.getElementById('cts')&&document.getElementById('jc'))drawC();
 if(typeof drawI=='function')drawI();
 const h=(location.hash||'').slice(1);if(h.startsWith('akun-'))document.getElementById('dt').innerHTML=det(h.slice(5));
 if(h.startsWith('klaim-')&&(!KC||KC.id!=h.slice(6)))klaim(h.slice(6));
 }catch(err){console.error('pnz-bridge',err)}
}
window.PNZ_APPLY=apply;
addEventListener('message',e=>{const d=e.data;if(!d||e.origin!==location.origin)return;if(d.type=='pnz-db'){window.__pnzLive=1;apply(d.db)}if(d.type=='pnz-nav'){location.hash=d.hash||'';window.H=null;route()}});
addEventListener('storage',e=>{if(e.key==KEY){try{apply(JSON.parse(e.newValue))}catch(x){}}if(e.key=='pnz_ord'){try{OS=JSON.parse(e.newValue||'{}');const h=location.hash.slice(1);if(h.startsWith('lacak-'))lacak(h.slice(6))}catch(x){}}});
fetch('/api/site').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.settings&&!window.__pnzLive)apply(j)}).catch(()=>{})
setInterval(()=>{if(window.__pnzLive||document.hidden)return;fetch('/api/site').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.settings&&!!j.settings.maintenance!==!!document.getElementById('pnz-mt'))location.reload()}).catch(()=>{})},60000);
try{parent!==window&&parent.postMessage({type:'pnz-ready'},'*')}catch(e){}
})();
