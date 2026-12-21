const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const lang=document.documentElement.lang,fr=lang==='fr',ar=lang==='ar';
const tr=(en,f,a)=>fr?f:ar?a:en,root=lang==='en'?'/':'/'+lang+'/';
const stage=$('.orbit'),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
const stars=all('[data-star]'),sun=$('#sun'),bar=all('.scope button'),readout=$('#readout');
const hues=['#59efe1','#83bdff','#d2a0ff','#ffbd75','#76e9ff','#f599ba','#9eb1ff'];
const families=stars.map(s=>s.textContent);
const index=fr?1:ar?2:0;
const atlas=JSON.parse($('#concept-data').textContent);
const words=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[أإآ]/g,'ا').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const lookup=$('#cosmic-query'),matches=$('#cosmic-results');
// Two editorial cross-references per theme, indexed in the multilingual catalogue.
const bridges=[
 [7,48],[36,9],[35,40],[10,19],[44,38],[40,13],[46,45],
 [16,9],[28,32],[35,1],[17,32],[42,12],[33,21],[5,16],
 [20,18],[10,36],[7,13],[38,39],[45,39],[30,26],[23,24],
 [44,23],[12,24],[20,26],[5,26],[46,21],[32,45],[42,46],
 [41,7],[36,10],[45,19],[44,45],[37,26],[12,44],[43,27],
 [2,40],[15,41],[3,32],[4,39],[17,47],[5,35],[18,28],
 [11,27],[34,47],[21,33],[19,30],[27,6],[39,43],[0,12]
];
const homeName=sun.textContent;
const header=$('.sky-title');

const catalog=atlas.flatMap(([url,names,terms,links],t)=>terms.map((labels,j)=>({
 f:Math.floor(t/7),t,j,name:labels[index],key:labels.map(words),url:links[j]||url
})));
let data=[],selected=-1,yaw=0,pitch=0,panX=0,panY=0,zoom=1,phase=0,w,h,visible=true,dirty=true;
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let paused=reduce.matches;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const satellites=Array.from(document.querySelectorAll('.sat model-viewer'));
let gestureTarget=0,resetHeadPose=null;
function syncDevices(){
 satellites.forEach((viewer,i)=>{
  viewer.toggleAttribute('auto-rotate',!paused&&!viewer.dataset.holo&&gestureTarget!==i+1);
  viewer.parentElement.querySelector('.hand-control')?.setAttribute('aria-pressed',String(gestureTarget===i+1));
 });
}
for(const viewer of satellites){
 viewer.setAttribute('rotation-per-second','12deg');
 viewer.setAttribute('auto-rotate-delay','2400');
}
function motion(v){paused=v;syncDevices();bar[3].textContent=paused?'▶':'Ⅱ';bar[3].title=paused?tr('Play','Animer','تشغيل'):tr('Pause','Pause','إيقاف');bar[3].setAttribute('aria-label',bar[3].title);dirty=true}
motion(paused);
reduce.addEventListener('change',()=>motion(reduce.matches));
function button(parent,name,action){
 const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=action;parent.append(b);return b;
}
const notes={
 "14": [
  "Look through the lens at the real sculpture. The optics add light for the label.",
  "La sculpture reste visible à travers le verre. L’optique y ajoute la lumière du cartel.",
  "ترى التمثال عبر العدسة وتضيف البصريات ضوء البطاقة."
 ],
 "15": [
  "Cameras capture the sculpture. The headset combines the video with the label on its screens.",
  "Des caméras filment la sculpture. Le casque assemble la vidéo et le cartel sur ses écrans.",
  "تصوّر الكاميرات التمثال وتدمج الخوذة الفيديو والبطاقة على شاشاتها."
 ],
 "21": [
  "When a visitor moves a hand in front of the label, depth determines which part should be hidden.",
  "Quand une main passe devant le cartel, la profondeur indique quelle partie masquer.",
  "عند مرور يد أمام البطاقة يحدّد العمق الجزء الذي يجب حجبه."
 ],
 "35": [
  "Turn your head. A label outside the display area disappears even if the sculpture remains visible.",
  "Tournez la tête. Le cartel peut sortir de la zone d’affichage alors que la sculpture reste visible.",
  "أدر رأسك. قد تختفي البطاقة خارج مجال العرض بينما يبقى التمثال مرئياً."
 ],
 "245": [
  "A message in a lens can follow your gaze direction. To stay beside the exhibit it also needs spatial tracking.",
  "Un message dans le verre peut suivre les mouvements de la tête. Pour rester près de l’œuvre, il lui faut aussi un suivi spatial.",
  "قد تتبع الرسالة في العدسة حركة الرأس. وتحتاج إلى تتبّع مكاني للبقاء بجوار القطعة."
 ],
 "246": [
  "A spatial headset can use its cameras to estimate motion relative to the sculpture.",
  "Un casque spatial peut utiliser ses caméras pour estimer son mouvement par rapport à la sculpture.",
  "يمكن للخوذة تقدير حركتها بالنسبة للتمثال بواسطة كاميراتها."
 ],
 "287": [
  "A menu attached to the visitor follows them. A label attached to the sculpture stays with the exhibit.",
  "Un menu lié au visiteur l’accompagne. Un cartel lié à la sculpture reste près d’elle.",
  "تتبع القائمة الزائر بينما تبقى البطاقة المرتبطة بالتمثال بجواره."
 ],
 "70": [
  "An anchor supplies a local reference for placing the label as the device updates its map.",
  "Une ancre sert de repère au cartel pendant que l’appareil actualise sa carte de la salle.",
  "توفّر المرساة مرجعاً للبطاقة أثناء تحديث خريطة القاعة."
 ],
 "71": [
  "A local anchor can stabilise a label during a visit. Saving it for tomorrow is a separate operation.",
  "Une ancre locale stabilise le cartel pendant la visite. Le retrouver demain exige une opération supplémentaire de sauvegarde.",
  "تثبّت المرساة المحلية البطاقة أثناء الزيارة. واستعادتها غداً تتطلب حفظاً إضافياً."
 ],
 "72": [
  "A service stores a spatial reference. A second device uses an identifier to locate it again.",
  "Un service conserve une référence spatiale. Un second appareil utilise son identifiant pour retrouver le repère.",
  "تحفظ خدمة مرجعاً مكانياً ويستخدم جهاز آخر معرّفه لاستعادته."
 ],
 "75": [
  "To keep the label beside a moving sculpture, track the object itself.",
  "Pour suivre une sculpture que l’on déplace, le cartel doit être rattaché à l’objet lui-même.",
  "كي تتبع البطاقة تمثالاً متحرّكاً يجب ربطها بالجسم نفسه."
 ],
 "76": [
  "The device matches its current view to a previous map to recover the label’s position.",
  "L’appareil compare ce qu’il voit à une carte antérieure pour retrouver la position du cartel.",
  "يقارن الجهاز المشهد بخريطة سابقة لاستعادة موضع البطاقة."
 ],
 "79": [
  "Detecting a flat wall gives the curator a surface on which to place the label.",
  "La détection d’un mur plat fournit une surface où placer le cartel.",
  "يتيح اكتشاف جدار مستوٍ سطحاً لوضع البطاقة."
 ],
 "83": [
  "A ray from the screen intersects a detected surface to choose a point for the label.",
  "Un rayon part de l’écran et rencontre une surface détectée. Cette intersection donne un point où poser le cartel.",
  "يتقاطع شعاع من الشاشة مع سطح مكتشف لتحديد موضع البطاقة."
 ],
 "105": [
  "Locate the sculpture in the image before deciding where to show information.",
  "Repérer la sculpture dans l’image aide à choisir où afficher les informations.",
  "يساعد تحديد التمثال في الصورة على اختيار مكان المعلومات."
 ],
 "107": [
  "Classify pixels as floor, wall or object to distinguish areas in the room.",
  "Classer les pixels en sol, mur ou objet aide à distinguer les zones de la salle.",
  "يساعد تصنيف البكسلات إلى أرض وجدار وجسم في تمييز مناطق القاعة."
 ],
 "109": [
  "Read a printed inventory number to look up the corresponding digital record.",
  "Lire le numéro d’inventaire imprimé permet de retrouver la fiche numérique de l’œuvre.",
  "تتيح قراءة رقم الجرد المطبوع استرجاع سجل القطعة."
 ],
 "110": [
  "Estimate the orientation and position of the sculpture to align a digital reconstruction.",
  "Estimer la position et l’orientation de la sculpture permet d’aligner une reconstitution numérique.",
  "يسمح تقدير موضع التمثال واتجاهه بمحاذاة إعادة البناء الرقمية."
 ],
 "111": [
  "Track the same object across successive frames as the visitor moves.",
  "Retrouver la même œuvre d’une image à la suivante permet de la suivre pendant le déplacement.",
  "تتبّع القطعة نفسها عبر إطارات متتالية أثناء حركة الزائر."
 ],
 "118": [
  "Combine image observations and inertial readings to estimate camera motion.",
  "Combiner les observations visuelles et les mesures inertielles aide à estimer les déplacements de la caméra.",
  "يساعد دمج الصور وقياسات القصور الذاتي في تقدير حركة الكاميرا."
 ],
 "252": [
  "Track hand movements to interact with a label. This atlas estimates finger positions locally to distinguish gestures.",
  "Suivre la main permet de manipuler le cartel. Cet atlas estime localement la position des doigts pour distinguer les gestes.",
  "يتيح تتبّع اليد تحريك البطاقة. يقدّر الأطلس مواضع الأصابع محلياً لتمييز الإيماءات."
 ],
 "294": [
  "When the museum reopens, the label must load again at the same location.",
  "À la réouverture du musée, le cartel doit réapparaître au même endroit.",
  "عند فتح المتحف من جديد يجب أن تظهر البطاقة في الموقع نفسه."
 ],
 "295": [
  "Attach a note to a precise detail, such as a repaired crack on the sculpture.",
  "Associez une note à un détail précis, par exemple une fissure restaurée sur la sculpture.",
  "اربط ملاحظة بتفصيل محدّد مثل شقّ جرى ترميمه."
 ],
 "296": [
  "Two devices use a common reference to place their labels beside the same detail.",
  "Deux appareils utilisent un repère commun pour placer leurs cartels près du même détail.",
  "يستخدم جهازان مرجعاً مشتركاً لوضع البطاقتين بجانب التفصيل نفسه."
 ],
 "297": [
  "A stable identifier retrieves the same record after an update. Its spatial position is stored separately.",
  "Un identifiant stable retrouve la même fiche après une mise à jour. Sa position spatiale est une information distincte.",
  "يسترجع المعرّف الثابت السجل نفسه بعد تحديثه. ويُحفظ الموقع بشكل مستقل."
 ],
 "301": [
  "A museum account can distinguish a curator who edits a note from a visitor who reads it.",
  "Le compte du musée permet de distinguer la personne qui modifie le cartel du visiteur qui le consulte.",
  "يميّز حساب المتحف بين من يعدّل البطاقة ومن يقرؤها."
 ],
 "308": [
  "Link a digital representation to observations of the physical object, such as successive conservation surveys.",
  "Reliez la représentation numérique aux observations de l’œuvre physique, par exemple aux relevés successifs de son état.",
  "اربط التمثيل الرقمي برصد حالة القطعة المادية عبر الزمن."
 ],
 "335": [
  "Decide who may read, edit or share a spatial note.",
  "Définissez qui peut lire, modifier ou partager une annotation spatiale.",
  "حدّد من يستطيع قراءة الملاحظة المكانية أو تعديلها أو مشاركتها."
 ]
};
const toolsList=[
 ['Blender','https://www.blender.org/','Model the sculpture and export it as glTF or GLB.','Modéliser la sculpture et l’exporter au format glTF ou GLB.','نمذجة التمثال وتصديره بصيغة glTF أو GLB.'],
 ['glTF Validator','https://github.khronos.org/glTF-Validator/','Check the model against glTF before distribution. Position in the room is tested separately.','Vérifier la conformité du fichier glTF avant diffusion. Le placement dans la salle se teste séparément.','فحص توافق ملف glTF قبل نشره. يُختبر التموضع داخل القاعة بشكل مستقل.'],
 ['Three.js','https://threejs.org/','Build a Web scene with the sculpture, lights and a virtual camera.','Créer une scène web réunissant la sculpture, les lumières et une caméra virtuelle.','إنشاء مشهد ويب يجمع التمثال والإضاءة وكاميرا افتراضية.'],
 ['A-Frame','https://aframe.io/','Describe an immersive Web scene using HTML elements.','Décrire une scène immersive sur le Web à l’aide de balises HTML.','وصف مشهد غامر على الويب بعناصر HTML.'],
 ['ARCore','https://developers.google.com/ar/develop','Track the mobile camera and attach the label to an anchor in the room.','Suivre la caméra du mobile et rattacher le cartel à une ancre dans la salle.','تتبّع كاميرا الهاتف وربط البطاقة بمرساة في القاعة.'],
 ['ARKit','https://developer.apple.com/documentation/ARKit','On compatible Apple devices, use world tracking to place a virtual object.','Sur un appareil Apple compatible, utiliser le suivi spatial pour placer un objet virtuel.','استخدام التتبّع المكاني لوضع جسم افتراضي على جهاز Apple متوافق.'],
 ['Unity AR Foundation','https://docs.unity3d.com/Packages/com.unity.xr.arfoundation@latest','Build an AR experience in Unity and test each feature with its target platform provider.','Développer une expérience de RA dans Unity et vérifier les fonctions prises en charge par chaque plateforme cible.','تطوير تجربة معزّزة في Unity والتحقّق من الخصائص المدعومة على كل منصّة.']
];
const tracking=[
 ['SLAM estimates the device pose while building a map of the room. The map helps keep the label aligned as you walk.','Le SLAM construit une carte de la salle tout en estimant la position et l’orientation de l’appareil. Cette carte aide à maintenir le cartel en place pendant la visite.','يبني SLAM خريطة للقاعة ويقدّر موضع الجهاز واتجاهه في الوقت نفسه للحفاظ على محاذاة البطاقة.'],
 ['The camera estimates movement by matching visual features across successive images. Errors can accumulate along the route.','La caméra estime le déplacement en retrouvant des points communs entre images successives. Les erreurs peuvent s’accumuler le long du parcours.','تقدّر الكاميرا الحركة بمطابقة نقاط بين صور متتالية. قد تتراكم الأخطاء على المسار.'],
 ['Combine camera images with accelerometer and gyroscope readings to follow rapid movements.','Les images de la caméra sont combinées aux mesures de l’accéléromètre et du gyroscope pour suivre les mouvements rapides.','تُدمج صور الكاميرا مع بيانات التسارع والجيروسكوب لتتبّع الحركات السريعة.'],
 ['Sensors on the headset observe the room. The visitor can move without installing tracking cameras around the exhibit.','Les capteurs du casque observent la salle. Le visiteur peut se déplacer sans installer de caméras de suivi autour de l’œuvre.','تراقب مستشعرات الخوذة القاعة دون تركيب كاميرات تتبّع حول القطعة.'],
 ['Cameras installed around the room observe markers on the headset. They locate the visitor in the exhibit’s reference frame so the label stays beside the sculpture.','Des caméras installées dans la salle suivent des repères sur le casque. Elles situent le visiteur par rapport à la sculpture pour que le cartel reste à côté de l’œuvre.','تتتبّع كاميرات القاعة علامات على الخوذة لتحديد موضع الزائر بالنسبة للتمثال كي تبقى البطاقة بجواره.'],
 ['Three rotational degrees of freedom track head turns. A sideways step is not measured.','Trois degrés de liberté décrivent les rotations de la tête. Un pas de côté n’est pas mesuré.','تصف ثلاث درجات حرية دوران الرأس ولا تقيس الخطوات الجانبية.'],
 ['Three rotations and three translations let a visitor walk around the sculpture and see the label from different angles.','Trois rotations et trois translations permettent de faire le tour de la sculpture et d’observer le cartel sous différents angles.','تتيح ثلاث دورانات وثلاث انتقالات مشاهدة البطاقة من زوايا مختلفة حول التمثال.']
];
const routes={196:'openxr',203:'webxr',210:'gltf',217:'openusd',224:'webgl',225:'webgpu',231:'3d-tiles'};

