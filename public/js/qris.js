/* QRIS statis jadi dinamis: nominal pesanan disisipkan ke QRIS toko */
function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
function qrisDinamis(asli,nominal){
  if(!asli.startsWith('000201')||crc16(asli.slice(0,-4))!==asli.slice(-4).toUpperCase())return null;
  const tag=[];for(let i=0;i<asli.length;){const id=asli.slice(i,i+2),n=+asli.slice(i+2,i+4);tag.push([id,asli.slice(i+4,i+4+n)]);i+=4+n}
  const jml=String(Math.round(nominal)),hasil=[];
  for(const [id,v] of tag){if(id==='54'||id==='63')continue;if(id==='58')hasil.push(['54',jml]);hasil.push([id,id==='01'?'12':v])}
  const s=hasil.map(([id,v])=>id+String(v.length).padStart(2,'0')+v).join('')+'6304';return s+crc16(s)}
let QRIS_ASLI={};
function bacaQR(src){if(QRIS_ASLI[src])return Promise.resolve(QRIS_ASLI[src]);
  return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{const k=Math.min(1,1200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const r=window.jsQR&&jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(r)QRIS_ASLI[src]=r.data;res(r?r.data:null)};im.onerror=()=>res(null);im.src=src})}
const lacakQris=lacak;
lacak=function(k,s){const r=lacakQris(k,s),o=OS[k],img=document.querySelector('#lc img.qr');
  if(img&&o&&+o.total>0&&o.pay!=='Lunas'&&window.QRCode)bacaQR(img.src).then(asli=>{const q=asli&&qrisDinamis(asli,o.total);if(!q||!img.isConnected)return;
    const box=document.createElement('div');box.className='qrdin';box.style.cssText='display:inline-block;background:#fff;padding:12px;margin:8px 0';
    img.replaceWith(box);new QRCode(box,{text:q,width:240,height:240,correctLevel:QRCode.CorrectLevel.M});
    for(const li of document.querySelectorAll('#lc ol li'))if(/Masukkan nominal/i.test(li.textContent))li.textContent='Pastikan nominal yang muncul '+rp(o.total)+'.';
    box.insertAdjacentHTML('afterend','<p class="mute sm">Nominal '+rp(o.total)+' terisi otomatis saat di-scan.</p>')});
  return r};
if(location.hash.startsWith('#lacak-'))lacak(location.hash.slice(7));
