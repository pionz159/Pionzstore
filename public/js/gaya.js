/* Maskot, pemisah bagian, dan kartu yang muncul saat di-scroll */
(function(){
const maskot=(id,judul,teks)=>{const v=document.getElementById(id);if(v)v.insertAdjacentHTML('afterbegin',`<div class="maskot"><img src="/maskot.jpg" alt="" width="92" height="92"><div><b>${judul}</b><span>${teks}</span></div></div>`)};
maskot('v-joki','Mau joki?','Pilih paket, isi data, lalu bayar.');
maskot('v-cek','Cek Pesanan','Masukkan nomor pesananmu di bawah.');
document.querySelectorAll('#v-home .hd2').forEach((h,i)=>{if(i)h.insertAdjacentHTML('beforebegin','<div class="garis"></div>')});
if(!('IntersectionObserver'in window))return;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('tampil');io.unobserve(e.target);setTimeout(()=>e.target.classList.remove('muncul','tampil'),700)}}),{threshold:.08});
const lihat=new WeakSet(),pasang=()=>document.querySelectorAll('.jp,#tiles>*,#harga .daftar').forEach(el=>{if(!lihat.has(el)){lihat.add(el);el.classList.add('muncul');io.observe(el)}});
pasang();new MutationObserver(pasang).observe(document.querySelector('main'),{childList:true,subtree:true});
})();
