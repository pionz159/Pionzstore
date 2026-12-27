/* Hitung halaman yang dibuka (tanpa data pribadi); pratinjau dari admin tidak dihitung */
(function(){if(parent!==window)return;
const kirim=page=>fetch('/api/hit',{method:'POST',headers:{'content-type':'application/json','x-pnz':'1'},body:JSON.stringify({page})}).catch(()=>{});
const catat=()=>{const h=location.hash.slice(1)||'home';if(!h.startsWith('lacak'))kirim(h)};
try{if(!sessionStorage.pnzv){sessionStorage.pnzv=1;kirim('kunjungan')}}catch(e){}
catat();addEventListener('hashchange',catat)})();
