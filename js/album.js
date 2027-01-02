// The site only stores authenticated ciphertext. No plaintext, session or key in web storage.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form=$('album-form'), input=$('album-password'), show=$('album-show'), submit=$('album-open');
  const box=$('album'), area=$('album-content'), grid=$('album-grid'), note=$('album-message');
  const dialog=$('album-viewer'), photo=dialog.querySelector('img'), count=$('album-progress');
  const partNames=["album-7c6ffed9ecb583d6.bin", "album-48393345b9271be4.bin", "album-8b4edb70008e7fbb.bin", "album-6b4defa937c555d1.bin", "album-1290a27f4df4d18c.bin", "album-40415717cfcd07cf.bin"];
  const idle=10*60*1000;
  let urls=[], current=0, request=null, last=0, timer=0, message='';
  const en=()=>document.documentElement.lang.startsWith('en');
  const say=(vi,eng)=>en()?eng:vi;
  const messages={
    ready:['',''], busy:['Đang mở album…','Opening album…'],
    denied:['Sai mật khẩu hoặc dữ liệu ảnh không còn nguyên vẹn.','Incorrect password or damaged album.'],
    expired:['Album đã tự khóa sau 10 phút không hoạt động.','Your album locked after 10 minutes of inactivity.'],
    offline:['Không tải được album. Hãy kiểm tra kết nối rồi thử lại.','Could not load the album. Check your connection and try again.'],
    unsupported:['Cần trình duyệt hỗ trợ mã hóa và kết nối HTTPS.','Use a browser with Web Crypto over HTTPS.']
  };
  function status(code) {
    message=code; note.textContent=say(...messages[code]);
    input.setAttribute('aria-invalid',String(code==='denied'));
    note.classList.toggle('failure', ['denied','offline','unsupported'].includes(code));
  }
  function caption(i){return say('Kỷ niệm ','Memory ')+(i+1);}
  function labels(){
    const showing=input.type==='text';
    show.setAttribute('aria-label',showing?say('Ẩn mật khẩu','Hide password'):say('Hiện mật khẩu','Show password'));
    show.setAttribute('aria-pressed',String(showing));
    dialog.setAttribute('aria-label',say('Xem ảnh trong album','Album viewer'));
    for(const [s,vi,eng] of [['prev','Ảnh trước','Previous photo'],['next','Ảnh tiếp theo','Next photo'],['close','Đóng ảnh','Close photo']])
      dialog.querySelector('.av-'+s).setAttribute('aria-label',say(vi,eng));
    [...grid.children].forEach((el,i)=>el.firstChild.alt=caption(i));
    if(dialog.open)photo.alt=caption(current);
    if(message)status(message);
  }
  function clearInput(){input.value='';input.type='password';labels();}
  function allow(enabled){input.disabled=show.disabled=submit.disabled=!enabled;}
  function display(i){
    if(!urls.length)return;
    current=(i+urls.length)%urls.length;
    photo.src=urls[current];photo.alt=caption(current);
    count.textContent=(current+1)+' / '+urls.length;
  }
  function closePhoto(){
    if(dialog.open)dialog.close();
    photo.removeAttribute('src');photo.alt='';count.textContent='';
  }
  function lock(reason='ready',focus=false){
    clearTimeout(timer);
    if(request)request.abort();
    request=null;last=0;
    closePhoto();
    grid.replaceChildren();
    for(const url of urls)URL.revokeObjectURL(url);
    urls=[];current=0;
    area.hidden=true;box.hidden=false;
    clearInput();allow(Boolean(window.crypto?.subtle));status(reason);
    if(focus){box.scrollIntoView({block:'center',behavior:'instant'});input.focus({preventScroll:true});}
  }
  function checkIdle(){
    if(!urls.length)return;
    const remaining=idle-(Date.now()-last);
    clearTimeout(timer);
    if(remaining<=0){lock('expired');return;}
    timer=setTimeout(checkIdle,remaining);
  }
  function touch(){
    if(!urls.length)return;
    const now=Date.now();
    if(now-last>=idle)lock('expired');
    else last=now;
  }
  async function load(signal){
    const parts=await Promise.all(partNames.map(async name=>{
      const r=await fetch('/memories/'+name,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
      if(!r.ok)throw Error('unavailable');
      const part=await r.arrayBuffer();
      if(!part.byteLength||part.byteLength>524288)throw Error('invalid');
      return part;
    }));
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  function pictures(data){
    const result=[], view=new DataView(data);
    let p=0;
    try{
      while(p<data.byteLength){
        const n=view.getUint32(p);p+=4;
        if(n<12||p+n>data.byteLength||result.length>=41||view.getUint32(p)!==0x52494646||view.getUint32(p+8)!==0x57454250)
          throw Error('invalid image');
        result.push(URL.createObjectURL(new Blob([new Uint8Array(data,p,n)],{type:'image/webp'})));
        p+=n;
      }
      if(result.length!==41)throw Error('incomplete');
      return result;
    }catch(error){result.forEach(url=>URL.revokeObjectURL(url));throw error;}
    finally {new Uint8Array(data).fill(0);}
  }
  function render(){
    const frag=document.createDocumentFragment();
    urls.forEach((url,i)=>{
      const button=document.createElement('button'),img=document.createElement('img');
      button.type='button';img.src=url;img.alt=caption(i);
      img.loading='lazy';img.decoding='async';button.append(img);
      button.addEventListener('click',()=>{if(urls.length){display(i);dialog.showModal();}});
      frag.append(button);
    });
    grid.replaceChildren(frag);
    box.hidden=true;area.hidden=false;status('ready');
    last=Date.now();checkIdle();
    $('album-lock').focus({preventScroll:true});
    area.scrollIntoView({block:'start',behavior:'instant'});
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(request||urls.length||!input.value.trim())return;
    const task=new AbortController();request=task;
    const bytes=new TextEncoder().encode(input.value.trim());
    clearInput();allow(false);status('busy');
    let error='offline';
    try{
      const material=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);
      bytes.fill(0);
      const pack=await load(task.signal);
      if(task.signal.aborted)return;
      if(String.fromCharCode(...pack.slice(0,4))!=='HCMA'||pack.length<48)throw Error('format');
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:pack.slice(4,20),iterations:1000000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
      if(task.signal.aborted)return;
      error='denied';
      const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:pack.slice(20,32),additionalData:pack.slice(0,32),tagLength:128},key,pack.subarray(32));
      if(task.signal.aborted){new Uint8Array(data).fill(0);return;}
      urls=pictures(data);render();
    }catch{
      if(!task.signal.aborted){lock(error);input.focus({preventScroll:true});}
    }finally{
      bytes.fill(0);
      if(request===task){request=null;allow(true);}
    }
  });
  show.addEventListener('click',()=>{input.type=input.type==='text'?'password':'text';labels();input.focus();});
  input.addEventListener('input',()=>{if(!request)status('ready');});
  for(const b of [$('album-lock'),dialog.querySelector('.av-lock')])b.addEventListener('click',()=>lock('ready',true));
  dialog.querySelector('.av-close').addEventListener('click',closePhoto);
  dialog.querySelector('.av-prev').addEventListener('click',()=>display(current-1));
  dialog.querySelector('.av-next').addEventListener('click',()=>display(current+1));
  dialog.addEventListener('click',e=>{if(e.target===dialog)closePhoto();});
  dialog.addEventListener('cancel',e=>{e.preventDefault();closePhoto();});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();e.stopPropagation();display(current+(e.key==='ArrowRight'?1:-1));
    }
  });
  for(const event of ['pointerdown','keydown','scroll','touchstart','wheel'])
    window.addEventListener(event,touch,{passive:true,capture:true});
  window.addEventListener('pagehide',()=>lock());
  window.addEventListener('pageshow',e=>{if(e.persisted)lock();else clearInput();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkIdle();});
  document.addEventListener('site-language-applied',labels);
  if(!window.crypto?.subtle){status('unsupported');return;}
  allow(true);labels();
})();
