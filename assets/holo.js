function measure(face, aspect) {
  if (!face || face.length<264) return null;
  const a=face[33], b=face[263], nose=face[1];
  const size=aspect*Math.hypot(a.x-b.x,(a.y-b.y)/aspect,a.z-b.z);
  if (!(size>.05)) return null;
  return {
    x:aspect*(1-(a.x+b.x)/2), y:(a.y+b.y)/2, size,
    yaw:aspect*((a.x+b.x)/2-nose.x)/size,
    pitch:(nose.y-(a.y+b.y)/2)/size
  };
}

const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value));
function dead(value,threshold) {
  return Math.sign(value)*Math.max(0,Math.abs(value)-threshold);
}

function tracker(atlas=false) {
  let anchor, orbit, average, since, last;
  return (sample,now,getOrbit,direction=1)=>{
    if (!sample) {
      if (!anchor || now-last>600) anchor=average=null;
      return null;
    }
    if (now-last>600) anchor=average=null;
    if (!average) {
      average={...sample};
      since=now;
    }
    const weight=1-Math.exp(-(now-(last??now))/66);
    last=now;
    for (const key in average) average[key]+=weight*(sample[key]-average[key]);
    if (!anchor) {
      if (now-since<480) return null;
      orbit=getOrbit();
      if (!atlas && !(orbit?.radius>0)) return null;
      anchor={...average};
    }
    const dx=(average.x-anchor.x)/anchor.size;
    const dy=(average.y-anchor.y)/anchor.size;
    const horizontal=dead(dx,.035)*.86+dead(average.yaw-anchor.yaw,.03)*1.8;
    const vertical=dead(dy,.035)*.65+dead(average.pitch-anchor.pitch,.03)*1.4;
    const zoom=dead(Math.log(average.size/anchor.size),.035);
    if(atlas)return {origin:orbit,dx:clamp(horizontal,1.25),dy:clamp(vertical,.85),factor:Math.exp(clamp(zoom*1.8,.95))};
    return {
      theta:orbit.theta+direction*clamp(horizontal,1.25),
      phi:Math.max(.08,Math.min(Math.PI-.08,orbit.phi+direction*clamp(vertical,.85))),
      radius:orbit.radius,
      fov:Math.max(9,Math.min(55,orbit.fov*Math.exp(-clamp(zoom*1.55,.85))))
    };
  };
}

const labels={
  fr:["Holo · Suivi de la tête","Arrêter Holo","Regardez devant vous…","Visage hors champ","Holo actif","Recentrer","Guide Holo",
      "Déplacez ou tournez la tête à gauche, à droite, vers le haut ou le bas pour changer de point de vue.",
      "Approchez-vous pour agrandir le modèle. Reculez pour le réduire.",
      "Recentrer définit votre position actuelle comme référence. Les images sont traitées sur cet appareil."],
  en:["Holo · Head tracking","Stop Holo","Look straight ahead…","Face out of view","Holo active","Recenter","Holo guide",
      "Move or turn your head left, right, up or down to change perspective.",
      "Move closer to zoom in or back to zoom out.",
      "Recenter uses your current position as the reference. Camera images are processed on this device."],
  ar:["Holo · تتبّع الرأس","إيقاف Holo","انظر أمامك…","الوجه خارج الإطار","Holo نشط","إعادة التوسيط","دليل Holo",
      "حرّك رأسك أو أدره يمينًا أو يسارًا أو لأعلى أو لأسفل لتغيير زاوية الرؤية.",
      "اقترب للتكبير وابتعد للتصغير.",
      "إعادة التوسيط تعتمد وضعك الحالي مرجعًا. تُعالج الصور على جهازك."]
};


