const lang = document.documentElement.lang;
const tr = (en,fr,ar) => lang==='fr'?fr:lang==='ar'?ar:en;
const angle = document.querySelector('#slope');
const format = new Intl.NumberFormat(lang,{maximumFractionDigits:2});
function render() {
  const d = 1.5 / Math.tan(angle.valueAsNumber * Math.PI / 180);
  const x = 20 + d * 80 / 1.5;
  document.querySelector('#beam').setAttribute('d','M20 20L'+x+' 100');
  document.querySelector('#spot').setAttribute('cx',x);
  document.querySelector('output').value = angle.value+'° · '+format.format(d)+tr(' m',' m',' م');
}
document.querySelectorAll('.av-lab').forEach(e=>e.hidden=false);
angle.addEventListener('input',render);
render();
const start = document.querySelector('#startXR');
const status = start.nextElementSibling;
const launch=start.textContent;
const retry=document.createElement('button');
retry.textContent=tr('Check again','Vérifier à nouveau','تحقق مجدداً');
const demo=document.createElement('div');
demo.hidden=true;
const surface=document.createElement('canvas');
surface.width=720;surface.height=360;surface.tabIndex=0;
surface.style.cssText='display:block;width:100%;cursor:crosshair;touch-action:none;border-radius:12px';
const instructions=tr('Simulation without camera. Click, tap or use the arrow keys to move the orange point.','Simulation sans caméra. Cliquez, touchez la grille ou utilisez les flèches pour déplacer le point orange.','محاكاة بلا كاميرا. انقر أو المس الشبكة أو استخدم الأسهم لتحريك النقطة البرتقالية.');
surface.setAttribute('aria-label',instructions);
const help=document.createElement('p');help.textContent=instructions;
demo.append(help,surface);status.after(demo,retry);
let x=360,y=220;
function paint(){
 const c=surface.getContext('2d');
 c.fillStyle='#07192c';c.fillRect(0,0,720,360);
 c.strokeStyle='#276084';c.beginPath();
 for(let i=-12;i<=12;i++){c.moveTo(360+i*34,0);c.lineTo(360+i*120,360)}
 for(let i=0;i<=12;i++){const h=360*i/(36-2*i);c.moveTo(0,h);c.lineTo(720,h)}
 c.stroke();c.beginPath();c.arc(x,y,13,0,2*Math.PI);c.fillStyle='#ff8926';c.fill();c.strokeStyle='white';c.stroke();
}
function position(e){
 const r=surface.getBoundingClientRect();
 x=Math.max(13,Math.min(707,(e.clientX-r.left)*720/r.width));
 y=Math.max(13,Math.min(347,(e.clientY-r.top)*360/r.height));paint();
}
surface.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 surface.setPointerCapture(e.pointerId);position(e);
};
surface.onpointermove=e=>{if(e.isPrimary&&surface.hasPointerCapture(e.pointerId))position(e)};
surface.onkeydown=e=>{
 const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
 if(!delta)return;
 e.preventDefault();x=Math.max(13,Math.min(707,x+delta[0]));y=Math.max(13,Math.min(347,y+delta[1]));paint();
};
let supported=false;
function fallback(message){
 supported=false;status.textContent=message;
 start.textContent=tr('Try the simulation','Essayer la simulation','جرّب المحاكاة');
 start.disabled=false;retry.hidden=false;
}
async function check(){
 demo.hidden=true;retry.hidden=true;start.disabled=true;
 start.textContent=tr('Checking…','Vérification…','جارٍ التحقق…');
 status.textContent='';
 if(!window.isSecureContext)return fallback(tr('Open this page over HTTPS to use AR.','Ouvrez cette page en HTTPS pour utiliser la RA.','افتح الصفحة عبر HTTPS لاستخدام الواقع المعزز.'));
 if(!navigator.xr?.isSessionSupported)return fallback(tr('WebXR is unavailable here. Open this page on an AR-compatible phone.','WebXR est indisponible dans ce navigateur. Pour la RA, ouvrez cette page sur un téléphone compatible.','لا يتوفر WebXR هنا. افتح الصفحة على هاتف يدعم الواقع المعزز.'));
 try{
  supported=await Promise.race([navigator.xr.isSessionSupported('immersive-ar'),new Promise((_,reject)=>setTimeout(reject,6000))]);
  if(!supported)return fallback(tr('This browser and device cannot start immersive AR.','La RA immersive est indisponible avec ce navigateur sur cet appareil. Essayez un téléphone compatible WebXR.','الواقع المعزز الغامر غير متاح على هذا الجهاز مع هذا المتصفح.'));
  start.textContent=launch;start.disabled=false;
  status.textContent=tr('Aim at a textured surface.','Visez une surface texturée.','وجّه الجهاز نحو سطح ذي تفاصيل.');
 }catch{fallback(tr('Could not verify AR support.','Impossible de vérifier la compatibilité RA.','تعذر التحقق من دعم الواقع المعزز.'))}
}
retry.onclick=check;
check();
start.addEventListener('click',async()=>{
  if(!supported){
    demo.hidden=!demo.hidden;
    start.textContent=demo.hidden?tr('Try the simulation','Essayer la simulation','جرّب المحاكاة'):tr('Close simulation','Fermer la simulation','أغلق المحاكاة');
    if(!demo.hidden){paint();surface.focus()}
    return;
  }
  status.textContent=tr('Starting AR…','Démarrage de la RA…','جارٍ بدء الواقع المعزز…');
  start.disabled=true;
  let session,source,hit,placed,failed=false,ended=false;
  try {
    session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','local']});
    session.addEventListener('end',()=>{
      ended=true;
      if(failed)return;
      start.disabled=false;
      status.textContent=tr('Session closed.','Session terminée.','انتهت الجلسة.');
    },{once:true});
    const gl=document.createElement('canvas').getContext('webgl',{alpha:true,xrCompatible:true});
    if(!gl) throw new Error('WebGL');
    await gl.makeXRCompatible();
    if(ended)return;
    const layer=new XRWebGLLayer(session,gl);
    session.updateRenderState({baseLayer:layer});
    const local=await session.requestReferenceSpace('local');
    if(ended)return;
    const viewer=await session.requestReferenceSpace('viewer');
    if(ended)return;
    source=await session.requestHitTestSource({space:viewer});
    if(ended)return;
    status.textContent=tr('AR active. Aim at a surface.','RA active. Visez une surface.','الواقع المعزز نشط. وجّه الجهاز نحو سطح.');
    session.addEventListener('select',()=>{if(hit)placed=hit});
    // Project the room-space point into each eye independently.
    function draw(view,point,fixed){
      if(!point)return;
      const camera=DOMPoint.fromPoint(point).matrixTransform(DOMMatrix.fromFloat32Array(view.transform.inverse.matrix));
      const clip=camera.matrixTransform(DOMMatrix.fromFloat32Array(view.projectionMatrix));
      if(clip.w<=0 || Math.max(Math.abs(clip.x),Math.abs(clip.y),Math.abs(clip.z))>clip.w)return;
      const v=layer.getViewport(view);
      const x=Math.round(v.x+(1+clip.x/clip.w)*v.width/2);
      const y=Math.round(v.y+(1+clip.y/clip.w)*v.height/2);
      const radius=Math.max(6,Math.round(v.width/85));
      function box(w,h){
        const left=Math.max(v.x,x-w),bottom=Math.max(v.y,y-h);
        gl.scissor(left,bottom,Math.min(v.x+v.width,x+w)-left,Math.min(v.y+v.height,y+h)-bottom);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      if(fixed){gl.clearColor(1,.48,.05,1);box(radius,radius)}
      else{gl.clearColor(0,1,.84,1);box(radius,2);box(2,radius)}
    }
    function frame(time,f){
      if(ended||failed)return;
      try{renderFrame(f)}catch(error){fail(error)}
    }
    function renderFrame(f){
      session.requestAnimationFrame(frame);
      const pose=f.getViewerPose(local);
      hit=pose?f.getHitTestResults(source)[0]?.getPose(local)?.transform.position:null;
      gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      for(const v of pose?.views||[]){draw(v,placed,true);draw(v,hit,false)}
    }
    session.requestAnimationFrame(frame);
  }catch(e){await fail(e)}
  async function fail(e){
    if(ended||failed)return;
    failed=true;
    if(session)await session.end().catch(()=>{});
    if(e.name==='NotAllowedError'||e.name==='SecurityError'){
      fallback(tr('AR access denied. Allow AR in site settings, then check again.','Accès à la RA refusé. Autorisez la RA dans les paramètres du site, puis cliquez sur « Vérifier à nouveau ».','رُفض إذن الوصول. تحقق من أذونات الموقع وأعد المحاولة.'));
      return;
    }
    fallback(tr('AR could not start. Check permissions and hit-test support.','Démarrage impossible. Vérifiez les autorisations et la prise en charge du test d’intersection.','تعذّر التشغيل. تحقّق من الأذونات ودعم اختبار التقاطع.'));
  }
});
