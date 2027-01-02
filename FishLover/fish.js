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
      window.fishCatalog?.reset();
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
  if (page === '3' && window.fishCatalog) update=window.fishCatalog.update;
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
