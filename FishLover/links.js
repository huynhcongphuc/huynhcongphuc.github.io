// Affiliate URLs and photos are embedded in shop/index.html by item ID.
// Links work with JavaScript disabled. Nothing is sent to Shopee before a click.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const items = $('items');
  if (!items) return;
  const input = $('q'), order = $('order');
  const rows = Array.from(items.children), buttons = [...document.querySelectorAll('[data-filter]')];
  const text=(vi,en)=>document.documentElement.lang.startsWith('en')?en:vi;
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
  const index=rows.map(el=>{
    const h=el.querySelector('h3');
    return {el,price:Number(el.dataset.price),group:el.dataset.category,
      terms:fold([h.dataset.vi,h.dataset.en,el.querySelector('.merchant').textContent,el.dataset.id].join(' '))};
  });
  let filter='all';
  function render() {
    const tokens=fold(input.value).split(' ').filter(Boolean);
    let count=0;
    for(const {el,group,terms} of index) {
      el.hidden=!(filter==='all'||filter===group)||!tokens.every(t=>terms.includes(t));
      if (!el.hidden) count++;
      el.classList.remove('chosen');
    }
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
    $('total').textContent=count+' '+text('sản phẩm',count===1?'product':'products');
    $('noitems').hidden=!!count;
  }
  function sort() {
    const list=index.slice(), dir=order.value==='high'?-1:1;
    if (order.value!=='default') list.sort((a,b)=>dir*(a.price-b.price));
    items.append(...list.map(r=>r.el));
    render();
  }
  function reset() {
    filter='all';
    input.value='';
    order.value='default';
    sort();
  }
  function update() {
    input.placeholder=text('Tìm sản phẩm hoặc shop','Find a product or seller');
    input.setAttribute('aria-label',input.placeholder);
    order.setAttribute('aria-label',text('Sắp xếp','Sort by'));
    document.querySelector('.gear-filters').setAttribute('aria-label',text('Nhóm sản phẩm','Product categories'));
    rows.forEach(row=>{
      const title=row.querySelector('h3').textContent, seller=row.querySelector('.merchant').textContent.trim();
      row.querySelector('a').setAttribute('aria-label',title+' · '+seller+' · '+text('Xem trên Shopee','View on Shopee'));
    });
    render();
  }
  buttons.forEach(b=>b.addEventListener('click',()=>{
    filter=b.dataset.filter;
    render();
    if(location.hash && location.hash!=='#catalog') history.replaceState(null,'',location.pathname+location.search+'#catalog');
  }));
  input.addEventListener('input',render);
  order.addEventListener('change',sort);
  $('undo').addEventListener('click',()=>{reset();input.focus()});
  window.fishCatalog=Object.freeze({reset,update});
  update();
})();