const options={
 baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'},
 runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.6,minTrackingConfidence:.6
};
export function installHolo({atlasHolo,satellites,openDevice,studio,tools,stopInputs,syncDevices}){
 const lang=document.documentElement.lang;
 const [title,stop,center,lost,live,reset,,...tips]=labels[lang]||labels.en;
 const tr=(en,fr,ar)=>lang==='fr'?fr:lang==='ar'?ar:en;
 const wait=tr('Loading Holo…','Chargement de Holo…','جارٍ تحميل Holo…');
 const error=tr('Holo unavailable. Check the camera and connection.','Holo indisponible. Vérifiez la caméra et la connexion.','تعذّر تشغيل Holo. تحقّق من الكاميرا والاتصال.');
 const denied=tr('Camera permission required.','Autorisez la caméra pour utiliser Holo.','اسمح باستخدام الكاميرا لتشغيل Holo.');
 const page=document.querySelector('.av-object'),stage=page.querySelector('.av-stage');
 let current,mirror=false;
 const add=(tag,name,text='')=>{
  const el=document.createElement(tag);el.className=name;el.textContent=text;
  if(tag==='button')el.type='button';
  return el;
 };
 const style=add('style','',`
 .av-object .holo-bar{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;padding:6px 10px}
 .av-object .holo-bar button,.cosmos .holo-button{border:1px solid #5edacd99;background:#0b3445;color:#b1fff1;border-radius:18px;font:500 13px system-ui;padding:7px 12px;min-height:34px;cursor:pointer}
 .cosmos .sat .holo-button{position:absolute;top:36px;left:0;z-index:2;font-size:11px;min-height:27px;padding:3px 7px}
 .cosmos .sat1 .holo-button{left:auto;right:0}
 .cosmos .device-studio .sat .holo-button{top:62px;left:10px;right:auto;min-height:36px;font-size:13px;padding:7px 12px}
 .cosmos .holo-button[aria-pressed=true],.av-object .holo-button[aria-pressed=true]{background:#632d39;border-color:#ff948c;color:#fff}
 .holo-button:focus-visible{outline:2px solid #ffa54d;outline-offset:2px}
 .holo-info{font:13px/1.45 system-ui;text-align:center;padding:0 12px 8px}
 .holo-info:empty{display:none}
 .cosmos .device-studio .holo-info{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);width:min(94%,620px);border-radius:14px;background:#041226e8;color:white;padding:10px;pointer-events:none}
 .holo-info strong{color:inherit;display:block}
 .atlas-view .scope .holo-button{width:auto;min-width:64px;padding-inline:12px;color:#c4fff9;border-color:#5edacd99;background:#0b3445;white-space:nowrap}
 .atlas-view .scope .holo-button[aria-pressed=true]{color:#ffe1de;background:#632d39;border-color:#ff948c}
 .atlas-view .atlas-holo-status:not(:empty){text-align:center;color:#b1fff1;padding:6px;font-size:13px;line-height:1.55}
 @media(max-width:630px){.atlas-view .scope .holo-button{order:2;min-width:54px;padding-inline:8px}}
 .holo-bar [hidden]{display:none!important}
 .device-studio>.holo-mode{position:absolute;top:106px;left:10px;z-index:3;font:500 13px system-ui;background:#0b3445}
 .holo-mode[hidden]{display:none!important}
 .holo-mode span{color:#c2d7df}
 .holo-mode span.active{color:#78f9e2;font-weight:700;text-decoration:underline;text-underline-offset:3px}
 .holo-mode:focus-visible{outline:2px solid #ffa54d;outline-offset:2px}
 `);
 document.head.append(style);
 const atlasButton=add('button','holo-button','Holo');
 const atlasInfo=add('div','atlas-holo-status');
 atlasInfo.setAttribute('role','status');
 atlasHolo.controls.insertBefore(atlasButton,atlasHolo.gesture);
 atlasHolo.handStatus.after(atlasInfo);
 const atlasTips=tr('Turn or tilt your head to rotate · Lean in or back to zoom · ↺ Recenter',
 'Tournez ou inclinez la tête pour orienter la galaxie · Avancez ou reculez pour zoomer · ↺ Recentrer',
 'حرّك رأسك لتدوير المجرّة · اقترب أو ابتعد للتكبير والتصغير · ↺ إعادة التوسيط');
 const bar=page.querySelector('.equipment-modes'),main=add('button','holo-button',title),recenter=add('button','',reset);
 recenter.hidden=true;bar.prepend(main);bar.append(recenter);
 const parallax=tr('Parallax','Parallaxe','اختلاف المنظر'),reflection=tr('Mirror','Miroir','مرآة');
 const modeHelp=tr('Mirror follows your head. Parallax changes your viewpoint.',
  'Miroir suit votre tête. Parallaxe change votre point de vue.',
  'في وضع المرآة يتبع النموذج حركة رأسك. في وضع اختلاف المنظر تتغيّر زاوية الرؤية.');
 function makeMode(){
  const b=add('button','holo-mode');
  b.hidden=true;b.title=modeHelp;
  b.setAttribute('aria-label',tr('Mirror mode','Mode miroir','وضع المرآة'));
  b.setAttribute('aria-description',modeHelp);
  b.onclick=()=>{
   if(!current||current.atlas)return;
   mirror=!mirror;
   updateModes();
  };
  return b;
 }
 const mode=makeMode(),studioMode=makeMode();
 bar.append(mode);tools.before(studioMode);
 function updateModes(){
  for(const b of [mode,studioMode]){
   b.setAttribute('aria-pressed',String(mirror));
   b.replaceChildren(add('span',mirror?'':'active',parallax),' ⇄ ',add('span',mirror?'active':'',reflection));
  }
 }
 updateModes();
 const info=add('div','holo-info'),overlay=add('aside','holo-info');
 for(const el of [info,overlay])el.setAttribute('role','status');
 stage.before(info);
 tools.before(overlay);
 function say(s,message,help=false){
  if(s.message===message)return;
  s.message=message;
  s.info.replaceChildren(add('strong','',message));
  if(help&&s.atlas){s.info.append(atlasTips);return}
  if(help)s.info.append(tips[0]+' '+tips[1]+' '+tips[2]);
 }
 function state(button,on){
  button.setAttribute('aria-pressed',String(on));
  button.textContent=on?stop:button===main?title:'Holo';
  button.title=on?stop:title;
  const device = button===main || button===atlasButton ? null : button.parentElement.querySelector('model-viewer')?.getAttribute?.('alt');
  button.setAttribute('aria-label', device ? button.title+' · '+device : button.title);
 }
 function finish(message=''){
  const s=current;if(!s)return;
  current=null;
  if(s.atlas)atlasHolo.setTracking(null);
  cancelAnimationFrame(s.raf);clearTimeout(s.timeout);
  s.worker?.terminate();s.detector?.close();
  s.stream?.getTracks().forEach(t=>t.stop());s.video.srcObject=null;
  state(s.button,false);recenter.hidden=true;
  mode.hidden=studioMode.hidden=true;
  s.info.textContent=message;
  if(s.viewer){delete s.viewer.dataset.holo;syncDevices()}
 }
 function calibrate(){
  if(!current)return;
  current.trackers.clear();
  if(current.atlas)current.follow=tracker(true);
  if(current.ready)say(current,center,true);
 }
 function apply(s,face,time){
  if(s!==current)return;
  const sample=measure(face,s.video.videoWidth/s.video.videoHeight);
  if(s.atlas){
   const pose=s.follow(sample,time,atlasHolo.capture);
   if(pose)atlasHolo.update(pose);
   say(s,!sample?lost:pose?live:center,true);
   return;
  }
  const list=s.viewer?[s.viewer]:[...stage.querySelectorAll('model-viewer')].filter(v=>!v.hidden);
  // Blend only rotation, preserving the calibrated pose and zoom on both models.
  const target=mirror?-1:1;
  const dt=Math.max(0,time-(s.lastPoseTime??time));
  s.lastPoseTime=time;
  s.direction=target+(s.direction-target)*Math.exp(-dt/75);
  let moving=false;
  for(const v of list){
   if(!v.loaded)continue;
   if(!s.trackers.has(v))s.trackers.set(v,tracker());
   const o=s.trackers.get(v)(sample,time,()=>{const {theta,phi,radius}=v.getCameraOrbit();return {theta,phi,radius,fov:v.getFieldOfView()}},s.direction);
   if(!o)continue;
   moving=true;
   v.cameraOrbit=o.theta+'rad '+o.phi+'rad '+o.radius+'m';
   v.fieldOfView=o.fov+'deg';
   v.jumpCameraToGoal();
  }
  say(s,!sample?lost:moving?live:center,true);
 }
 async function fallback(s){
  if(s!==current||s.fallback)return;
  clearTimeout(s.timeout);s.timeout=setTimeout(()=>{if(current===s)finish(error)},45000);
  s.fallback=true;s.worker?.terminate();s.worker=null;s.ready=false;s.busy=false;
  try{
   const {FaceLandmarker,FilesetResolver}=await import('/assets/hands/vision_bundle.mjs');
   const files=await FilesetResolver.forVisionTasks('/assets/hands/wasm');
   if(current!==s)return;
   const detector=await FaceLandmarker.createFromOptions(files,options);
   if(current!==s){detector.close();return}
   s.detector=detector;ready(s);
  }catch{if(current===s)finish(error)}
 }
 function ready(s){
  clearTimeout(s.timeout);s.ready=true;calibrate();
  if(s.started)return;
  s.started=true;
  const video=s.video;
  function tick(time){
   if(current!==s)return;
   s.raf=requestAnimationFrame(tick);
   if(!s.ready||s.busy||video.readyState<2||video.currentTime===s.lastFrame||time-s.time<(s.worker?32:55))return;
   s.time=time;s.lastFrame=video.currentTime;
   if(s.worker){
    s.busy=true;
    createImageBitmap(video).then(frame=>{
     if(current!==s||!s.worker){frame.close();return}
     s.worker.postMessage({frame,time},[frame]);
    }).catch(()=>fallback(s));
   }else{
    try{apply(s,s.detector.detectForVideo(video,time).faceLandmarks[0],time)}
    catch{finish(error)}
   }
  }
  s.raf=requestAnimationFrame(tick);
 }
 async function start(button,viewer){
  const same=current?.button===button;finish();if(same)return;
  stopInputs();document.querySelector('#equipment-status').textContent='';atlasInfo.textContent=info.textContent=overlay.textContent='';
  const atlas=button===atlasButton;
  if(atlas)atlasHolo.setTracking(calibrate);
  if(viewer)openDevice(viewer);
  const video=document.createElement('video');video.muted=true;video.playsInline=true;
  const s=current={button,viewer,atlas,info:atlas?atlasInfo:viewer?overlay:info,video,trackers:new Map(),time:0};
  state(button,true);recenter.hidden=button!==main;
  s.direction=mirror?-1:1;
  mode.hidden=button!==main;studioMode.hidden=!viewer;
  if(viewer){viewer.dataset.holo='on';syncDevices()}
  say(s,wait);
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:30}}});
   if(current!==s){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream;stream.getVideoTracks()[0].onended=()=>{if(current===s)finish(error)};
   video.srcObject=stream;await video.play();
   if(current!==s)return;
   s.timeout=setTimeout(()=>{if(current===s)finish(error)},45000);
   if(!window.Worker||!window.createImageBitmap||!window.OffscreenCanvas)return fallback(s);
   try{
    const worker=s.worker=new Worker(new URL('./holo-worker.js',import.meta.url));
    worker.onerror=()=>fallback(s);
    worker.onmessage=({data})=>{
     if(current!==s||worker!==s.worker)return;
     if(data.error)return fallback(s);
     if(data.ready)return ready(s);
     s.busy=false;
     const face=data.points?[]:null;
     if(face)[face[1],face[33],face[263]]=data.points;
     apply(s,face,data.time);
    };
    worker.postMessage({options});
   }catch{fallback(s)}
  }catch(e){if(current===s)finish(e.name==='NotAllowedError'?denied:error)}
 }
 state(atlasButton,false);atlasButton.onclick=()=>start(atlasButton);
 state(main,false);main.onclick=()=>start(main);
 recenter.onclick=()=>{page.querySelector('[data-action="2"]').click();calibrate()};
 page.addEventListener('click',e=>{if(e.target.closest('.av-picker button,[data-action="2"]'))calibrate()});
 tools.children[2].addEventListener('click',calibrate);
 for(const v of satellites){
  const button=add('button','holo-button');
  v.parentElement.append(button);state(button,false);
  button.onclick=()=>start(button,v);
  v.addEventListener('load',()=>{if(current?.viewer===v)calibrate()});
 }
 const stopHolo=()=>{finish();overlay.textContent=''};
 document.addEventListener('click',e=>{
  if(e.target.closest('#gesture,#equipment-gesture,.hand-control,.device-expand,#speech')){stopHolo();atlasInfo.textContent=''}
 },true);
 studio.addEventListener('close',stopHolo);
 window.addEventListener('pagehide',stopHolo);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHolo()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')stopHolo()});
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&current?.atlas)finish()}).observe(atlasHolo.stage);
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&current?.button===main)finish()}).observe(page);
}

