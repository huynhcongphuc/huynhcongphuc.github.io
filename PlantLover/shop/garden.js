(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const main = byId('main'), list = byId('items'), query = byId('q'), sort = byId('order');
  const chips = [...document.querySelectorAll('button[data-group]')];
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
  function entry(el, pos) {
    const title = el.querySelector('h3').dataset, kind = el.querySelector('.kind span').dataset;
    const words = normalize([title.vi,title.en,kind.vi,kind.en,el.querySelector('.seller').textContent,el.dataset.id].join(' '));
    return {el, pos, words, price:Number(el.dataset.price)};
  }
  const rows = [...list.children].map(entry);
  const fishing = entry(byId('fishing').querySelector('article'),0);
  const lang = () => document.documentElement.lang.startsWith('en')?'en':'vi';
  let group = 'all';
  function render() {
    const q = normalize(query.value).split(' ').filter(Boolean);
    const hit = item => {
      const names = item.words.split(' ');
      return !q.length || item.words.includes(q.join(' ')) ||
        q.every(word=>names.some(name=>word.length<=2 ? name===word : name.includes(word)));
    };
    let total = 0;
    for (const item of rows) {
      item.el.hidden = !(group==='all'||item.el.dataset.group===group)||!hit(item);
      if (!item.el.hidden) total++;
    }
    byId('total').textContent = total;
    byId('empty').hidden = total>0;
    byId('fishing').hidden = group!=='all'||!hit(fishing);
    chips.forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.group===group)));
  }
  function order(){
    const dir = sort.value==='high'?-1:1;
    const sorted = rows.slice();
    if(sort.value!=='default') sorted.sort((a,b)=>dir*(a.price-b.price)||a.pos-b.pos);
    list.append(...sorted.map(r=>r.el));
  }
  function translate(){
    const en = lang()==='en';
    document.title = en ? main.dataset.titleEn : main.dataset.titleVi;
    document.querySelector('meta[name=description]').content = en ? main.dataset.descEn : main.dataset.descVi;
    query.placeholder = en?'Search products or shops':'Tìm sản phẩm hoặc shop';
    query.setAttribute('aria-label',query.placeholder);
    sort.setAttribute('aria-label',en?'Sort products':'Sắp xếp sản phẩm');
    document.querySelector('.groups').setAttribute('aria-label',en?'Plant care categories':'Nhóm chăm cây');
    document.querySelector('.nav-cta').textContent=en?'Home':'Trang chủ';
    document.querySelectorAll('.plant-card').forEach(c=>{
      const name = c.querySelector('h3').dataset[lang()];
      c.querySelector('img').alt = name;
      c.querySelector('a').setAttribute('aria-label',name+' · '+c.querySelector('strong').textContent+' · '+(en?'View on Shopee':'Xem trên Shopee'));
    });
    render();
  }
  chips.forEach(chip=>chip.addEventListener('click',()=>{group=chip.dataset.group;render();}));
  query.addEventListener('input',render);
  sort.addEventListener('change',order);
  byId('undo').addEventListener('click',()=>{
    query.value='';group='all';sort.value='default';order();render();query.focus();
  });
  document.addEventListener('site-language-applied',translate);
  document.addEventListener('DOMContentLoaded',translate);
  window.addEventListener('pageshow',()=>{order();render();});
})();
