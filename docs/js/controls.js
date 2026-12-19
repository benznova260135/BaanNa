let cameraZoom=1;
try{
  const saved=Number(localStorage.baanNaZoom);
  if(saved>=.65&&saved<=2)cameraZoom=saved;
}catch{}
function setZoom(value){
  if(planning||panel.open||help.open)return;
  if(room>=0)return zoomRoom(value);
  cameraZoom=Math.min(2,Math.max(.65,value));
  focusTile=null;
  resize();
  try{localStorage.baanNaZoom=String(cameraZoom)}catch{}
}
function adjustZoom(direction){
  setZoom(Math.round((room>=0?roomView.zoom+direction*.25:cameraZoom+direction*.1)*100)/100);
}
c.addEventListener("wheel",e=>{
  if(planning||e.ctrlKey||e.metaKey||!e.deltaY)return;
  e.preventDefault();
  const delta=Math.min(.12,Math.abs(e.deltaY)*(e.deltaMode ? .04 : .0012));
  setZoom((room>=0?roomView.zoom:cameraZoom)*Math.exp(-Math.sign(e.deltaY)*delta));
},{passive:false});
function resize() {
  const shortSide=Math.min(innerWidth,innerHeight);
  const base=shortSide<=520 || innerWidth<innerHeight
    ? Math.min(1.8,Math.max(1.08,shortSide/305))
    : Math.min(2.6,Math.max(1.35,Math.min(innerWidth/760,innerHeight/565)));
  scale = cameraZoom===null
    ? Math.max(.56, Math.min(3.8, innerWidth/680, innerHeight/530))
    : base*cameraZoom;
  if(cameraZoom!==null&&!document.body.classList.contains("inside"))$("zoomLevel").textContent=Math.round(cameraZoom*100)+"%";
  W = innerWidth / scale;
  H = innerHeight / scale;
  let ratio = Math.min(
    devicePixelRatio || 1,
    2,
    Math.sqrt(4100000 / (innerWidth * innerHeight)),
  );
  if(c.width===Math.round(innerWidth*ratio)&&c.height===Math.round(innerHeight*ratio))return;
  c.width = Math.round(innerWidth * ratio);
  c.height = Math.round(innerHeight * ratio);
}
onresize = resize;
resize();
onkeydown = (e) => {
  if(panel.open||help.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(planning)return planKey(e);
  if(["+","=","-","0"].includes(e.key)){
    e.preventDefault();
    return e.key==="0"?setZoom(1):adjustZoom(e.key==="-"?-1:1);
  }
  if(room<0 && ["Space","KeyE","KeyI"].includes(e.code)){
    e.preventDefault();
    if(!e.repeat) e.code==="KeyI"?equipment():canCharge()?holdUse(frontTile(),undefined,undefined,performance.now()):useHand();
    return;
  }
  const digit=e.code.match(/^(?:Digit|Numpad)([1-9])$/);
  if(room<0 && digit){e.preventDefault();if(!e.repeat)runSlot(s.shortcuts[+digit[1]-1]);return;}
  if(/^Key[WASD]$/.test(e.code)){keys[e.code.slice(-1).toLowerCase()]=1;return;}
  if (room >= 0 && e.key === "Escape") return leave();
  keys[e.key.toLowerCase()] = 1;
};
onkeyup = (e) => {delete keys[e.key.toLowerCase()];if(/^Key[WASD]$/.test(e.code))delete keys[e.code.slice(-1).toLowerCase()]};
onblur = () => (keys = {});
document.onvisibilitychange = () => {
  last = 0;
};
