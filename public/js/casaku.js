/* QRIS dinamis casaku: ganti QRIS manual di halaman pembayaran */
const lacakAsli=lacak;
lacak=function(k,s){const r=lacakAsli(k,s),o=OS[k],img=document.querySelector('#lc img.qr');
if(img&&o&&o.qr&&o.pay=='Belum dibayar'&&!o.dead&&window.QRCode){const box=img.parentElement;
box.innerHTML=`<p class="mute sm">Total pembayaran (harus persis)</p><h2 style="font-size:34px;color:var(--blue)">${rp(o.total)}</h2><div id="cqr" style="display:inline-block;background:#fff;padding:12px;margin:12px 0"></div><p class="mute sm">Scan QRIS ini. Status berubah jadi Lunas otomatis, tidak perlu unggah bukti.</p><p>Sisa waktu <b id="cdw">${mmss(o.exp-Date.now())}</b></p>`;
new QRCode($('cqr'),{text:o.qr,width:240,height:240,correctLevel:QRCode.CorrectLevel.M})}
return r};
if(location.hash.startsWith('#lacak-'))lacak(location.hash.slice(7));