toolsList.forEach(([name,url],i)=>catalog.push({name,url,key:[words(name)],tool:i}));
const headline=$('.story h1'),lead=$('.sky-lead'),more=$('.sky-more');

const definition=tr('Imagine a label floating beside a sculpture. A visitor returns tomorrow with another device and finds it in the same place. The Augmentiverse is a proposed framework for sharing such experiences in the physical world.','Imaginez un cartel numérique à côté d’une sculpture. Demain, un autre visiteur le retrouve au même endroit avec ses propres lunettes. L’Augmentiverse est un cadre proposé pour partager de telles expériences dans le monde physique.','تخيّل بطاقة رقمية بجوار تمثال. في الغد يجدها زائر آخر في الموضع نفسه بنظّارته. الأوغمنتيفرس إطار مقترح لمشاركة هذه التجارب في العالم المادي.');
$('#sky-help').textContent=tr('Drag to rotate · Shift + drag to pan · + / − to zoom · Page Up / Down to browse · Double-click or Enter for details','Glisser pour tourner · Maj + glisser pour déplacer · + / − pour zoomer · Page ↑ / ↓ pour parcourir · Double-clic ou Entrée pour approfondir','اسحب للتدوير · Shift والسحب للنقل · ± للتقريب · Page Up / Down للتنقل · نقرتان أو Enter للتفاصيل');
const panel=$('.cosmos'),universe=$('.universe'),story=$('.story'),finder=$('.concept-finder');
const top=document.createElement('div');top.className='sky-top';
panel.prepend(top);
const brand=document.createElement('strong');brand.textContent=tr('Spatial atlas','Atlas spatial','الأطلس المكاني')+'  ·  350';
top.append(brand,finder);
const enterLabel=tr('Galaxy only · Full screen','Galaxie seule · Plein écran','المجرّة وحدها · ملء الشاشة');
const exitLabel=tr('Exit full screen','Quitter le plein écran','الخروج من ملء الشاشة');
const toggle=button(top,'⛶',async()=>{
 if(isGalaxyFull())return leaveGalaxy();
 try{
  if(!panel.requestFullscreen)panel.classList.add('expanded');
  else await panel.requestFullscreen();
 }catch{panel.classList.add('expanded')}
 screenState();
});
toggle.title=enterLabel;
toggle.setAttribute('aria-label',enterLabel);
const exitGalaxy=button(panel,'✕',leaveGalaxy);
exitGalaxy.className='galaxy-exit';
exitGalaxy.title=exitLabel;
exitGalaxy.setAttribute('aria-label',exitLabel);
function isGalaxyFull(){
 return document.fullscreenElement===panel||panel.classList.contains('expanded');
}
async function leaveGalaxy(){
 panel.classList.remove('expanded');
 if(document.fullscreenElement===panel)await document.exitFullscreen();
 screenState();
}
function screenState(){
 const full=isGalaxyFull(),previous=toggle.getAttribute('aria-pressed')==='true';
 toggle.setAttribute('aria-pressed',String(full));
 if(full===previous)return;
 hideTip();clearHandCursor();
 (full?stage:toggle).focus({preventScroll:true});
 requestAnimationFrame(resize);
}
document.addEventListener('fullscreenchange',screenState);
document.addEventListener('keydown',e=>{
 if(!isGalaxyFull())return;
 if(e.key==='Escape'&&panel.classList.contains('expanded'))leaveGalaxy();
 if(e.key==='Tab'){
  e.preventDefault();
  (document.activeElement===stage?exitGalaxy:stage).focus({preventScroll:true});
 }
});
stars.forEach(s=>s.remove());sun.remove();
const colors=[...hues,'#a1ec83'];
families.push(tr('Tools','Outils','الأدوات'));
const legend=document.createElement('div');legend.className='sky-legend';universe.before(legend);
const directory=document.createElement('details');directory.className='sky-directory';
const summary=document.createElement('summary');directory.append(summary);story.append(directory);
const list=document.createElement('div');directory.append(list);
const links=document.createElement('div');links.className='cross-links';more.after(links);
const tooltip=document.createElement('div');tooltip.className='sky-tip';tooltip.hidden=true;stage.append(tooltip);
// Same one-hand pointing pose and pinch thresholds as SCOLAR·IA.
let handCursor=null;
function clearHandCursor(){
 if(!handCursor)return;
 handCursor=null;
 hideTip();
}
function drawHandCursor(){
 const {x,y,id,since,now}=handCursor;
 const box=rects.find(b=>b.id===id);
 const cx=box?(box.left>23?box.left-9:box.right+9):x;
 const cy=box?(box.top+box.bottom)/2:y;
 ctx.save();
 ctx.globalAlpha=1;
 ctx.lineWidth=2;
 ctx.strokeStyle=box?relationColors[0]:relationColors[1];
 ctx.shadowColor='#021628';ctx.shadowBlur=4;
 ctx.beginPath();ctx.arc(cx,cy,6,0,TAU);ctx.stroke();
 dot(cx,cy,2,ctx.strokeStyle);
 if(box&&since!=null){
  ctx.strokeStyle='#7df4ff';
  ctx.beginPath();ctx.arc(cx,cy,10,-TAU/4,TAU*(Math.min(1,(now-since)/1100)-.25));ctx.stroke();
 }
 ctx.restore();
}
function pointAtConcept(p,now){
 if(handCursor&&now-handCursor.now>400)clearHandCursor();
 if(!p||p.length<21||!visible||gestureTarget||!w||!h){clearHandCursor();return false}
 const aspect=video.videoWidth/video.videoHeight||1;
 const distance=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y);
 const size=Math.max(distance(5,17),distance(0,9));
 const gap=distance(4,8)/size;
 if(size<.045||[12,16,20].filter(i=>distance(i,0)>1.14*distance(i-2,0)).length<2||
    (gap>.85&&handCursor?.since==null)){
  clearHandCursor();return false;
 }
 const x=clamp((.85-p[8].x)/.7,0,1),y=clamp((p[8].y-.13)/.64,0,1);
 if(!handCursor){
  hideTip();
  handCursor={x:x*w,y:y*h,id:-1,armed:false,since:null};
 }
 const c=handCursor;
 c.now=now;dirty=true;
 const jump=Math.hypot(x-c.x/w,y-c.y/h);
 const weight=jump>.14?1:jump>.035?.56:.28;
 if(jump>.004){c.x+=(x*w-c.x)*weight;c.y+=(y*h-c.y)*weight}
 if(c.since!=null){
  // Keep the original label locked through closure and release.
  if(Math.hypot(x-c.startX,y-c.startY)>.14||!rects.some(b=>b.id===c.id)){
   c.since=null;c.armed=false;return true;
  }
  const duration=now-c.since;
  if(gap>=.37||duration>=1100){
   c.since=null;c.armed=false;
   if(duration>=105){
    pick(c.id);
    if(duration>=1100){
     const url=detailURL(graph[c.id]);
     stopCamera();location.href=url;
    }
   }
  }
  return true;
 }
 if(gap>=.37)c.armed=true;
 if(gap<=.22&&c.armed){
  c.armed=false;
  if(c.id>=0){c.since=now;c.startX=x;c.startY=y}
  return true;
 }
 // Only visible names are selectable. A small margin stabilizes the aim.
 let best=19,next=-1;
 for(const b of rects){
  const dx=Math.max(0,b.left-c.x,c.x-b.right);
  const score=Math.hypot(dx,c.y-(b.top+b.bottom)/2)-(b.id===c.id?4:0);
  if(score<best){best=score;next=b.id}
 }
 c.id=next;
 if(hover!==next){
  hideTip();hover=next;hoverBox=rects.find(b=>b.id===next);
 }
 return true;
}

