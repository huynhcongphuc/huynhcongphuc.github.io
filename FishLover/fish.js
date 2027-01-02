/* Shared interface. The original site owns language selection and the main header. */
(() => {
  'use strict';
  const root = document.querySelector('.pond');
  const $ = id => document.getElementById(id);
  const isEn = () => document.documentElement.lang.startsWith('en');
  const txt = (vi,en) => isEn() ? en : vi;
  const page = root.dataset.page;
  let update = () => {};
  const guide = $('sizeGuide');
  function handleHash() {
    const key = location.hash.slice(1);
    if (key === 'sizeGuide' && guide && guide.hidden) $('sizeToggle').click();
    if (page === '3' && $(key)?.classList.contains('gear-card')) {
      chooseGroup('0');
      $(key).classList.add('chosen');
    }
    if (key && $(key) && root.contains($(key))) requestAnimationFrame(()=>$(key).scrollIntoView({block:'start'}));
  }
  if (guide) {
    document.querySelector('[data-guide]').addEventListener('click', () => {
      if (guide.hidden) $('sizeToggle').click();
    });
  }
  if (page === '1') {
    const fields = document.querySelectorAll('.checklist input');
    const count = () => {
      const n = Array.from(fields).filter(el=>el.checked).length;
      $('checked').textContent = n+' / '+fields.length;
      document.querySelector('.checklist progress').value = n;
    };
    fields.forEach(el=>el.addEventListener('change',count));
    count();
  }
  if (page === '2') {
    const input = $('daily'), n = $('meals');
    update = () => {
      const count = n.valueAsNumber, total = input.valueAsNumber;
      const valid = input.value !== '' && n.value !== '' && input.validity.valid && n.validity.valid;
      const f = x => x.toLocaleString(isEn()?'en-US':'vi-VN',{maximumSignificantDigits:5});
      $('portion').textContent = valid ? f(total/count)+' g' : '—';
      $('rationMessage').textContent = valid ?
        f(total)+' '+txt('g/ngày chia cho','g per day split across')+' '+count+' '+txt('bữa.','meal(s).') :
        input.value==='' ? txt('Nhập tổng lượng cám để chia đều cho các bữa.','Enter daily feed to split it equally across meals.') :
        txt('Lượng cám phải từ 0 đến 100.000 g và số bữa là số nguyên từ 1 đến 24.','Use 0–100,000 g and a whole number of meals between 1 and 24.');
      $('minus').disabled = count<=1;
      $('plus').disabled = count>=24;
      $('minus').setAttribute('aria-label',txt('Bớt một bữa','Remove a meal'));
      $('plus').setAttribute('aria-label',txt('Thêm một bữa','Add a meal'));
    };
    [input,n].forEach(el=>el.addEventListener('input',update));
    for (const [name,delta] of [['minus',-1],['plus',1]]) {
      $(name).addEventListener('click',()=>{
        n.value = Math.min(24,Math.max(1,Math.round(n.valueAsNumber||1)+delta));
        update();
      });
    }
  }
  function chooseGroup(group) {
    document.querySelectorAll('[data-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===group)));
    document.querySelectorAll('.gear-card').forEach(card=>{
      card.hidden=group!=='0' && card.dataset.category!==group;
      card.classList.remove('chosen');
    });
  }
  if (page === '3') {
    const links = document.querySelectorAll('a[data-item]');
    let sponsored = false;
    for (const a of links) {
      const link = window.fishLoverLinks?.[a.dataset.item]?.trim();
      if (!link) continue;
      try {
        const u = new URL(link);
        if (u.protocol!=='https:' || u.username || u.password || u.port ||
            !['s.shopee.vn','shopee.vn','shope.ee','shp.ee','vn.shp.ee'].includes(u.hostname)) continue;
        a.href = u.href;
        a.rel = 'sponsored nofollow noopener noreferrer';
        a.querySelector('span').dataset.vi = 'Xem trên Shopee';
        a.querySelector('span').dataset.en = 'View on Shopee';
        sponsored = true;
      } catch { /* An invalid link leaves the server-rendered search link intact. */ }
    }
    if(sponsored) {
      const msg=$('disclosure').querySelector('span');
      msg.dataset.vi='Trang có liên kết tiếp thị. Tôi có thể nhận hoa hồng khi bạn mua qua liên kết. Ảnh minh họa, giá và thông số theo nhà bán trên Shopee.';
      msg.dataset.en='I may earn a commission from qualifying purchases through affiliate links. Images are illustrative. Check current prices and specifications on Shopee.';
    }
    const filters=document.querySelectorAll('[data-filter]');
    filters.forEach(button=>button.addEventListener('click',()=>{
      chooseGroup(button.dataset.filter);
      if (location.hash && location.hash!=='#catalog') history.replaceState(null,'',location.pathname+location.search+'#catalog');
    }));
    update=()=>{
      document.querySelectorAll('.gear-photo img').forEach(img=>{
        img.alt = isEn()?img.dataset.altEn:img.closest('article').querySelector('h3').dataset.vi;
      });
      document.querySelector('.gear-filters').setAttribute('aria-label', txt('Lọc phụ kiện','Filter accessories'));
      links.forEach(link=>link.setAttribute('aria-label',link.querySelector('span').textContent+': '+link.closest('article').querySelector('h3').textContent));
    };
  }
  function sync() {
    const lang=isEn()?'en':'vi';
    for (const el of document.querySelectorAll('[data-en][data-vi]')) el.textContent=el.dataset[lang];
    document.title=isEn()?root.dataset.titleEn:root.dataset.titleVi;
    document.querySelector('meta[name=description]').content=isEn()?root.dataset.descEn:root.dataset.descVi;
    const homeLink=document.querySelector('#site-nav a[href="/FishLover/"]');
    const homeCTA=document.querySelector('#site-nav .nav-cta');
    if (homeCTA) homeCTA.textContent=txt("Trang chủ","Home");
    if (homeLink) homeLink.textContent=txt('Đam mê cá cảnh','Passion for Aquarium Fish');
    update();
  }
  document.addEventListener('site-language-applied',sync);
  window.addEventListener('hashchange',handleHash);
  document.addEventListener('DOMContentLoaded',()=>{sync();handleHash()});
  sync();
})();
