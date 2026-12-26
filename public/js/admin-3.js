/* tema terang sebagai bawaan, label tabel di HP, menu bawah */
try{if(!localStorage.getItem('pnz_adm_theme'))document.documentElement.dataset.theme='light'}catch(e){}
(function(){const app=document.getElementById('app'),view=document.getElementById('view'),bar=document.createElement('nav');bar.id='bbar';app.appendChild(bar);
function labels(){view.querySelectorAll('.tw table').forEach(t=>{const h=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());t.querySelectorAll('tbody tr').forEach(r=>[...r.children].forEach((c,i)=>{if(h[i]&&c.colSpan==1)c.dataset.l=h[i]}))})}
function menu(){const L=[...document.querySelectorAll('#nav a.ni')],pick=['dashboard','akun','pesanan'].map(id=>L.find(a=>a.dataset.to==id)).filter(Boolean);
 const html=pick.map(a=>`<a class="${a.classList.contains('on')?'on':''}" href="#/${a.dataset.to}" data-act="go" data-to="${a.dataset.to}">${a.querySelector('svg').outerHTML}<span>${a.querySelector('span').textContent}</span></a>`).join('')+'<button type="button" data-act="menu"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Menu</span></button>';
 if(bar.dataset.h!==html){bar.dataset.h=html;bar.innerHTML=html}}
new MutationObserver(labels).observe(view,{childList:true,subtree:true});
new MutationObserver(menu).observe(document.getElementById('nav'),{childList:true})})();
