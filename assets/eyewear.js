const box=document.querySelector('.av-object');
const stage=box.querySelector('.av-stage');
const status=stage.querySelector('[role=status]');
const picker=box.querySelector('.av-picker');
const lang=document.documentElement.lang;
const observation=box.closest('#devices').querySelector('.equipment-note');
const prompts={
 fr:[
  'Faites pivoter les lunettes de profil. Observez les branches et le pont nasal, les points d’appui qui répartissent le poids sur le visage.',
  'Tournez le casque pour examiner la visière et le système de maintien. Quelles parties du visage restent dégagées ?',
  'Placez les deux modèles de profil. Comparez leur encombrement et leurs points d’appui. Lequel choisiriez-vous pour une visite de musée, et pourquoi ?'
 ],
 en:[
  'Turn the glasses sideways. Look at the temples and nose bridge to see where the frame rests on the face.',
  'Rotate the headset to inspect the visor and head support. Which parts of the face remain uncovered?',
  'View both models from the side. Compare their bulk and support points. Which would you choose for a museum visit, and why?'
 ],
 ar:[
  'أدر النظارات لترى جانبها. لاحظ الذراعين وجسر الأنف وكيف يتوزع وزن الإطار على الوجه.',
  'أدر الخوذة لتفحّص الواجهة ونظام التثبيت. ما الأجزاء التي تبقى مكشوفة من الوجه؟',
  'انظر إلى النموذجين من الجانب وقارن حجمهما ونقاط ارتكازهما. أيهما تختار لزيارة متحف؟ ولماذا؟'
 ]
};
const viewers=[stage.querySelector('model-viewer')];
const fail=()=>{status.hidden=false;status.textContent=status.dataset.error};
function home(v){
  const wide=stage.classList.contains('duo')||stage.clientWidth/stage.clientHeight<1.48;
  v.cameraOrbit=wide?'30deg 66deg 97%':'30deg 66deg 76%';
  v.cameraTarget='auto auto auto';
  v.fieldOfView=wide?'29deg':'25deg';
  v.jumpCameraToGoal();
}
function zoom(v,factor){
  v.fieldOfView=Math.min(55,Math.max(9,v.getFieldOfView()*factor))+'deg';
}
function keyboard(e,v){
  if(e.altKey||e.ctrlKey||e.metaKey||!v.loaded)return;
  if(e.key==='Home')home(v);
  else if(['+','=','-'].includes(e.key))zoom(v,e.key==='-'?1.25:0.8);
  else if(e.shiftKey&&e.key.startsWith('Arrow')){
    const {x,y,z}=v.getCameraTarget(),{theta,radius}=v.getCameraOrbit();
    const step=radius*.025;
    const side=(Number(e.key==='ArrowLeft')-Number(e.key==='ArrowRight'))*step;
    const height=(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*step;
    v.cameraTarget=(x+side*Math.cos(theta))+'m '+(y+height)+'m '+(z-side*Math.sin(theta))+'m';
  }else return;
  e.stopPropagation();e.preventDefault();
}
box.querySelectorAll('[data-action]').forEach((b,i)=>b.onclick=()=>{
  for(const v of viewers)if(!v.hidden&&v.loaded)i===2?home(v):zoom(v,i?0.8:1.25);
});
function has3D(){
  try{
    const gl=document.createElement('canvas').getContext('webgl2');
    if(!gl)return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  }catch{return false}
}
function showPreviews(){
  const mini=[...document.querySelectorAll('.sat model-viewer')];
  const names={fr:['Lunettes','Casque','Comparer'],en:['Glasses','Headset','Compare'],ar:['نظارات','خوذة','مقارنة']}[lang];
  const message={fr:'Aperçu fixe. Activez WebGL 2 pour manipuler les modèles en 3D.',en:'Still preview. Enable WebGL 2 to interact with the 3D models.',ar:'معاينة ثابتة. فعّل WebGL 2 للتحكم في النموذجين ثلاثيي الأبعاد.'}[lang];
  const style=document.createElement('style');
  style.textContent='.equipment-modes,.av-object figcaption,.sat button,.av-stage>model-viewer,.sat>model-viewer{display:none!important}.sat img{width:100%;height:clamp(76px,8.6vw,146px);object-fit:contain}.av-stage img{height:100%;width:100%;min-width:0;object-fit:contain}.av-stage.duo img{width:50%}@media(max-width:600px){.av-stage.duo img{width:100%;height:50%}}';
  document.head.append(style);
  const images=['glasses','headset'].map((name,i)=>{
    const img=new Image();
    img.alt=names[i];img.src='/assets/'+name+'-preview.webp';
    stage.append(img);
    mini[i]?.before(img.cloneNode());
    return img;
  });
  picker.replaceChildren();
  names.forEach((name,i)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=name;
    button.onclick=()=>{
      for(const b of picker.children)b.setAttribute('aria-pressed',String(b===button));
      stage.classList.toggle('duo',i===2);
      images.forEach((img,k)=>img.hidden=i!==2&&k!==i);
      observation.textContent=message;
    };
    picker.append(button);
  });
  status.hidden=true;picker.hidden=false;picker.lastElementChild.click();
}
if(!has3D())showPreviews();
else try{
  const models=await (await fetch('/assets/eyewear.json')).json();
  const other=viewers[0].cloneNode(false);
  stage.insertBefore(other,status);
  viewers.push(other);
  await import('./model-viewer.min.js');
  const loading=status.textContent;
  function refresh(){
    status.textContent=loading;
    status.hidden=viewers.every(v=>v.hidden||v.loaded);
  }
  viewers.forEach((v,i)=>{
    v.alt=models[i][lang];
    v.addEventListener('keydown',e=>keyboard(e,v),true);
    v.addEventListener('error',()=>{
      if(v.src===models[i].src)v.src=models[i].src.replace('.glb','_mini.glb');
      else fail();
    });
    v.addEventListener('load',()=>{refresh();home(v)});
  });
  const names=[...models.map(m=>m[lang]),{fr:'Comparer',en:'Compare',ar:'مقارنة'}[lang]];
  names.forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>{
      for(const b of picker.children)b.setAttribute('aria-pressed',String(b===button));
      observation.textContent=prompts[lang][i];
      stage.classList.toggle('duo',i===2);
      viewers.forEach((v,k)=>{
        v.hidden=i!==2&&k!==i;
        if(!v.hidden&&!v.src)v.src=models[k].src;
      });
      requestAnimationFrame(()=>viewers.forEach(v=>{if(v.loaded&&!v.hidden)home(v)}));
      refresh();
    };
    picker.append(button);
  });
  picker.hidden=false;
  picker.firstChild.click();
  const mini=[...document.querySelectorAll('.sat model-viewer')];
  for(const [i,v] of mini.entries()){
    v.addEventListener('keydown',e=>keyboard(e,v),true);
    v.addEventListener('load',()=>{if(!v.closest('dialog')){v.cameraOrbit='28deg 67deg 86%';v.fieldOfView='28deg'}});
    v.dataset.full=models[i].src;
    v.dataset.mini=models[i].src.replace('.glb','_mini.glb');
    v.addEventListener('error',()=>{
      if(v.src===v.dataset.mini)v.src=v.dataset.full;
    });
    v.src=v.dataset.mini;
  }

}catch(error){console.error("3D viewer initialization failed",error);showPreviews()}


