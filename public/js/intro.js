/* Animasi masuk: setiap halaman dimuat, ketuk untuk melewati */
(function(){
if(parent!==window)return;
document.head.insertAdjacentHTML('beforeend',`<style>
#intro{position:fixed;inset:0;z-index:9999;background:#fff;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;transition:transform .6s cubic-bezier(.76,0,.24,1)}
#intro.pergi{transform:translateY(-100%)}
#intro s{position:absolute;left:-30%;width:160%;height:13vh;transform:rotate(-12deg);text-decoration:none}
#intro .a{top:-2vh;background:#0b2350;animation:inKiri .7s cubic-bezier(.2,.8,.2,1) both}
#intro .b{top:11vh;height:3vh;background:#0b6fe0;animation:inKiri .7s .12s cubic-bezier(.2,.8,.2,1) both}
#intro .c{bottom:-2vh;background:#0b2350;animation:inKanan .7s cubic-bezier(.2,.8,.2,1) both}
#intro .d{bottom:11vh;height:3vh;background:#0b6fe0;animation:inKanan .7s .12s cubic-bezier(.2,.8,.2,1) both}
#intro img{width:min(280px,74vw);animation:inCap .55s .25s cubic-bezier(.2,1.6,.4,1) both}
#intro small{display:block;margin-top:26px;font-size:14px;font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:#0b2350;animation:inNaik .4s .6s ease both}
#intro h1{margin:6px 0 0;font-size:clamp(34px,11vw,56px);line-height:1;font-weight:900;font-style:italic;color:#0b6fe0;white-space:nowrap}
#intro h1 span{display:inline-block;animation:inHuruf .4s cubic-bezier(.2,1.7,.4,1) both}
#intro p{margin:18px 0 0;padding:8px 18px;border-radius:99px;background:#0b2350;color:#fff;font-size:14px;font-weight:600;animation:inNaik .4s 1.35s ease both}
@keyframes inKiri{from{translate:-110% 0}}
@keyframes inKanan{from{translate:110% 0}}
@keyframes inCap{from{opacity:0;transform:scale(1.8) rotate(-8deg)}}
@keyframes inNaik{from{opacity:0;transform:translateY(16px)}}
@keyframes inHuruf{from{opacity:0;transform:translateY(34px) scale(.6)}}
@media(prefers-reduced-motion:reduce){#intro *{animation:none!important}#intro{transition:none}}
</style>`);
const el=document.createElement('div');el.id='intro';
el.innerHTML='<s class="a"></s><s class="b"></s><s class="c"></s><s class="d"></s><img src="/logo-wordmark.png" alt="Pionz Store"><small>Selamat datang di</small><h1>'+[...'PIONZ STORE'].map((h,i)=>`<span style="animation-delay:${.75+i*.05}s">${h===' '?'&nbsp;':h}</span>`).join('')+'</h1><p>Akun game &amp; Joki Kontak</p>';
document.body.appendChild(el);
let selesai=false;const tutup=()=>{if(selesai)return;selesai=true;el.classList.add('pergi');setTimeout(()=>el.remove(),650)};
el.onclick=tutup;setTimeout(tutup,2600);
})();