let tourIndex=-1;const filters=[];let filter=-1,hover=-1,points=[],rects=[],focusX=0,focusY=0;
const main=[0,56,1,98,70,203,196,210,348,347,308,49,245,315,294,147,345,252,84,217,21,55,343,259,238,349,246,105,189,28,42,44,46];
const important=new Set(main);
const tier=id=>!id?0:[56,1,98,70,294,238,308].includes(id)?1:id>=343?4:id>=196&&id<245?3:important.has(id)?2:5;
const rings=[0,.30,.49,.65,.79,.93];
const counts=rings.map((_,k)=>catalog.filter((v,id)=>tier(id)===k).length);
const counters=rings.map(()=>0);
const TAU=2*Math.PI,C=Math.cos,S=Math.sin;
const graph=catalog.map((v,id)=>{
 const level=tier(id),f=v.f??7;
 const k=counters[level]++,a=k*TAU/counts[level]+level*.74;
 const r=level===5 ? .23+.75*Math.sqrt(((k*137)%307)/307) : rings[level];
 const z=level===0?0:level===5 ? .65*S(k*2.39) : .16*S(a*3+level);
 return {...v,id,f,level,color:colors[f],near:new Set(),xyz:[r*C(a),r*S(a),z]};
});
function connect(id,...others){
 for(const to of others)if(to!==id){graph[id].near.add(to);graph[to].near.add(id)}
}
const manual=[
 [0,56,1,70,294,238,98,308],[1,56,49,70,203,196,347,348,105,98,308,245,246,21],[56,49,55,57,70,78,98,308,203],
 [49,51,58,77,118,347,348],[70,76,296,295,347,348,349],[196,246,349,238],[203,204,345,346,224,225,238],[210,211,315,343,344,345,238],[217,315,218,308],[294,295,296,297,301,335],[98,105,110,126,252,140],[308,147,231,315,311],[245,14,35,259,249],[246,15,252,55],[349,347,348,79],[343,211,317,320],[344,211],[345,224,211],[346,203,345],[21,80,83],[147,161,189],[252,258,287],[84,73,231],[42,295,1],[44,110,1],[46,87,84],[259,265,263],[238,239,243],[189,322,296],[28,29,31],[53,55,58,196],[54,55],[55,196,58]
];
manual.forEach(row=>connect(...row));
for(let t=0;t<49;t++){
 for(let j=1;j<7;j++)connect(t*7,t*7+j);
 for(const theme of bridges[t])connect(t*7,theme*7);
}
const reading=[
 [204,209,'W3C · WebXR'],[253,259,'W3C · WebXR Hand Input'],[226,226,'W3C · WebGPU'],[230,230,'W3C · WGSL'],
 [303,304,'W3C · DID'],[305,308,'W3C · Verifiable Credentials'],[218,224,'OpenUSD · Glossary'],
 [211,212,'Khronos · glTF'],[197,203,'Khronos · OpenXR'],[274,280,'W3C · XR Accessibility']
];
const sources=["https://www.w3.org/TR/webxr/","https://www.w3.org/TR/webxr-hand-input-1/","https://www.w3.org/TR/webgpu/","https://www.w3.org/TR/WGSL/","https://www.w3.org/TR/did-core/","https://www.w3.org/TR/vc-data-model-2.0/","https://openusd.org/release/glossary.html","https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html","https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html","https://www.w3.org/TR/xaur/"];
const recent=[],ref=document.createElement('a'),trail=document.createElement('details');
ref.className='atlas-ref';more.after(ref);
trail.className='sky-directory atlas-trail';directory.before(trail);
const trailTitle=document.createElement('summary'),trailBody=document.createElement('div');
trail.append(trailTitle,trailBody);trailTitle.textContent=tr('Recently viewed','Notions récentes','المفاهيم الأخيرة');
function readingList(id){
 const source=reading.findIndex(([start,end])=>id+1>=start&&id+1<=end);
 ref.hidden=source<0;
 if(source>=0){ref.href=sources[source];ref.textContent=reading[source][2]+' ↗'}
 const prev=recent.indexOf(id);if(prev!==-1)recent.splice(prev,1);
 recent.unshift(id);recent.length=Math.min(9,recent.length);
 trail.hidden=recent.length<2;
 trailBody.replaceChildren();
 for(const n of recent.slice(1))button(trailBody,graph[n].name,()=>{trail.open=false;pick(n,true);headline.scrollIntoView({block:'nearest'})});
}
const profile=new Map();
const definitions=JSON.parse($('#atlas-definitions').textContent);
function details(n){
 const id=n.id,topic=n.t==null?families[7]:atlas[n.t][1][index];
 if(!id)return [definition,'concept'];
 if(n.tool!=null)return [toolsList[n.tool][2+index],n.url];
 const page=routes[id]?'standards/'+routes[id]:n.url;
 const text=notes[id]?.[index]||(n.t===7?tracking[n.j][index]:profile.get(id));
 return [text||definitions[id]||[families[n.f],topic,n.name].join('  ›  '),page];
}
function applyFilter(f){
 clearHandCursor();
 const menu=top.querySelector('.atlas-family');if(menu)menu.value=String(f);
 filter=f;dirty=true;hover=-1;tooltip.hidden=true;
 filters.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===f+1)));
 filters[f+1].parentElement.scrollLeft=f<0?0:filters[f+1].offsetLeft-legend.offsetLeft-legend.clientWidth/2;
 const subset=graph.filter(n=>f<0||n.f===f);
 summary.textContent=tr('Index','Index','الفهرس')+' · '+subset.length;
 list.replaceChildren();for(const n of subset.sort((a,b)=>a.name.localeCompare(b.name,lang)))button(list,n.name,()=>{directory.open=false;pick(n.id,true)});
 if(f>=0&&graph[selected]?.f!==f)pick(main.find(id=>id&&graph[id].f===f)??subset[0].id,true);
}
[tr('All','Tout','الكل'),...families].forEach((name,i)=>{
 const b=button(legend,name,()=>applyFilter(filter===i-1?-1:i-1));
 if(i)b.style.setProperty('--key',colors[i-1]);filters.push(b);
});
function updateLocation(id){
 const url=new URL(location.href);
 if(id)url.searchParams.set('notion',id+1);else url.searchParams.delete('notion');
 history.replaceState(null,'',url);
 all('[data-language-switch]').forEach(a=>{
 const langUrl=new URL(a.href);langUrl.search=url.search;a.href=langUrl.href;
 });
}
const detailURL=n=>{if(n.t===36)return root+"guides/inclusion/#gestures";const path=details(n)[1];return n.tool!=null?path:root+path+'/'};
function pick(id,center=false){
 if(tourIndex>=0&&tourSteps[tourIndex][0]!==id)endTour();
 if($('.selection-mobile'))readoutMobile(id);
 const n=graph[id];selected=id;dirty=true;updateLocation(id);readingList(id);
 stage.setAttribute('aria-label',tr('Spatial atlas','Atlas spatial','الأطلس المكاني')+' · '+n.name);
 if(filter>=0&&filter!==n.f)applyFilter(-1);
 header.textContent=id?[families[n.f],n.t!=null?atlas[n.t][1][index]:''].filter(Boolean).join(' / '):tr('Shared physical world','Monde physique partagé','العالم المادي المشترك');
 headline.textContent=n.name;
 lead.textContent=details(n)[0];
 more.href=detailURL(n);more.textContent=(n.tool!=null?tr('Official site','Site officiel','الموقع الرسمي'):tr('Explore this topic','Approfondir ce thème','استكشف الموضوع'))+' ↗';
 links.replaceChildren();
 const caption=document.createElement('strong');caption.textContent=tr('Connections','Connexions','الروابط')+' · '+n.near.size;links.append(caption);
 for(const other of n.near){const b=button(links,graph[other].name,()=>pick(other,true));b.style.setProperty('--key',graph[other].color)}
 readout.replaceChildren();
 const a=document.createElement('a');a.href=root+'?notion='+(id+1)+'#atlas';a.textContent=tr('Direct link','Lien direct','رابط مباشر')+' · '+n.name;readout.append(a);
 if(center){resetHeadPose?.();yaw=pitch=panX=panY=0;zoom=1;tooltip.hidden=true;hover=-1}
}
function choose(i){pick(i,true)}
function reset(){yaw=pitch=panX=panY=0;zoom=1;applyFilter(-1);pick(0,true)}
function up(){reset()}
const requested=Number(new URLSearchParams(location.search).get('notion'))-1;
applyFilter(-1);pick(graph[requested]?requested:0);
fetch('/assets/ecosystem'+(fr?'-fr':ar?'-ar':'')+'.json').then(r=>r.json()).then(data=>{
 const ids=[1,2,3,4,56,70,308,98,147,161,154,315,196,203,204,210,217,224,225,302,304,164,84,231];
 ids.forEach((id,i)=>profile.set(id,data[i].summary));lead.textContent=details(graph[selected])[0];
}).catch(()=>{});
function search(){
 matches.replaceChildren();const q=words(lookup.value);matches.hidden=!q;if(!q)return;
 const hits=graph.filter(n=>n.key.some(k=>k.includes(q))).sort((a,b)=>Number(b.key.includes(q))-Number(a.key.includes(q))||Number(b.key.some(k=>k.startsWith(q)))-Number(a.key.some(k=>k.startsWith(q))));
 if(!hits.length&&q.length>=3){
  const tokens=q.split(/\s+/);
  const related=graph.filter(n=>tokens.every(word=>words(definitions[n.id]||'').includes(word)));
  if(related.length){
   const hint=document.createElement('small');hint.textContent=tr('In the explanations','Dans les définitions','في التعريفات');matches.append(hint);
   hits.push(...related.slice(0,10));
  }
 }
 if(!hits.length)matches.textContent=tr('No matches','Aucun résultat','لا توجد نتائج');
 hits.forEach(n=>button(matches,n.name+' · '+families[n.f],()=>{
  lookup.value='';matches.hidden=true;pick(n.id,true);stage.focus({preventScroll:true});
  if(innerWidth<960)stage.scrollIntoView({block:'center',behavior:'instant'});
 }));
}
lookup.oninput=search;lookup.onfocus=search;
lookup.onkeydown=e=>{
 if(e.key==='Escape')matches.hidden=true;
 if(e.key==='Enter'){e.preventDefault();matches.querySelector('button')?.click()}
 if(e.key==='ArrowDown'){e.preventDefault();matches.querySelector('button')?.focus()}
};
matches.onkeydown=e=>{
 if(e.key==='Escape'){lookup.focus();matches.hidden=true}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus()}
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.concept-finder'))matches.hidden=true});
document.addEventListener('focusin',e=>{if(!e.target.closest('.concept-finder'))matches.hidden=true});

