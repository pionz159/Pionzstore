/* Animasi masuk: sekali per kunjungan, ketuk untuk melewati */
(function(){
if(parent!==window)return;
try{if(sessionStorage.pnzIntro)return;sessionStorage.pnzIntro=1}catch(e){}
document.head.insertAdjacentHTML('beforeend',`<style>
#intro{position:fixed;inset:0;z-index:9999;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;transition:transform .55s cubic-bezier(.7,0,.2,1)}
#intro.pergi{transform:translateY(-100%)}
#intro img{width:min(260px,70vw);animation:inLogo .6s cubic-bezier(.2,1.5,.4,1) both}
#intro h1{margin:0;font-size:clamp(22px,6.5vw,32px);color:#0b2350}
#intro h1 span{display:inline-block;margin:0 .14em;animation:inNaik .45s ease both}
#intro p{margin:0;color:#0b6fe0;font-weight:600;animation:inNaik .45s .75s ease both}
#intro i{width:180px;height:6px;border-radius:6px;background:#e3effd;overflow:hidden}
#intro i b{display:block;height:100%;background:#0b6fe0;animation:inIsi 1.9s ease-in-out both}
@keyframes inLogo{from{opacity:0;transform:scale(.5)}}
@keyframes inNaik{from{opacity:0;transform:translateY(18px)}}
@keyframes inIsi{from{width:0}to{width:100%}}
@media(prefers-reduced-motion:reduce){#intro *{animation:none!important}#intro{transition:none}}
</style>`);
const el=document.createElement('div');el.id='intro';
el.innerHTML='<img src="/logo-wordmark.png" alt="Pionz Store"><h1>'+'Selamat datang di Pionz Store'.split(' ').map((w,i)=>`<span style="animation-delay:${.2+i*.1}s">${w}</span>`).join(' ')+'</h1><p>Akun game &amp; Joki Kontak</p><i><b></b></i>';
document.body.appendChild(el);
let selesai=false;const tutup=()=>{if(selesai)return;selesai=true;el.classList.add('pergi');setTimeout(()=>el.remove(),600)};
el.onclick=tutup;setTimeout(tutup,2200);
})();
