(() => {
'use strict';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('[data-motion-toggle]');
let paused = reduced.matches;
const setMotion = () => {
 document.body.dataset.motion = paused || reduced.matches ? 'paused' : 'running';
 if (motion) { motion.disabled = reduced.matches; motion.textContent = reduced.matches ? 'Motion reduced' : paused ? 'Resume motion' : 'Pause motion'; motion.setAttribute('aria-pressed',String(paused)); }
};
motion?.addEventListener('click',() => { paused = !paused; setMotion(); });
reduced.addEventListener('change',setMotion);setMotion();
const footer = document.querySelector('.studio-footer');
if(footer && 'IntersectionObserver' in window){
 const footerObserver = new IntersectionObserver(entries=>document.body.classList.toggle('footer-in-view',entries[0].isIntersecting),{threshold:0});
 footerObserver.observe(footer);
}
const progress = document.querySelector('.page-progress>span');
const topLink = document.querySelector('.floating-top');
const live = document.querySelector('.cx-live');
/* "Top" waits until there is something to go back to, and never lies on the live demo. */
const updateTopLink = () => {
 if(!topLink) return;
 const button = topLink.getBoundingClientRect();
 const demo = live?.getBoundingClientRect();
 const covers = demo && demo.top < button.bottom && demo.bottom > button.top;
 topLink.classList.toggle('is-idle',Boolean(covers) || scrollY < innerHeight * .6);
};
let scrollFrame;
const updateProgress = () => {
 cancelAnimationFrame(scrollFrame);
 scrollFrame = requestAnimationFrame(() => {
  const total = document.documentElement.scrollHeight - innerHeight;
  updateTopLink();
  progress.style.width = (total > 0 ? Math.min(100,scrollY / total * 100) : 0) + '%';
 });
};
addEventListener('scroll',updateProgress,{passive:true});addEventListener('resize',updateProgress);updateProgress();
const features = {
 'exclusive-travel': {src:'assets/exclusive-home.jpg',name:'ExclusiveTravel',kind:'browser',caption:'A trip starts with curiosity. The experience should keep it going.',domain:'ExclusiveTravel / discover',number:'01'},
 morrow: {src:'assets/morrow-impact.jpg',name:'Morrow',kind:'phone',caption:'What changes if I buy this? Make the consequence visible before the decision.',domain:'Morrow / purchase impact',number:'02'},
 dosty: {src:'assets/dosty-today.jpg',name:'Dosty',kind:'phone',caption:'Shared care starts with knowing who is doing what, today.',domain:'Dosty / today',number:'03'}
};
const picks = [...document.querySelectorAll('[data-feature]')];
picks.forEach(button => button.addEventListener('click',() => {
 const item=features[button.dataset.feature];
 picks.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 const area=document.querySelector('.feature-image'),image=area.querySelector('img');
 image.src=item.src;image.alt=item.name+' product interface';image.removeAttribute('width');image.removeAttribute('height');area.dataset.kind=item.kind;
 document.querySelector('#feature-link').href=button.dataset.feature+'.html#screens';
 document.querySelector('#feature-link').setAttribute('aria-label','Try '+item.name+' live');
 document.querySelector('#feature-domain').textContent=item.domain;
 document.querySelector('#feature-caption').textContent=item.caption;
 document.querySelector('.feature-counter').textContent=item.number+' / 03';
 if(!paused&&!reduced.matches){area.classList.remove('reveal-in');requestAnimationFrame(()=>area.classList.add('reveal-in'));}
}));
// Native details remain usable without JavaScript. Keep the disclosure copy in sync.
const notes=[...document.querySelectorAll('.insight-card')];
notes.forEach(note=>note.addEventListener('toggle',()=>{
 const label=note.querySelector('[data-note-label]');
 if(label)label.textContent=note.open?'Show less':label.dataset.noteClosed;
 if(note.open)notes.filter(other=>other!==note&&other.getAttribute('name')===note.getAttribute('name')).forEach(other=>{other.open=false;});
}));
const filters=[...document.querySelectorAll('[data-filter]')],cards=[...document.querySelectorAll('[data-project-card]')],search=document.querySelector('[data-project-search]');
let filter='all';
const normalize=value=>value.toLocaleLowerCase('en').normalize('NFKD').replace(/\p{Diacritic}/gu,'');
function filterCards(){let visible=0;const query=normalize(search.value.trim());cards.forEach(card=>{const show=(filter==='all'||card.dataset.category===filter)&&normalize(card.dataset.search).includes(query);card.hidden=!show;if(show)visible++;});document.querySelector('[data-project-count]').textContent=visible+' of '+cards.length+' projects';document.querySelector('.search-empty').hidden=visible>0;}
filters.forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));filterCards();}));
search?.addEventListener('input',filterCards);
// Direct links into the visual library open it before the browser scrolls.
function openFragment(){if(!location.hash)return;let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}const target=document.getElementById(id);if(!target)return;if(target.id==='visual-library')target.querySelector('.design-library').open=true;let p=target;while(p&&p!==document.body){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));}
document.querySelector('[data-detail-jump]')?.addEventListener('change',event=>{location.hash=event.target.value;});
addEventListener('hashchange',openFragment);openFragment();
const sectionSelect=document.querySelector('[data-case-jump]');
sectionSelect?.addEventListener('change',event=>{location.hash=event.target.value;});
const jumps=[...document.querySelectorAll('.case-jump a')];
if(jumps.length&&'IntersectionObserver'in window){
 const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){jumps.forEach(link=>{if(link.hash==='#'+entry.target.id){link.setAttribute('aria-current','location');if(sectionSelect)sectionSelect.value=link.hash;}else link.removeAttribute('aria-current');});}});},{rootMargin:'-10% 0px -65% 0px',threshold:0});
 jumps.forEach(link=>{const target=document.querySelector(link.hash);if(target)observer.observe(target);});
}
})();

(() => {
 const chooser = document.querySelector('#email-chooser');
 if (typeof chooser?.showModal === 'function') {
  document.querySelectorAll('[data-email-chooser]').forEach(link => {
   link.addEventListener('click', event => {
    event.preventDefault();
    chooser.showModal();
   });
  });
 }

 document.querySelectorAll('[data-copy-email]').forEach(button => {
  const container = button.closest('dialog, #contact-options');
  const address = container.querySelector('[data-email-address]');
  const status = container.querySelector('[data-copy-status]') || document.querySelector('.toast');
  let dismissToast;
  button.addEventListener('click', async () => {
   const email = address.textContent.trim();
   let message = 'Email copied.';
   try {
    await navigator.clipboard.writeText(email);
   } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(address);
    selection.removeAllRanges();
    selection.addRange(range);
    message = 'Email selected. Use your device’s Copy command.';
   }
   status.textContent = message;
   if (status.classList.contains('toast')) {
    status.classList.add('visible');
    clearTimeout(dismissToast);
    dismissToast = setTimeout(() => status.classList.remove('visible'), 3500);
   }
  });
 });
})();