function network(){if(location.hash==='#network'||location.hash==='#knowledge')$('#network').open=true}
network();window.addEventListener('hashchange',network);
$('.sky-action').onclick=()=>$('#network').open=true;
function resize(){
 clearHandCursor();
 w=stage.clientWidth;h=stage.clientHeight;const dpr=Math.min(devicePixelRatio,2);
 canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 dirty=true;
}
new ResizeObserver(resize).observe(stage);resize();
let seed=137;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
const sky=Array.from({length:620},()=>[random(),random(),random(),random()*TAU]);
const dust=Array.from({length:2350},(_,i)=>{
 const r=random()**.76,t=i%4*TAU/4+r*4.7+(.3+random())*(random()-.5);
 return [r*C(t),r*S(t)*.53+(random()-.5)*.14,r*S(t)*.78,random()];
});
function glow(x,y,r,color,power){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');ctx.globalAlpha=power;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function dot(x,y,r,color,alpha=1){
 ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
}
function line(a,b,color,alpha){
 ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
}
const edges=graph.flatMap(n=>[...n.near].filter(k=>k>n.id).map(k=>[n.id,k]));
const prior=[...new Set([...main,...graph.map(n=>n.id)])];
// Distances are measured along visible links, independently of the camera.
const relationColors=['#ffeb78','#83ffe0','#ebc6ff'];
let lastNetwork;
function networkFor(rootId,family){
 if(lastNetwork?.rootId===rootId&&lastNetwork.family===family)return lastNetwork;
 const visibleId=id=>family<0||id===0||id===rootId||graph[id].f===family;
 const depth=new Int8Array(graph.length).fill(-1);
 const levels=[[rootId],[],[]];
 depth[rootId]=0;
 for(let step=1;step<=2;step++){
  for(const id of levels[step-1])for(const k of graph[id].near){
   if(depth[k]!==-1||!visibleId(k))continue;
   depth[k]=step;levels[step].push(k);
  }
 }
 const links=[[],[],[],[]];
 for(const edge of edges){
  const [a,b]=edge;
  if(!visibleId(a)||!visibleId(b))continue;
  const low=Math.min(depth[a],depth[b]),high=Math.max(depth[a],depth[b]);
  // Background, secondary cross-links, second hop, immediate neighbours.
  links[low<0?0:low===0?3:low===high?1:2].push(edge);
 }
 return lastNetwork={rootId,family,depth,levels,links};
}
function render(){
 ctx.clearRect(0,0,w,h);
 const cx=w*(.5+panX),cy=h*(.49+panY),rx=w*.46*zoom,ry=h*.45*zoom;
 const ca=C(yaw),sa=S(yaw),cb=C(pitch),sb=S(pitch);
 function project([x,y,z]){
  const q=z*ca-x*sa,depth=q*cb+y*sb,k=1/(1-.15*depth);
  return {x:cx+(x*ca+z*sa)*rx*k,y:cy+(y*cb-q*sb)*ry*k,k};
 }
 points=graph.map(n=>project(n.xyz));
 for(const [x,y,r,t] of sky)dot(x*w,y*h,.25+r*.55,'#c9efff',.25+.16*S(t+phase*3));
 ctx.globalCompositeOperation='lighter';
 glow(cx,cy,rx*.66,'#09406e',.38);
 const spin=phase*.16,cs=C(spin),sn=S(spin);
 for(const [x,y,z,d] of dust){
  const u=x*cs-z*sn,v=x*sn+z*cs;
  const p=project([u,v*.43+y*.24-.27*u,v]);
  dot(p.x,p.y,.24+d*.56,d>.68?'#55d5ed':'#9285ff',.1+.32*d);
 }
 const labelFocus=hover>=0?hover:selected;
 const {depth,levels,links}=networkFor(labelFocus,filter);
 // Composite normally to keep dense crossings from turning white.
 ctx.globalCompositeOperation='source-over';
 ctx.lineWidth=.5;
 for(const [i,k] of links[0])line(points[i],points[k],graph[k].color,.11);
 ctx.lineWidth=.55;
 for(const [i,k] of links[1])line(points[i],points[k],relationColors[depth[i]],.32);
 ctx.setLineDash([3,4]);
 ctx.lineWidth=.85;
 for(const [i,k] of links[2])line(points[i],points[k],relationColors[2],.72);
 ctx.setLineDash([]);
 ctx.lineWidth=1;
 const p=points[labelFocus];
 for(const k of levels[1]){
  const target=points[k],t=(phase*.47+k*.27)%1;
  line(p,target,relationColors[1],.95);
  dot(p.x+(target.x-p.x)*t,p.y+(target.y-p.y)*t,1.55,'#e1fff5');
 }
 const scale=Math.min(1.5,zoom**.28);
 for(const {id,color,f} of graph){
  if(depth[id]>=0)continue;
  const {x,y,k}=points[id],fade=filter>=0&&f!==filter&&id!==0;
  const r=(important.has(id)?3.5:2.05)*k*scale;
  if(!fade&&important.has(id))glow(x,y,r*4,color,.17);
  dot(x,y,r,color,fade?.12:.46);
 }
 ctx.globalCompositeOperation='lighter';
 const radius=Math.min(rx,ry)*.17;
 glow(cx,cy,radius*1.55,'#00acbe',.44);
 for(let n=0;n<6;n++){
  ctx.beginPath();ctx.strokeStyle='#5afde1';ctx.globalAlpha=.31;
  ctx.ellipse(cx,cy,radius,radius*(.28+.11*S(phase+n)),n*.52+phase*.1,0,TAU);ctx.stroke();
 }
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.lineWidth=1;
 for(let step=2;step>=0;step--){
  const color=relationColors[step];
  for(const id of levels[step]){
   const {x,y,k}=points[id],r=(step===0?5.8:step===1?4.5:3.1)*k*scale;
   glow(x,y,r*4,color,step===0?.63:step===1?.42:.26);
   dot(x,y,r,color);
   dot(x,y,r*.36,'#fff');
   if(step===0){
    ctx.save();
    ctx.lineWidth=1.35;ctx.strokeStyle=color;
    ctx.beginPath();ctx.arc(x,y,r+3,0,TAU);ctx.stroke();
    ctx.restore();
   }
  }
 }
 rects=[];
 const order=new Set([labelFocus,0,...levels[1],...levels[2],...prior]);
 let secondaryLabels=0;
 const limit=Math.floor((w<470?8:Math.min(23,w/39))*Math.pow(zoom,.75));
 for(const id of order){
  const n=graph[id],point=points[id],{x,y}=point;
  if(x<0||y<0||x>w||y>h)continue;
  const primary=id===0||id===labelFocus,near=depth[id]===1;
  if(filter>=0&&n.f!==filter&&!primary)continue;
  const secondary=depth[id]===2;
  if(!primary&&!near&&rects.length>=limit&&!(secondary&&secondaryLabels<2))continue;
  if(!primary&&!near&&zoom<1.35&&filter<0&&!important.has(id)&&!(secondary&&secondaryLabels<(w<470?3:6)))continue;
  const size=id===0?(w<480?12:14):primary||near?12:w<480?10:11;
  const name=id===0?homeName:n.name;
  ctx.font=(primary?'500 ':'400 ')+size+'px ui-monospace,Consolas,monospace';
  const width=Math.min(w-6,ctx.measureText(name).width+16),height=size+12;
  const left=clamp(x-width/2,2,w-width-2);
  const ink=relationColors[depth[id]]||'#a6bbd1';
  const gap=id===labelFocus?12:7;
  const offsets=[-height-gap,gap,-height*2-9,height+9];
  if(id===0&&depth[id]<0)offsets.unshift(-height/2);
  if(id===labelFocus)offsets.push(clamp(y-height/2,0,h-height)-y);
  if(id===hover&&hoverBox?.id===id)offsets.unshift(clamp(hoverBox.top,0,h-height)-y);
  for(const off of offsets){
   const top=y+off;
   if(top<0||top+height>h)continue;
   if(rects.some(b=>left<b.right+3&&left+width>b.left-3&&top<b.bottom+3&&top+height>b.top-3))continue;
   if(secondary)secondaryLabels++;
   rects.push({id,left,right:left+width,top,bottom:top+height});
   if(off===-height*2-9||off===height+9)line(point,{x,y:top+height/2},ink,.55);
   ctx.save();
   ctx.globalAlpha=1;
   ctx.textAlign='center';ctx.textBaseline='middle';
   const labelX=left+width/2,labelY=top+height/2;
   ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='rgba(2,14,32,.85)';
   ctx.shadowColor='#020e20';ctx.shadowBlur=4;
   ctx.strokeText(name,labelX,labelY,width-10);
   ctx.fillStyle=ink;
   ctx.fillText(name,labelX,labelY,width-10);
   ctx.restore();
   break;
  }
 }
 if(handCursor)drawHandCursor();
}
function hit(e){
 const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
 const box=rects.find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
 if(box)return box.id;
 let best=-1,distance=e.pointerType==='touch'?18:10;
 points.forEach((p,id)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<distance){best=id;distance=d}});
 return best;
}
// Keep the original hit area while priority labels are repositioned.
let hoverBox=null;
function hideTip(){hoverBox=null;hover=-1;tooltip.hidden=true;dirty=true}
stage.addEventListener('pointerleave',hideTip);
stage.addEventListener('pointerdown',()=>{tooltip.hidden=true});
stage.addEventListener('pointermove',e=>{
 if(e.buttons||e.pointerType==='touch')return;
 if(hover>=0&&hoverBox){
  const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
  if(x>=hoverBox.left&&x<=hoverBox.right&&y>=hoverBox.top&&y<=hoverBox.bottom)return;
 }
 const id=hit(e);if(id===hover)return;hideTip();stage.style.cursor=id<0?'grab':'pointer';
 if(id<0)return;
 const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
 hoverBox=rects.find(b=>b.id===id&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
 hover=id;const n=graph[id];tooltip.textContent=details(n)[0].endsWith('›  '+n.name)?details(n)[0]:n.name+' · '+details(n)[0];tooltip.hidden=false;
 // Prefer the side that covers the fewest related labels.
 const tw=tooltip.offsetWidth,th=tooltip.offsetHeight;
 const anchor=hoverBox||{left:x,right:x,top:y,bottom:y};
 const cx=(anchor.left+anchor.right)/2,cy=(anchor.top+anchor.bottom)/2;
 const options=[[cx-tw/2,anchor.bottom+10],[cx-tw/2,anchor.top-th-10],
  [anchor.right+10,cy-th/2],[anchor.left-tw-10,cy-th/2]];
 let best=Infinity;
 for(const [u,v] of options){
  const left=clamp(u,4,w-tw-4),top=clamp(v,4,h-th-4);
  const covers=b=>left<b.right&&left+tw>b.left&&top<b.bottom&&top+th>b.top;
  let score=covers(anchor)?1000:0;
  for(const b of rects)if(covers(b))score+=n.near.has(b.id)?10:1;
  if(score<best){
   best=score;tooltip.style.left=left+'px';tooltip.style.top=top+'px';
  }
 }
});
const mobileLabel=document.createElement('a');
mobileLabel.className='selection-mobile';universe.append(mobileLabel);
function readoutMobile(id){
 mobileLabel.href=detailURL(graph[id]);mobileLabel.textContent=graph[id].name+' ↗';
}
readoutMobile(selected);
let lastHit=-1;
stage.onclick=e=>{const id=e.detail===2?lastHit:hover>=0&&e.pointerType!=='touch'?hover:hit(e);lastHit=id;if(id>=0){hideTip();pick(id);if(innerWidth<951)readoutMobile(id)}};

stage.ondblclick=e=>{const id=lastHit;if(id>=0)location.href=detailURL(graph[id])};
let last=0;
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true}).observe(stage);
function tick(now){
 if(visible&&w&&h&&(dirty||(!paused&&now-last>=40))){
  if(!paused)phase+=Math.min(80,now-last)*.0006;
  last=now;render();dirty=false;
 }
 requestAnimationFrame(tick);
}
tick(0);
function move(dx,dy,pan=false,factor=1){
 resetHeadPose?.();
 clearHandCursor();
 if(hover>=0)hideTip();
 if(pan){panX=clamp(panX+dx/w,-zoom*.5,zoom*.5);panY=clamp(panY+dy/h,-zoom*.5,zoom*.5)}
 else{yaw+=dx*.008;pitch+=dy*.008}
 if(factor!==1){
  const next=clamp(zoom*factor,.8,7),ratio=next/zoom;
  const target=points[selected];
  const ax=target?clamp(target.x/w-.5,-.45,.45):0,ay=target?clamp(target.y/h-.49,-.44,.44):0;
  panX=clamp(ax+(panX-ax)*ratio,-next*.5,next*.5);
  panY=clamp(ay+(panY-ay)*ratio,-next*.5,next*.5);zoom=next;
 }
 dirty=true;
}
bar[0].onclick=()=>move(0,0,false,.85);bar[1].onclick=()=>move(0,0,false,1.18);
bar[2].onclick=()=>{
 if(!resetHeadPose)return reset();
 yaw=pitch=panX=panY=0;zoom=1;hideTip();resetHeadPose();
};bar[3].onclick=()=>motion(!paused);
bar[4].onclick=()=>{
 const hide=!$('.sat').hidden;all('.sat').forEach(s=>s.hidden=hide);
 bar[4].setAttribute('aria-pressed',String(hide));bar[4].title=hide?tr('Show devices','Afficher les appareils','إظهار الأجهزة'):tr('Hide devices','Masquer les appareils','إخفاء الأجهزة');bar[4].setAttribute('aria-label',bar[4].title);
};
stage.onkeydown=e=>{
 if(e.key==='PageUp'||e.key==='PageDown'){
  const ids=graph.filter(n=>filter<0||n.f===filter).map(n=>n.id);
  pick(ids[(ids.indexOf(selected)+(e.key==='PageDown'?1:-1)+ids.length)%ids.length],true);
  e.preventDefault();return;
 }
 const step={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14],'+':[0,0,false,1.12],'-':[0,0,false,.88]}[e.key];
 if(e.key==='Enter'){location.href=detailURL(graph[selected]);return}if(e.key==='Backspace')up();else if(e.key==='Home')reset();else if(step)move(step[0],step[1],e.shiftKey,step[3]);else return;
 e.preventDefault()
};
const touches=new Map();let moved=false;
stage.onpointerdown=e=>{
 if(!touches.size)moved=false;
 touches.set(e.pointerId,[e.clientX,e.clientY]);e.target.setPointerCapture(e.pointerId)
};
stage.onpointermove=e=>{
 const old=touches.get(e.pointerId);if(!old)return;
 const x=e.clientX,y=e.clientY,dx=x-old[0],dy=y-old[1];
 if(!moved&&Math.hypot(dx,dy)<3)return;
 if(!moved)hideTip();
 moved=true;
 const other=[...touches].find(([id])=>id!==e.pointerId)?.[1];
 if(other){
  const dist=(a,b)=>Math.max(1,Math.hypot(a-other[0],b-other[1]));
  move(dx/2,dy/2,true,dist(x,y)/dist(...old));
 }else move(dx,dy,e.shiftKey);
 touches.set(e.pointerId,[x,y]);
};
stage.onpointerup=stage.onpointercancel=e=>touches.delete(e.pointerId);
stage.addEventListener('click',e=>{if(moved&&e.detail)e.stopImmediatePropagation()},true);
stage.addEventListener('wheel',e=>{if(document.activeElement===stage||e.shiftKey||isGalaxyFull()){e.preventDefault();move(0,0,false,Math.exp(-e.deltaY*.001))}},{passive:false});

