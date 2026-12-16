(() => {
'use strict';
const node=document.querySelector('#case-story-data');if(!node)return;
const data=JSON.parse(node.textContent),tabs=[...document.querySelectorAll('[data-chapter]')];
function activate(id,focus=false){tabs.forEach(tab=>{const active=tab.dataset.chapter===id;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;document.getElementById(tab.dataset.chapter).hidden=!active;if(active&&focus)tab.focus();});}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>activate(tab.dataset.chapter));tab.addEventListener('keydown',event=>{let n;if(event.key==='ArrowRight')n=(i+1)%tabs.length;if(event.key==='ArrowLeft')n=(i-1+tabs.length)%tabs.length;if(event.key==='Home')n=0;if(event.key==='End')n=tabs.length-1;if(n!==undefined){event.preventDefault();activate(tabs[n].dataset.chapter,true);}});});activate('product-brief');
const image=document.querySelector('#case-screen'),imageButton=document.querySelector('.cs-image-button'),stage=document.querySelector('.cs-screen-stage'),select=document.querySelector('#screen-select'),caption=document.querySelector('#screen-caption'),original=document.querySelector('.cs-original-link');let selected=0;
function showScreen(index){selected=(index+data.screens.length)%data.screens.length;const screen=data.screens[selected];image.src=screen.src;image.alt=screen.alt;image.width=screen.width;image.height=screen.height;imageButton.dataset.lightbox=screen.src;imageButton.dataset.caption=screen.alt;imageButton.dataset.mediaKind=screen.kind;imageButton.setAttribute('aria-label','Enlarge '+screen.label+' screen');stage.dataset.kind=screen.kind;original.href=screen.src;caption.replaceChildren(document.createTextNode(screen.label+' '));const position=document.createElement('span');position.textContent=`${selected+1} / ${data.screens.length}`;caption.append(position);select.value=String(selected);document.querySelector('.cs-screen-scroll').scrollTop=0;}
select?.addEventListener('change',()=>showScreen(Number(select.value)));document.querySelector('[data-screen-prev]')?.addEventListener('click',()=>showScreen(selected-1));document.querySelector('[data-screen-next]')?.addEventListener('click',()=>showScreen(selected+1));
const steps=[...document.querySelectorAll('[data-step]')],stepCopy=document.querySelector('#flow-step-copy');let step=0;
function showStep(index){step=(index+data.flow.length)%data.flow.length;steps.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===step)));stepCopy.querySelector('.cs-step-position').textContent=`STEP ${String(step+1).padStart(2,'0')} / ${data.flow.length}`;stepCopy.querySelector('h4').textContent=data.flow[step][0];stepCopy.querySelector('p').textContent=data.flow[step][1];document.querySelector('[data-next-step]').textContent=step===data.flow.length-1?'Back to first step ↺':'Next step →';}
steps.forEach(button=>button.addEventListener('click',()=>showStep(Number(button.dataset.step))));document.querySelector('[data-next-step]').addEventListener('click',()=>showStep(step+1));
const play=document.querySelector('[data-play-tour]');
const modes=[...document.querySelectorAll('[data-view-mode]')],live=document.querySelector('.cs-live'),stills=document.querySelector('.cs-stills'),tour=document.querySelector('.cs-tour'),video=tour?.querySelector('video');
if(play&&video){play.addEventListener('click',()=>{if(video.paused)video.play().catch(()=>{play.textContent='Play screen tour ▷';});else video.pause();});video.addEventListener('play',()=>{play.textContent='Pause screen tour Ⅱ';});video.addEventListener('pause',()=>{play.textContent='Play screen tour ▷';});video.addEventListener('ended',()=>{play.textContent='Replay screen tour ↺';});}
function chooseMode(mode){modes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.viewMode===mode)));if(live)live.hidden=mode!=='live';if(stills)stills.hidden=mode!=='screens';if(tour)tour.hidden=mode!=='tour';if(mode!=='tour')video?.pause();}
modes.forEach(button=>button.addEventListener('click',()=>chooseMode(button.dataset.viewMode)));
document.querySelectorAll('[data-show-live]').forEach(link=>link.addEventListener('click',()=>chooseMode('live')));
const embedded=live?.querySelector('iframe');
const bitfitFlow=live?.querySelector('[data-bitfit-flow]');
if(embedded&&bitfitFlow){
 let appFlow;
 const syncFlow=()=>{bitfitFlow.value=appFlow.value;};
 function connectFlow(){
  appFlow?.removeEventListener('bitfit:screenchange',syncFlow);
  appFlow=embedded.contentDocument?.getElementById('flow');
  bitfitFlow.disabled=!appFlow;
  if(!appFlow)return;
  bitfitFlow.replaceChildren(...Array.from(appFlow.options,option=>option.cloneNode(true)));
  appFlow.addEventListener('bitfit:screenchange',syncFlow);
  syncFlow();
 }
 embedded.addEventListener('load',connectFlow);
 if(embedded.contentDocument?.readyState==='complete')connectFlow();
 bitfitFlow.addEventListener('change',()=>{
  if(!appFlow)return;
  appFlow.value=bitfitFlow.value;
  appFlow.dispatchEvent(new Event('change'));
 });
}
const experiences=[...document.querySelectorAll('[data-live-experience]')];
if(embedded&&experiences.length){
 const openLink=live.querySelector('[data-live-open]');
 const title=live.querySelector('[data-experience-title]');
 const help=live.querySelector('[data-experience-help]');
 function showExperience(kind,navigate=true){
  const selected=experiences.find(button=>button.dataset.liveExperience===kind);
  if(!selected)return;
  experiences.forEach(button=>button.setAttribute('aria-pressed',String(button===selected)));
  live.dataset.kind=kind==='app'?'phone':'browser';
  embedded.title=kind==='app'?'Kinetiq mobile app prototype':'Kinetiq landing page prototype';
  title.textContent=kind==='app'?'Try a workout.':'Explore the landing page.';
  help.textContent=kind==='app'?'Build a routine, explore the exercises and try a workout flow.':'Explore the product story, features and sample plans, then open the app.';
  openLink.href=selected.dataset.experienceSrc;
  openLink.firstChild.textContent=kind==='app'?'Open full app prototype ':'Open full landing page ';
  if(navigate)embedded.src=selected.dataset.experienceSrc;
 }
 experiences.forEach(button=>button.addEventListener('click',()=>showExperience(button.dataset.liveExperience)));
 embedded.addEventListener('load',()=>{
  try{
   const frame=embedded.contentWindow;
   const sync=()=>showExperience(frame.location.hash.startsWith('#/app')?'app':'landing',false);
   frame.addEventListener('hashchange',sync);sync();
  }catch{}
 });
}
embedded?.addEventListener('load',()=>{try{embedded.contentDocument.addEventListener('click',event=>{const anchor=event.target.closest('a[href]');if(!anchor)return;const dest=new URL(anchor.href,location.href);if(dest.origin===location.origin&&dest.pathname.replace(/\.html$/,'')===location.pathname.replace(/\.html$/,'')){event.preventDefault();chooseMode('screens');}});}catch{}});
function fragment(){if(!location.hash)return;let target;try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)));}catch{return;}const panel=target?.closest('[role=tabpanel]');if(panel)activate(panel.id);}
addEventListener('hashchange',fragment);fragment();
})();
