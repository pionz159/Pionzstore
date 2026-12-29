/* Animasi masuk: logo, teks, garis progres dari kanan ke kiri. Ketuk untuk melewati */
(function(){
if(parent!==window)return;
document.head.insertAdjacentHTML('beforeend',`<style>
#intro{position:fixed;inset:0;z-index:9999;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;text-align:center;transition:opacity .4s}
#intro.pergi{opacity:0;pointer-events:none}
#intro img{width:min(260px,70vw)}
#intro h1{margin:0;font-size:clamp(19px,5.4vw,26px);line-height:1.35;color:#0b2350}
#intro i{display:flex;justify-content:flex-end;width:min(240px,66vw);height:8px;border-radius:8px;background:#e3effd;overflow:hidden}
#intro i b{height:100%;width:100%;background:#0b6fe0;border-radius:8px;animation:inIsi 2s ease-in-out both}
@keyframes inIsi{from{width:0}}
</style>`);
const el=document.createElement('div');el.id='intro';
el.innerHTML='<img src="/logo-wordmark.png" alt="Pionz Store"><h1>Selamat datang di Pionz Store</h1><i><b></b></i>';
document.body.appendChild(el);
let selesai=false;const tutup=()=>{if(selesai)return;selesai=true;el.classList.add('pergi');setTimeout(()=>el.remove(),450)};
el.onclick=tutup;setTimeout(tutup,2200);
})();