// Optional gesture control. Only low-resolution luminance differences are used.
const gesture=$('#gesture'),speech=$('#speech'),signals=$('#signals');
const video=document.createElement('video');
video.muted=true;video.playsInline=true;
let stream,timer,request=0,detector,anchor,lastFrame,stable=0;
const handIcon='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-13 4l-4-7q0-3 3-1Z"/></svg>';
const startText=gesture.textContent.replace(/^✧\s*/, '');
gesture.innerHTML=handIcon;
const gestureLabel=document.createElement('span');
gestureLabel.textContent=startText;
gesture.append(gestureLabel);
const atlasView=document.createElement('div'),controls=$('.scope');
atlasView.className='atlas-view';
universe.before(atlasView);
atlasView.append(controls,universe);
controls.insertBefore(toggle,bar[4]);
controls.insertBefore(gesture,bar[5]);
controls.setAttribute('role','group');
controls.setAttribute('aria-label',tr('Galaxy controls','Commandes de la galaxie','أدوات المجرّة'));
gesture.setAttribute('aria-pressed','false');
screenState();
const keyStrip=document.createElement('div');
keyStrip.className='atlas-keys';
controls.after(keyStrip);
function commandLine(el,items,keyboard=false){
 el.replaceChildren();
 for(const [symbol,label] of items){
  const item=document.createElement('span'),icon=document.createElement(keyboard?'kbd':'bdi');
  icon.textContent=symbol;icon.dir='ltr';
  item.append(icon,' ',label);el.append(item);
 }
}
commandLine(keyStrip,[
 ['← ↑ ↓ →',tr('Rotate','Tourner','تدوير')],
 [tr('Shift','Maj','Shift')+' + ↔ ↕',tr('Move','Déplacer','نقل')],
 ['− / +',tr('Zoom','Zoomer','تكبير وتصغير')],
 ['Page ↑ ↓',tr('Browse','Parcourir','تصفّح')],
 [tr('Enter','Entrée','Enter'),tr('Open','Ouvrir','فتح')],
 [tr('Home','Début','Home'),tr('Reset','Recentrer','إعادة التوسيط')]
],true);
const handStatus=document.createElement('div');
handStatus.className='hand-status';
handStatus.setAttribute('role','status');
keyStrip.after(handStatus);
const relationKey=document.createElement('div');
relationKey.className='relation-key';
const relationNames=[
 tr('Active concept','Concept actif','المفهوم النشط'),
 tr('Strong · direct','Lien fort · direct','رابط قوي · مباشر'),
 tr('Weak · one intermediary','Lien faible · un intermédiaire','رابط ضعيف · عبر وسيط')
];
relationNames.forEach((name,i)=>{
 const item=document.createElement('span');
 item.textContent=name;item.style.color=relationColors[i];
 relationKey.append(item);
});
handStatus.after(relationKey);
function showCommands(){
 const items=[
  ['☝︎',tr('Index · rotate','Index · tourner','السبابة · تدوير')],
  ['✋︎',tr('Palm · move','Paume · déplacer','الكف · نقل')],
  ['✌︎',tr('V ↑ ↓ · zoom','V ↑ ↓ · zoomer','V ↑ ↓ · تكبير وتصغير')],
  ['✊︎',tr('Fist · pause','Poing · pause','قبضة · إيقاف مؤقت')],
  ['👌',tr('Thumb and index close · aim','Pouce et index proches · viser','تقريب الإبهام والسبابة · تصويب')],
  ['◉',tr('Pinch and release · select','Pincer puis relâcher · sélectionner','اضغط ثم أفلت · اختيار')],
  ['◷',tr('Hold 1.1 s · open','Maintenir 1,1 s · ouvrir','ثبّت ١٫١ ثانية · فتح')]
 ];
 commandLine(handStatus,items);
}
const guide=tr('Index to rotate · Open palm to move · Two fingers up/down to zoom · Fist to pause',
 'Index seul pour tourner · Paume ouverte pour déplacer · Deux doigts en V vers le haut ou le bas pour zoomer · Poing fermé pour suspendre',
 'السبابة للتدوير · الكف للنقل · إصبعان لأعلى أو لأسفل للتقريب والإبعاد · قبضة للتوقف');
