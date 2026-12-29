/* Ajakan gabung saluran setelah intro. Link diambil dari admin > Pengaturan */
(function(){
if(parent!==window||location.hash.startsWith('#lacak'))return;
try{if(localStorage.pnzNoJoin||sessionStorage.pnzJoin)return}catch(e){}
const mulai=Date.now();
fetch('/api/site').then(r=>r.json()).then(d=>{const s=(d&&d.settings)||{},link=String(s.channel||'');
if(!/^https:\/\/(www\.)?whatsapp\.com\/channel\/\w{5,}/.test(link)||s.maintenance)return;
const gratis=(d.freebies||[]).filter(f=>f.on!==false);
setTimeout(()=>tampil(link,gratis),Math.max(0,3100-(Date.now()-mulai)))}).catch(()=>{});
function tampil(link,gratis){
document.head.insertAdjacentHTML('beforeend',`<style>
#join{position:fixed;inset:0;z-index:300;background:#0b2350b3;display:flex;align-items:center;justify-content:center;padding:20px}
#join .k{position:relative;width:min(360px,100%);background:#fff;color:#0b2350;border-radius:18px;border-top:8px solid #0b6fe0;padding:24px 20px 18px;text-align:center}
#join h3{margin:0 0 8px;font-size:21px}#join p{margin:0 0 14px;font-size:14px;color:#3a5680}
#join .x{position:absolute;right:8px;top:6px;border:0;background:none;font-size:28px;line-height:1;color:#3a5680;padding:6px 10px;cursor:pointer}
#join a,#join .n{display:block;width:100%;box-sizing:border-box;padding:12px;border-radius:99px;font-weight:700;text-decoration:none;margin-top:8px;cursor:pointer}
#join .g{background:#0b6fe0;color:#fff}#join .h{border:2px solid #0b6fe0;color:#0b6fe0}#join .n{border:0;background:#eef5ff;color:#3a5680}
#join label{display:flex;gap:8px;justify-content:center;align-items:center;margin-top:12px;font-size:13px;color:#3a5680}#join input{width:auto}
</style>`);
const el=document.createElement('div');el.id='join';
el.innerHTML='<div class="k" role="dialog" aria-modal="true" aria-label="Gabung saluran"><button class="x" aria-label="Tutup">×</button><img src="/logo-wordmark.png" alt="Pionz Store" style="width:190px;max-width:80%;margin:0 auto 10px;display:block"><h3>Gabung saluran Pionz Store</h3><p>Dapat info stok akun, promo, dan jadwal joki gratis lebih dulu.</p><a class="g" target="_blank" rel="noopener">Gabung saluran</a>'+(gratis.length?'<a class="h" href="#gratis">Lihat produk gratis</a>':'')+'<button class="n">Nanti aja</button><label><input type="checkbox"> Jangan tampilkan lagi</label></div>';
el.querySelector('.g').href=link;document.body.appendChild(el);
const tutup=()=>{try{sessionStorage.pnzJoin=1;if(el.querySelector('input').checked)localStorage.pnzNoJoin=1}catch(e){}el.remove()};
el.querySelectorAll('.x,.n,a').forEach(b=>b.addEventListener('click',tutup));
el.addEventListener('click',e=>{if(e.target===el)tutup()});
}
})();
