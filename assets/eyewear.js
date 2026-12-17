const box=document.querySelector('.av-object');
const stage=box.querySelector('.av-stage');
const status=box.querySelector('[role=status]');
const picker=box.querySelector('.av-picker');
const lang=document.documentElement.lang;
const viewers=[stage.querySelector('model-viewer')];
const fail=()=>{status.hidden=false;status.textContent=status.dataset.error};
function home(v){
  const wide=stage.classList.contains('duo')||stage.clientWidth/stage.clientHeight<1.48;
  v.cameraOrbit=wide?'30deg 66deg 103%':'30deg 66deg 82%';
  v.cameraTarget='auto auto auto';
  v.fieldOfView=wide?'31deg':'27deg';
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
try{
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
    v.addEventListener('error',fail);
    v.addEventListener('load',()=>{refresh();home(v)});
  });
  const names=[...models.map(m=>m[lang]),{fr:'Comparer',en:'Compare',ar:'مقارنة'}[lang]];
  names.forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>{
      for(const b of picker.children)b.setAttribute('aria-pressed',String(b===button));
      stage.classList.toggle('duo',i===2);
      viewers.forEach((v,k)=>{
        v.hidden=i!==2&&k!==i;
        if(!v.hidden&&!v.hasAttribute('src'))v.src=models[k].src;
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
      if(v.getAttribute('src')===v.dataset.mini)v.src=v.dataset.full;
    });
    v.src=v.dataset.mini;
  }

}catch{fail()}

