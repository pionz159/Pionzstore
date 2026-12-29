/* Animasi masuk: logo, teks, progres kiri ke kanan. Ketuk untuk melewati */
(function(){
if(parent!==window)return;
document.head.insertAdjacentHTML('beforeend',`<style>
#intro{position:fixed;inset:0;z-index:9999;background:#fff;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;transition:opacity .45s,transform .45s}
#intro.pergi{opacity:0;transform:scale(1.15);pointer-events:none}
#intro .lg{position:relative;width:min(290px,76vw);animation:inMasuk .75s cubic-bezier(.2,1.6,.4,1) both}
#intro .lg img{display:block;width:100%;animation:inLayang 1.6s .8s ease-in-out infinite}
#intro .lg:after{content:"";position:absolute;inset:-10px auto -10px 0;width:34px;background:#ffffffcc;transform:translateX(-90px) skewX(-20deg);animation:inKilat 1s .8s ease-in-out}
#intro .lg{overflow:hidden;padding:10px 0}
#intro u{position:absolute;left:50%;top:40%;width:12px;height:12px;text-decoration:none;background:#0b6fe0;animation:inPecah 1.1s .45s ease-out both}
#intro u:nth-of-type(3n){background:#0b2350;border-radius:50%}#intro u:nth-of-type(3n+1){background:#35b4ff;width:8px;height:18px}
#intro h1{margin:14px 0 22px;font-size:clamp(19px,5.4vw,26px);line-height:1.45;color:#0b2350}
#intro h1 span{display:inline-block;animation:inKata .45s cubic-bezier(.2,1.8,.4,1) both}
#intro .bar{width:min(260px,70vw);height:14px;border-radius:14px;border:2px solid #0b2350;padding:2px;box-sizing:border-box;text-align:left}
#intro .bar b{display:block;height:100%;border-radius:8px;background:repeating-linear-gradient(115deg,#0b6fe0 0 10px,#35b4ff 10px 18px);animation:inIsi 2.2s ease-in-out both,inJalan .5s linear infinite}
#intro small{margin-top:8px;font-weight:800;color:#0b6fe0}
@keyframes inMasuk{from{opacity:0;transform:translateX(-110vw) rotate(-14deg)}}
@keyframes inLayang{50%{transform:translateY(-7px) scale(1.04)}}
@keyframes inKilat{to{transform:translateX(420px) skewX(-20deg)}}
@keyframes inPecah{from{opacity:1;transform:translate(0,0) scale(.2)}to{opacity:0;transform:translate(var(--x),var(--y)) rotate(320deg) scale(1.3)}}
@keyframes inKata{from{opacity:0;transform:translateX(-30px) scale(.5)}}
@keyframes inIsi{from{width:0}to{width:100%}}
@keyframes inJalan{to{background-position:20px 0}}
@media(prefers-reduced-motion:reduce){#intro *{animation:none!important}#intro u{display:none}#intro .lg:after{display:none}}
</style>`);
const el=document.createElement('div');el.id='intro';
const pecahan=Array.from({length:18},(_,i)=>{const a=i*Math.PI/9,j=110+(i%3)*55;return `<u style="--x:${Math.round(Math.cos(a)*j)}px;--y:${Math.round(Math.sin(a)*j*1.4)}px"></u>`}).join('');
el.innerHTML=pecahan+'<div class="lg"><img src="/logo-wordmark.png" alt="Pionz Store"></div><h1>'+'Selamat datang di Pionz Store'.split(' ').map((w,i)=>`<span style="animation-delay:${.6+i*.12}s">${w}</span>`).join(' ')+'</h1><div class="bar"><b></b></div><small>0%</small>';
document.body.appendChild(el);
const t0=performance.now(),angka=el.querySelector('small');(function hitung(){const p=Math.min(100,Math.round((performance.now()-t0)/22));angka.textContent=p+'%';if(p<100&&el.isConnected)requestAnimationFrame(hitung)})();
let selesai=false;const tutup=()=>{if(selesai)return;selesai=true;el.classList.add('pergi');setTimeout(()=>el.remove(),500)};
el.onclick=tutup;setTimeout(tutup,2500);
})();
