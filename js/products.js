document.addEventListener('DOMContentLoaded',()=>{
  const grid=document.querySelector('.product-grid');
  if(!grid)return;

  const cards=[...grid.querySelectorAll('.product-card')];
  const detailsList=cards.map(card=>card.querySelector('details')).filter(Boolean);

  const measureClosedHeight=()=>{
    if(grid.hidden)return;
    // Measure the common closed-card baseline without changing visible content.
    const previouslyOpen=detailsList.filter(d=>d.open);
    detailsList.forEach(d=>d.open=false);
    cards.forEach(card=>{card.style.removeProperty('--closed-card-height');card.classList.remove('is-open');});
    const maxHeight=Math.ceil(Math.max(...cards.map(card=>card.getBoundingClientRect().height)));
    cards.forEach(card=>card.style.setProperty('--closed-card-height',`${maxHeight}px`));
    previouslyOpen.forEach(d=>{d.open=true;d.closest('.product-card')?.classList.add('is-open');});
  };

  // Without JavaScript both sections are readable and the two links are normal anchors.
  const sectionLinks=[...document.querySelectorAll('.catalog-switch a')];
  const services=document.getElementById('dich-vu');
  const contact=document.getElementById('lien-he');
  function showSection(){
    const hash=location.hash;
    const consulting=hash==='#dich-vu'||hash==='#lien-he';
    grid.hidden=consulting;
    services.hidden=!consulting;
    sectionLinks.forEach(link=>{
      if(link.hash===(consulting?'#dich-vu':'#san-pham'))link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    if(!consulting) measureClosedHeight();
    if(hash==='#lien-he'||hash==='#san-pham'||hash==='#dich-vu'){
      requestAnimationFrame(()=>{
        const target=hash==='#lien-he'?contact:document.querySelector('.catalog-switch');
        const y=target.getBoundingClientRect().top;
        // Avoid scrolling past the switch when it is already in view.
        if(y<78||y>window.innerHeight-100||hash==='#lien-he')
          target.scrollIntoView({block:'start',behavior:'instant'});
      });
    }
  }
  window.addEventListener('hashchange',showSection);
  showSection();
  // A direct link can trigger a native fragment jump after DOMContentLoaded.
  if(location.hash==='#dich-vu'||location.hash==='#san-pham'||location.hash==='#lien-he'){
    window.addEventListener('load',showSection,{once:true});
  }
  document.addEventListener('site-language-applied',()=>{
    if(!grid.hidden)requestAnimationFrame(measureClosedHeight);
  });

  window.addEventListener('resize',()=>{
    clearTimeout(window.__productResizeTimer);
    window.__productResizeTimer=setTimeout(measureClosedHeight,150);
  },{passive:true});

  detailsList.forEach(details=>{
    details.addEventListener('toggle',()=>{
      const card=details.closest('.product-card');
      if(!card)return;
      if(details.open){
        // Keep the interaction focused: only one product expands at a time.
        detailsList.forEach(other=>{
          if(other!==details && other.open)other.open=false;
        });
        card.classList.add('is-open');
      }else{
        card.classList.remove('is-open');
      }
    });
  });
});
