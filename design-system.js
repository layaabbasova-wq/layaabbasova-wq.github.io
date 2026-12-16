(() => {
'use strict';
const root=document.querySelector('.system-explorer'),data=document.querySelector('#design-system-data');
if(!root||!data)return;
const {config:c,tokens}=JSON.parse(data.textContent);
const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
function resolve(path,seen=new Set()){
 if(seen.has(path))throw new Error('Cyclic token '+path);
 const token=path.split('.').reduce((v,k)=>v?.[k],tokens);if(!token)throw new Error('Missing token '+path);
 const value=token.$value;
 if(typeof value==='string'&&value.startsWith('{')){seen.add(path);return resolve(value.slice(1,-1),seen);}
 return value;
}
function css(path){const v=resolve(path);if(v&&typeof v==='object')return v.hex||`${v.value}${v.unit}`;return String(v);}
const sample=q('[data-ds-sample]');
const base={'canvas':'semantic.background','surface':'semantic.surface','ink':'semantic.text','muted':'semantic.muted','border':'semantic.border','action':'component.button.background','on-action':'component.button.label','error':'semantic.error','success':'semantic.success','body':'type.body','display':'type.display','label-size':'type.label','heading-size':'type.heading'};
Object.entries(base).forEach(([key,path])=>sample.style.setProperty('--ds-'+key,css(path)));
let component='action',variant='primary',state='default',choice=0,timer;
function variables(){
 const radius=css('radius.'+q('[data-ds-radius]').value),compact=q('[data-ds-density]').value==='compact';
 const values={'radius':radius,'control-height':css(compact?'size.compactControl':'component.button.height'),'gap':css(compact?'space.8':'semantic.controlGap'),'card-padding':css(compact?'space.16':'space.24')};
 Object.entries(values).forEach(([k,v])=>sample.style.setProperty('--ds-'+k,v));
 q('[data-ds-resolved]').replaceChildren(...Object.entries({...values,'action':css('component.button.background'),'on-action':css('component.button.label')}).map(([k,v])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent='--ds-'+k;dd.textContent=v;row.append(dt,dd);return row;}));
}
qa('[data-ds-radius],[data-ds-density]').forEach(el=>el.addEventListener('change',variables));
q('[data-ds-reset]').addEventListener('click',()=>{q('[data-ds-radius]').value='base';q('[data-ds-density]').value='comfortable';variables();feedback('Base variables restored.');});
const tabs=qa('.ds-tabs [role=tab]');
function activateTab(tab){tabs.forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!active;});}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>activateTab(tab));tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();activateTab(tabs[n]);tabs[n].focus();});});
function feedback(text){q('[data-ds-feedback]').textContent=text;}
function button(text,handler,secondary=false){const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.variant=secondary?'secondary':variant;b.addEventListener('click',handler);return b;}
function setState(value){state=value;q('[data-ds-state]').value=value;render();}
function render(){
 const active=document.activeElement,restore=active?.closest('[data-ds-demo]')?.querySelectorAll('button'),focusIndex=restore?[...restore].indexOf(active):-1;
 clearTimeout(timer);const demo=q('[data-ds-demo]');demo.replaceChildren();feedback('');
 q('[data-ds-variant-wrap]').hidden=component!=='action';
 const title=q('[data-ds-preview-title]'),help=q('[data-ds-preview-help]'),rule=q('[data-ds-rule]');
 if(component==='action'){
  title.textContent='One action. Clear feedback.';help.textContent='Try the button, then change its variant or state.';rule.textContent='Primary actions use the action role; feedback keeps the same control footprint.';
  const action=button(state==='loading'?'Saving…':state==='success'?'✓ '+c.done:c.action,()=>{setState('loading');timer=setTimeout(()=>setState('success'),900);});
  action.disabled=state==='loading'||state==='disabled';action.setAttribute('aria-busy',String(state==='loading'));
  const actions=document.createElement('div');actions.className='ds-demo-actions';actions.append(action,button('Reset',()=>setState('default'),true));demo.append(actions);
  feedback(state==='loading'?'Saving in this preview…':state==='success'?c.done+' in this preview.':state==='disabled'?'Action unavailable in this state. Choose Default to enable it.':'Local demo — try '+c.action.toLowerCase()+'.');
 }else if(component==='input'){
  title.textContent='The field keeps its context.';help.textContent='Clear the value to test an error. Enter 3 or more characters to validate.';rule.textContent='The label, help and error share a field contract. Feedback explains what to change.';
  const label=document.createElement('label');label.htmlFor='ds-demo-input';label.textContent=c.field;
  const input=document.createElement('input');input.id='ds-demo-input';input.type='text';input.value=state==='error'?'':c.example;input.disabled=state==='disabled';input.setAttribute('aria-describedby','ds-field-hint');input.setAttribute('aria-invalid',String(state==='error'));label.append(input);
  const hint=document.createElement('p');hint.id='ds-field-hint';hint.className='ds-field-help';hint.dataset.error=String(state==='error');hint.textContent=state==='error'?'Use at least 3 characters.':state==='success'?'✓ Ready to use.':'Use at least 3 characters.';
  function validate(){const valid=input.value.trim().length>=3;input.setAttribute('aria-invalid',String(!valid));hint.dataset.error=String(!valid);hint.textContent=valid?'✓ Ready to use.':'Enter at least 3 characters, then try again.';feedback(valid?'Valid '+c.field.toLowerCase()+'.':'Check '+c.field.toLowerCase()+': at least 3 characters are needed.');q('[data-ds-state]').value=valid?'success':'error';state=valid?'success':'error';if(!valid)input.focus();}
  const validateButton=button('Validate',validate),clear=button('Clear',()=>{input.value='';input.setAttribute('aria-invalid','false');hint.dataset.error='false';hint.textContent='Use at least 3 characters.';state='default';q('[data-ds-state]').value='default';feedback('Field cleared.');input.focus();},true);validateButton.disabled=clear.disabled=input.disabled;demo.append(label,hint,validateButton,clear);
  if(state==='error')feedback('An error state with a recovery instruction.');if(state==='success')feedback('Validation complete in this preview.');
 }else{
  title.textContent='Selection is a shared rule.';help.textContent='Choose an option. Its label and selected state update together.';rule.textContent='Choices reuse the action and on-action roles. Selection has a programmatic pressed state.';
  const group=document.createElement('div');group.className='ds-choice-group';group.setAttribute('role','group');group.setAttribute('aria-label',c.pattern+' options');
  c.choices.forEach((text,i)=>{const b=button(text,()=>{choice=i;render();});b.setAttribute('aria-pressed',String(i===choice));b.disabled=state==='disabled';group.append(b);});demo.append(group);feedback(c.choices[choice]+' selected.'+(state==='disabled'?' Choices are disabled.':''));
 }
 if(focusIndex>=0){const buttons=[...demo.querySelectorAll('button')];(buttons[focusIndex]?.disabled?buttons.find(b=>!b.disabled):buttons[focusIndex])?.focus({preventScroll:true});}
}
function stateOptions(){const values=component==='action'?['default','loading','disabled','success']:component==='input'?['default','error','disabled','success']:['default','disabled'];q('[data-ds-state]').replaceChildren(...values.map(v=>{const option=document.createElement('option');option.value=v;option.textContent=v[0].toUpperCase()+v.slice(1);return option;}));state='default';}
q('[data-ds-component]').addEventListener('change',e=>{component=e.target.value;stateOptions();render();});
q('[data-ds-variant]').addEventListener('change',e=>{variant=e.target.value;render();});
q('[data-ds-state]').addEventListener('change',e=>setState(e.target.value));
variables();render();
})();
