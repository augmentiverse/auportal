// A single video frame is processed at a time. Only three landmarks leave this worker.
let detector;
self.onmessage=async({data})=>{
 const {frame,time}=data;
 try{
  if(!frame){
   const {FaceLandmarker,FilesetResolver}=await import('/assets/hands/vision_bundle.mjs');
   const files=await FilesetResolver.forVisionTasks('/assets/hands/wasm');
   detector=await FaceLandmarker.createFromOptions(files,data.options);
   self.postMessage({ready:true});
   return;
  }
  const face=detector.detectForVideo(frame,time).faceLandmarks[0];
  self.postMessage({time,points:face?[face[1],face[33],face[263]]:null});
 }catch{self.postMessage({error:true})}
 finally{frame?.close()}
};