const studio=document.createElement('dialog');
studio.className='device-studio';
panel.append(studio);
const tools=document.createElement('div'),hint=document.createElement('div');
studio.append(tools,hint);
let active,slot;
// Reuse the hand detector for the standalone 3D viewer, including comparison.
const equipmentStage=$('.av-stage'),equipmentHand=$('#equipment-gesture'),equipmentStatus=$('#equipment-status');
const equipmentName=equipmentHand.textContent;
equipmentHand.innerHTML=handIcon;
const equipmentLabel=document.createElement('span');
equipmentLabel.textContent=equipmentName;
equipmentHand.append(equipmentLabel);
const equipmentMode=-1;
function report(message){
 if(gestureTarget===equipmentMode){equipmentStatus.textContent=message;return}
 keyStrip.hidden=gesture.getAttribute('aria-pressed')==='true';
 handStatus.textContent=message;hint.textContent=message;
}
function stopCamera(message=''){
 const equipment=gestureTarget===equipmentMode;
 clearHandCursor();request++;clearInterval(timer);gestureTarget=0;syncDevices();
 stream?.getTracks().forEach(track=>track.stop());
 stream=null;video.srcObject=null;anchor=null;lastFrame=null;
 if(equipment){
  equipmentHand.setAttribute('aria-pressed','false');equipmentLabel.textContent=equipmentName;
  equipmentStatus.textContent=message;return;
 }
 gestureLabel.textContent=startText;gesture.setAttribute('aria-pressed','false');
 report(message);
}
function openDevice(viewer){
 if(gestureTarget===equipmentMode)stopCamera();
 if(active===viewer)return;
 if(studio.open)studio.close();
 clearHandCursor();active=viewer;
 if(viewer.dataset.full&&viewer.getAttribute('src')!==viewer.dataset.full){
  viewer.addEventListener('load',()=>{if(active===viewer)centerDevice()},{once:true});
  viewer.src=viewer.dataset.full;
 }
 slot=document.createComment('device');
 viewer.parentElement.before(slot);
 studio.prepend(viewer.parentElement);
 studio.setAttribute('aria-label',viewer.getAttribute('alt'));
 studio.showModal();
 centerDevice();
 if(gesture.getAttribute('aria-pressed')==='true'){gestureTarget=satellites.indexOf(viewer)+1;anchor=null;syncDevices()}
}
function closeDevice(){
 if(!active)return;
 stopCamera();active.cameraOrbit="30deg 66deg 85%";active.fieldOfView="27deg";active.cameraTarget="auto auto auto";slot.replaceWith(active.parentElement);active=null;studio.close();
}
studio.oncancel=e=>{e.preventDefault();closeDevice()};
function centerDevice(){
 active.cameraTarget='auto auto auto';active.cameraOrbit=innerWidth<innerHeight?'30deg 66deg 105%':'30deg 66deg 78%';active.fieldOfView='27deg';
 active.resetTurntableRotation();
}
function adjust(v,mode,dx,dy){
 if(!v.loaded)return;
 const {theta,phi,radius}=v.getCameraOrbit();
 if(mode==='zoom')v.fieldOfView=clamp(v.getFieldOfView()*Math.exp(dy*2.8),6,65)+'deg';
 if(mode==='rotate')v.cameraOrbit=(theta-dx*6)+'rad '+clamp(phi+dy*4,.12,Math.PI-.12)+'rad '+radius+'m';
 if(mode==='pan'){
  const t=v.getCameraTarget(),k=2*radius*Math.tan(v.getFieldOfView()*Math.PI/360);
  const x=dx*k*v.clientWidth/v.clientHeight,y=dy*k;
  v.cameraTarget=[t.x-x*C(theta)-y*C(phi)*S(theta),t.y+y*S(phi),t.z+x*S(theta)-y*C(phi)*C(theta)].map(n=>n+'m').join(' ');
 }
}
button(tools,'−',()=>adjust(active,'zoom',0,.08)).title=bar[0].title;
button(tools,'+',()=>adjust(active,'zoom',0,-.08)).title=bar[1].title;
button(tools,bar[2].title,centerDevice);
button(tools,tr('Close','Fermer','إغلاق'),closeDevice);
function trackHand(p){
 if(pointAtConcept(p,performance.now())){anchor=null;return}
 if(!p||p.length<21||!visible&&!gestureTarget){anchor=null;return}
 const dist=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y);
 const [index,middle,ring,little]=[8,12,16,20].map(i=>dist(i,0)>dist(i-2,0)*1.16);
 const mode=index&&middle&&ring&&little?'pan':index&&!ring&&!little?(middle?'zoom':'rotate'):null;
 if(!mode){anchor=null;return}
 const {x,y}=p[9];
 if(anchor?.mode!==mode){anchor={mode,x,y};stable=0;return}
 if(++stable<3){anchor={mode,x,y};return}
 const dx=anchor.x-x,dy=y-anchor.y,d=Math.hypot(dx,dy);
 if(d<.005)return;
 anchor={mode,x,y};
 if(d>.16)return;
 if(gestureTarget===equipmentMode){
  for(const v of equipmentStage.querySelectorAll('model-viewer')){
   if(!v.hidden&&v.loaded&&v.clientHeight>0)adjust(v,mode,dx*1.6,dy*1.6);
  }
 }else if(gestureTarget)adjust(satellites[gestureTarget-1],mode,dx*1.6,dy*1.6);
 else move(mode==='zoom'?0:dx*w*1.5,mode==='zoom'?0:dy*h*1.5,mode==='pan',mode==='zoom'?Math.exp(-dy*4):1);
}
function analyze(){
 if(video.readyState<2||lastFrame===video.currentTime)return;
 lastFrame=video.currentTime;
 try{trackHand(detector.detectForVideo(video,performance.now()).landmarks[0])}
 catch{stopCamera(tr('Tracking interrupted','Suivi interrompu','توقف التتبع'))}
}
async function loadHands(){
 const {FilesetResolver,HandLandmarker}=await import('/assets/hands/vision_bundle.mjs');
 return HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('/assets/hands/wasm'),{
  baseOptions:{modelAssetPath:'/assets/hands/hand.task'},runningMode:'VIDEO',numHands:1
 });
}
satellites.forEach((viewer,i)=>{
 const hand=document.createElement('button');
 hand.className='hand-control';
 hand.title=startText+' · '+viewer.getAttribute('alt');
 hand.setAttribute('aria-label',hand.title);
 hand.setAttribute('aria-pressed','false');
 hand.innerHTML=handIcon;
 hand.onclick=()=>{
  if(gestureTarget===i+1){stopCamera();return}
  openDevice(viewer);
  gestureTarget=i+1;anchor=null;syncDevices();
  if(gesture.getAttribute('aria-pressed')!=='true')gesture.click();
 };
 viewer.parentElement.append(hand);
 const expand=button(viewer.parentElement,'⛶',()=>openDevice(viewer));
 expand.className='device-expand';
 expand.title=tr('Expand','Agrandir','تكبير')+' · '+viewer.getAttribute('alt');
 expand.setAttribute('aria-label',expand.title);
 viewer.setAttribute('min-field-of-view','6deg');
 viewer.setAttribute('max-field-of-view','65deg');
 viewer.setAttribute('touch-action','none');
 viewer.addEventListener('keydown',e=>{
  if(!e.shiftKey||!e.key.startsWith('Arrow'))return;
  e.preventDefault();e.stopImmediatePropagation();
  adjust(viewer,'pan',e.key==='ArrowLeft'?-.04:e.key==='ArrowRight'?.04:0,e.key==='ArrowUp'?-.04:e.key==='ArrowDown'?.04:0);
 },true);
});
equipmentHand.onclick=()=>startHands(true);
gesture.onclick=()=>startHands(false);
async function startHands(equipment){
 signals.textContent='';
 recognition?.abort();
 const owner=equipment?equipmentHand:gesture;
 if(owner.getAttribute('aria-pressed')==='true'){stopCamera();return}
 if(equipment||gestureTarget===equipmentMode)stopCamera();
 if(equipment)gestureTarget=equipmentMode;
 equipmentStatus.textContent='';
 const token=++request;
 owner.setAttribute('aria-pressed','true');
 const activeLabel=equipment?equipmentLabel:gestureLabel;
 activeLabel.textContent=tr('Stop camera','Arrêter la caméra','إيقاف الكاميرا');
 report(tr('Allow camera access for local motion detection.','Autorisez la caméra pour détecter les mouvements localement.','اسمح بالكاميرا لرصد الحركة محلياً.'));
 try{
  const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false});
  if(token!==request){input.getTracks().forEach(t=>t.stop());return}
  stream=input;video.srcObject=input;await video.play();
  if(token!==request)return;
  stream.getVideoTracks()[0].onended=()=>{if(token===request)stopCamera()};
  report(tr('Loading hand tracking…','Chargement du suivi de la main…','تحميل تتبع اليد…'));
  if(!detector){
   const model=await loadHands();
   if(token!==request){model.close();return}
   detector=model;
  }
  report(guide);
  if(!gestureTarget)showCommands();
  timer=setInterval(analyze,70);
 }catch(err){if(token===request)console.warn(err);if(token===request)stopCamera(tr('Tracking unavailable. Use the mouse or keyboard.','Suivi indisponible. Utilisez la souris ou le clavier.','الكاميرا غير متاحة. استخدم الفأرة أو لوحة المفاتيح.'))}
};
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
let recognition;

