const box=document.querySelector('.av-compare');
const devices=[...document.querySelectorAll('section[data-use]')];
const [task,left,right]=box.querySelectorAll('select');
const labels=({
  en:['Display','Key feature','Test','Read profile'],
  fr:['Affichage','Caractéristique','Essai','Voir la fiche'],
  ar:['العرض','الخاصية','التجربة','عرض التفاصيل']
})[document.documentElement.lang];
function draw(changed){
  if(left.value===right.value){
    const other=changed===left?right:left;
    other.value=[...other.options].find(o=>o.value!==changed.value).value;
  }
  const results=box.lastElementChild;
  results.replaceChildren();
  for(const select of [left,right]){
    const profile=document.getElementById(select.value);
    const card=document.createElement('div');
    const spec=profile.dataset.spec.split(';');
    spec.forEach((value,i)=>{
      const name=document.createElement('small');
      name.textContent=labels[i];
      const text=document.createElement('strong');
      text.textContent=value;
      card.append(name,text);
    });
    const link=document.createElement('a');
    link.href='#'+profile.id;
    link.textContent=labels[3]+' ↗';
    link.setAttribute('aria-label',labels[3]+' '+select.selectedOptions[0].text);
    card.append(link);
    results.append(card);
  }
}
function filter(){
  const matches=devices.filter(d=>task.value==='0'||d.dataset.use.includes(task.value));
  for(const d of devices)d.hidden=!matches.includes(d);
  box.querySelector('output').textContent=matches.length+' / '+devices.length;
  for(const select of [left,right]){
    select.replaceChildren(...matches.map(d=>new Option(d.querySelector('h2').textContent,d.id)));
  }
  right.selectedIndex=1;
  draw();
}
task.addEventListener('change',filter);
for(const select of [left,right])select.addEventListener('change',()=>draw(select));
window.addEventListener('hashchange',()=>{
  const target=devices.find(d=>'#'+d.id===location.hash);
  if(target?.hidden){task.value='0';filter();target.scrollIntoView()}
});
filter();
box.hidden=false;

const sheet = document.querySelector('.wear-grid');
const fields = [...sheet.querySelectorAll('fieldset')];
const [first, second] = fields[0].querySelectorAll('select');
const exportButton = sheet.querySelector('button');
const progress = sheet.querySelector('[role=status]');
const text = (en,fr,ar) => ({en,fr,ar})[document.documentElement.lang];
const rows = () => fields.map(field => [
  field.querySelector('legend').textContent,
  ...[...field.querySelectorAll('select')].map(s=>s.selectedOptions[0].text)
]);
function refresh(){
  const observations = sheet.querySelectorAll('fieldset:not(:first-child) select');
  const filled = [...observations].filter(s=>s.value!=='0').length;
  const valid = first.value && second.value && first.value!==second.value;
  progress.textContent = valid
    ? text('Observations','Observations','الملاحظات')+' · '+filled+' / '+observations.length
    : text('Choose two different devices.','Choisissez deux appareils différents.','اختر جهازين مختلفين.');
  for(const s of observations)s.disabled=!valid;
  for(const s of [first,second])s.disabled=filled>0;
  exportButton.disabled=!valid||!filled;
}
sheet.addEventListener('change',refresh);
exportButton.hidden=false;
exportButton.addEventListener('click',()=>{
  const csv = rows().map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='Augmentiverse-AB.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
});
const reset=document.createElement('button');
reset.type='button';
reset.textContent=text('New test','Nouvel essai','تجربة جديدة');
reset.addEventListener('click',()=>{
  if(!exportButton.disabled&&!confirm(text('Clear observations?','Effacer les observations ?','مسح الملاحظات؟')))return;
  sheet.reset();
  refresh();
  first.focus();
});
exportButton.after(reset);
refresh();
