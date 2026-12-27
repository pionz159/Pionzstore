/* Form komplain di halaman pesanan yang sudah lunas */
const lacakKomplain=lacak;
lacak=function(k,s){const r=lacakKomplain(k,s),o=OS[k],lc=document.getElementById('lc');
if(o&&lc&&+o.total>0&&o.pay=='Lunas'&&!o.dead&&o.tok&&!document.getElementById('kmp'))lc.insertAdjacentHTML('beforeend','<div class="sc"><div class="bd3" id="kmp"><h3>Komplain &amp; garansi</h3><p class="mute sm">Berlaku sampai 7 hari setelah pesanan selesai.</p><textarea id="kmt" rows="3" maxlength="500" placeholder="Tulis masalahnya" style="width:100%;margin:10px 0"></textarea><button class="btn" id="kmb">Kirim komplain</button></div></div>');
const b=document.getElementById('kmb');if(b)b.onclick=()=>{b.disabled=true;fetch('/api/orders/'+encodeURIComponent(k)+'/komplain',{method:'POST',headers:{'content-type':'application/json','x-pnz':'1'},body:JSON.stringify({tok:o.tok,msg:document.getElementById('kmt').value})}).then(async x=>{const j=await x.json();toast(x.ok?'Komplain terkirim, admin akan menghubungimu':j.msg);if(x.ok)document.getElementById('kmt').value=''}).catch(()=>toast('Koneksi bermasalah')).finally(()=>b.disabled=false)};
return r};
if(location.hash.startsWith('#lacak-'))lacak(location.hash.slice(7));