const voiceHelp=tr('Say a concept, “zoom” or “reset”.','Dites le nom d’une notion, « zoom » ou « recentrer ».','قل اسم مفهوم أو «تقريب» أو «إعادة».');
const voiceError=tr('Offline voice recognition unavailable for this language.','Reconnaissance vocale locale indisponible dans cette langue.','التعرّف المحلي على الصوت غير متاح لهذه اللغة.');
speech.hidden=!Speech||!('processLocally' in Speech.prototype);
if(!speech.hidden&&Speech.available){
 Speech.available({langs:[tr('en-US','fr-FR','ar-SA')],processLocally:true}).then(state=>speech.hidden=state!=='available').catch(()=>{speech.hidden=true});
}
speech.onclick=()=>{
 if(stream||gestureTarget===equipmentMode||gesture.getAttribute('aria-pressed')==='true')stopCamera();
 if(recognition){recognition.abort();return}
 const mic=new Speech();mic.lang=tr('en-US','fr-FR','ar-SA');mic.processLocally=true;
 mic.onresult=e=>{
  const cmd=words(e.results[0][0].transcript);
  const index=graph.findIndex(n=>n.key.includes(cmd));
  if(index>=0)choose(index);
  else if(/recentrer|reset|اعادة/.test(cmd))reset();
  else if(/zoom|تقريب/.test(cmd))move(0,0,false,1.2);
  else{signals.textContent=voiceHelp;return}
  signals.textContent=e.results[0][0].transcript;
 };
 mic.onerror=()=>{if(!stream&&gesture.getAttribute("aria-pressed")!=="true")signals.textContent=voiceError};
 mic.onend=()=>{recognition=null;speech.setAttribute('aria-pressed','false')};
 try{mic.start();recognition=mic;speech.setAttribute('aria-pressed','true');signals.textContent=voiceHelp}catch{signals.textContent=voiceError}
};
function stopInputs(){if(stream||gestureTarget===equipmentMode||gesture.getAttribute('aria-pressed')==='true')stopCamera();recognition?.abort()}
window.addEventListener('pagehide',stopInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInputs()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')stopInputs()});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&gestureTarget!==equipmentMode)stopInputs()}).observe($('.cosmos'));
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&gestureTarget===equipmentMode)stopCamera()}).observe(equipmentStage);

