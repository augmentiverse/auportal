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
const unavailable = tr('Use the simulation above. AR needs HTTPS and a compatible browser and device.','Utilisez la simulation ci-dessus. La RA nécessite HTTPS, un navigateur et un appareil compatibles.','استخدم المحاكاة أعلاه. يتطلب الواقع المعزّز HTTPS ومتصفّحاً وجهازاً متوافقين.');
status.textContent = unavailable;
if (navigator.xr && window.isSecureContext) {
  navigator.xr.isSessionSupported('immersive-ar').then(ok=>{
    if(ok){start.disabled=false;status.textContent=tr('Surface detection required.','Détection de surfaces requise.','يلزم دعم اكتشاف الأسطح.')}
  }).catch(()=>{status.textContent=unavailable});
}
start.addEventListener('click',async()=>{
  start.disabled=true;
  let session,source,hit,placed;
  try {
    session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','local']});
    session.addEventListener('end',()=>{
      source?.cancel();
      start.disabled=false;
      status.textContent=tr('Session closed.','Session terminée.','انتهت الجلسة.');
    },{once:true});
    const gl=document.createElement('canvas').getContext('webgl',{alpha:true,xrCompatible:true});
    if(!gl) throw new Error('WebGL');
    await gl.makeXRCompatible();
    const layer=new XRWebGLLayer(session,gl);
    session.updateRenderState({baseLayer:layer});
    const local=await session.requestReferenceSpace('local');
    const viewer=await session.requestReferenceSpace('viewer');
    source=await session.requestHitTestSource({space:viewer});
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
  }catch(e){
    if(session)await session.end().catch(()=>{});
    start.disabled=false;
    status.textContent=tr('AR could not start. Check permissions and hit-test support.','Démarrage impossible. Vérifiez les autorisations et la prise en charge du test d’intersection.','تعذّر التشغيل. تحقّق من الأذونات ودعم اختبار التقاطع.');
  }
});
