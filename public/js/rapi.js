/* Beranda ringkas: dua tombol utama dan daftar harga joki */
(function(){const hero=document.querySelector('#v-home .hero3');if(!hero)return;
hero.insertAdjacentHTML('afterend','<div class="cta2"><a class="btn" href="#joki">Joki Kontak</a><a class="btn g" href="#produk">Lihat Produk</a></div><div id="harga"></div>');
const isi=()=>{const el=document.getElementById('harga'),L=PKS.filter(p=>p.p>0);el.innerHTML=L.length?'<div class="hd2"><h2>Harga Joki Kontak</h2></div><div class="daftar">'+L.map(p=>`<a href="#joki"><span>${esc(p.t)}</span><b>${rp(p.p)}</b></a>`).join('')+'</div>':''};
isi();const src=document.getElementById('pks');if(src)new MutationObserver(isi).observe(src,{childList:true})})();
/* Tampilan pembayaran berhasil */
const lacakRapi=lacak;
lacak=function(k,s){const r=lacakRapi(k,s),o=OS[k],lc=document.getElementById('lc');
if(o&&lc&&+o.total>0&&o.pay=='Lunas'&&o.st<3&&!o.dead&&!lc.querySelector('.sukses'))lc.insertAdjacentHTML('afterbegin',`<div class="sukses"><i>✓</i><h2>Pembayaran berhasil</h2><p class="mute sm">${rp(o.total)} sudah diterima. Pesananmu masuk antrean.</p></div>`);
return r};
if(location.hash.startsWith('#lacak-'))lacak(location.hash.slice(7));