// Guided exploration uses the same selection and links as manual navigation.
const tourSteps=[
 [0,'Imagine a museum where every visitor can see a label next to the same sculpture. How does it get there?','Imaginez un musée où chaque visiteur voit un cartel numérique près de la même sculpture. Comment le placer au bon endroit ?','تخيّل متحفاً يرى فيه كل زائر بطاقة رقمية بجوار المنحوتة نفسها. كيف نضعها في مكانها؟'],
 [1,'Your glasses add the artist’s name to your view of the sculpture. Look at the highlighted links to see what makes that possible.','Les lunettes ajoutent le nom de l’artiste à votre vue de la sculpture. Les liens lumineux montrent les technologies associées.','تضيف النظارات اسم الفنان إلى مشهد المنحوتة. تبيّن الخطوط المضيئة التقنيات المرتبطة.'],
 [49,'Walk around the sculpture. The device maps the room while estimating how it moves through it.','Vous contournez la sculpture. L’appareil repère des détails de la salle et estime son propre déplacement en construisant une carte.','تدور حول المنحوتة. يرصد الجهاز معالم القاعة ويقدّر حركته أثناء بناء الخريطة.'],
 [70,'An anchor holds the label beside the artwork as your viewpoint changes. Sharing it requires a common reference.','Une ancre maintient le cartel près de l’œuvre quand vous bougez. Pour le partager avec un autre visiteur, les appareils doivent retrouver un repère commun.','تثبت المرساة البطاقة قرب العمل عند تحركك. لمشاركتها يحتاج الجهازان إلى مرجع مشترك.'],
 [21,'A visitor passes between you and the label. Depth tells the renderer which part of the text to hide.','Un visiteur passe devant le cartel. La profondeur indique au moteur de rendu quelle partie du texte masquer.','يمر زائر أمام البطاقة. يحدد العمق أي جزء من النص يجب حجبه.'],
 [252,'To try hand tracking here, activate gesture control. Move with one index finger raised to rotate the galaxy. Arrow keys work without a camera.','Pour essayer le suivi des mains, activez le contrôle gestuel. Déplacez la main avec l’index levé pour tourner la galaxie. Les flèches fonctionnent sans caméra.','جرّب التحكم بالإيماءات. حرّك يدك مع رفع السبابة لتدوير المجرة. تعمل الأسهم دون كاميرا.']
];
const tourEl=document.createElement('div');tourEl.className='atlas-tour';tourEl.hidden=true;
top.after(tourEl);
const tourStart=button(top,tr('Guided tour','Visite guidée','جولة إرشادية'),()=>tourIndex<0?showTour(0):endTour());
tourStart.className='tour-start';controls.prepend(tourStart);
const selectFamily=document.createElement('select');
selectFamily.className='atlas-family';selectFamily.setAttribute('aria-label',tr('Filter topics','Filtrer les thèmes','تصفية المواضيع'));
filters.forEach((b,i)=>selectFamily.add(new Option(i?b.textContent:tr('All topics','Tous les thèmes','كل المواضيع'),i-1)));
selectFamily.value=String(filter);
selectFamily.onchange=()=>{endTour();applyFilter(+selectFamily.value)};
top.insertBefore(selectFamily,finder);
const explanation=document.createElement('p');explanation.setAttribute('aria-live','polite');tourEl.append(explanation);
const prev=button(tourEl,tr('Back','Précédent','السابق'),()=>showTour(tourIndex-1));
const next=button(tourEl,'',()=>tourIndex===tourSteps.length-1?endTour(true):showTour(tourIndex+1));
button(tourEl,'×',()=>endTour(true)).setAttribute('aria-label',tr('Close tour','Fermer la visite','إغلاق الجولة'));
function showTour(i){
 tourIndex=i;
 const row=tourSteps[i];
 applyFilter(-1);pick(row[0],true);
 tourEl.hidden=false;tourStart.setAttribute('aria-expanded','true');
 explanation.textContent=(i+1)+' / '+tourSteps.length+' · '+graph[row[0]].name+' — '+row[index+1];
 prev.disabled=!i;
 next.textContent=i===tourSteps.length-1?tr('Finish','Terminer','إنهاء'):tr('Next','Suivant','التالي');
 next.focus({preventScroll:true});
}
function endTour(focus=false){
 tourIndex=-1;tourEl.hidden=true;tourStart.setAttribute('aria-expanded','false');
 if(focus)tourStart.focus();
}
endTour();
panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&tourIndex>=0)endTour(true)});


// Track from the current view, including any manual pan and zoom.
const atlasHolo={
 controls,gesture,keyStrip,handStatus,stage,
 setTracking(recalibrate){
  resetHeadPose=recalibrate;
  if(recalibrate){clearHandCursor();hideTip()}
  keyStrip.hidden=!!recalibrate;
 },
 capture(){
  const p=points[selected];
  return {yaw,pitch,zoom,panX,panY,
   ax:p&&w?clamp(p.x/w-.5,-.45,.45):0,
   ay:p&&h?clamp(p.y/h-.49,-.44,.44):0};
 },
 update({origin,dx,dy,factor}){
  const next=clamp(origin.zoom*factor,.8,7),ratio=next/origin.zoom;
  yaw=origin.yaw+dx;pitch=origin.pitch+dy;zoom=next;
  panX=clamp(origin.ax+(origin.panX-origin.ax)*ratio,-next*.5,next*.5);
  panY=clamp(origin.ay+(origin.panY-origin.ay)*ratio,-next*.5,next*.5);
  dirty=true;
 }
};
import('./holo.js?v=equipment2').then(({installHolo})=>installHolo({atlasHolo,satellites,openDevice,studio,tools,stopInputs,syncDevices})).catch(e=>console.warn('Holo',e));
