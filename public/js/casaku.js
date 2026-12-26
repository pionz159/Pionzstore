/* QRIS dinamis casaku: ganti QRIS manual di halaman pembayaran */
const lacakAsli=lacak;
lacak=function(k,s){const r=lacakAsli(k,s),o=OS[k],img=document.querySelector('#lc img.qr');
if(img&&o&&o.qr&&o.pay=='Belum dibayar'&&!o.dead&&window.QRCode){const box=img.parentElement;
box.innerHTML=`<p class="mute sm">Total pembayaran (harus persis)</p><h2 style="font-size:34px;color:var(--blue)">${rp(o.total)}</h2><div id="cqr" style="display:inline-block;background:#fff;padding:12px;margin:12px 0"></div><p class="mute sm">Scan QRIS ini. Status berubah jadi Lunas otomatis, tidak perlu unggah bukti.</p><p>Sisa waktu <b id="cdw">${mmss(o.exp-Date.now())}</b></p>`;
new QRCode($('cqr'),{text:o.qr,width:240,height:240,correctLevel:QRCode.CorrectLevel.M})}
/* produk gratis selain joki: tanpa tahapan proses dan tanpa teks push kontak */
const lc=document.getElementById('lc');
if(lc&&o&&!+o.total&&(!o.t||o.t=='-')){const stp=lc.querySelector('.stp'),pre=lc.querySelector('pre');if(stp)stp.remove();const kartu=lc.querySelector('.sc'),nomor=lc.querySelector('.mono.mute');if(kartu&&kartu.querySelector('input[readonly]'))kartu.remove();if(nomor)nomor.remove();if(pre){pre.previousElementSibling.remove();pre.remove()}
const pk=String(o.pk||''),teks=pk.startsWith('Undian:')?'Menunggu undian':pk.startsWith('MENANG:')?'Menang':pk.startsWith('Tidak menang:')?'Tidak menang':'';
if(teks&&!o.dead&&o.st>=0)for(const el of lc.querySelectorAll('*'))if(!el.children.length&&el.textContent.trim()==STL[o.st])el.textContent=teks}
return r};
if(location.hash.startsWith('#lacak-'))lacak(location.hash.slice(7));
