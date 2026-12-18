// Time to impact and recovery differ by implement, in milliseconds.
const workTiming={1:650,2:910,3:740,4:830,8:480,9:710,10:680,11:760,12:600};
function toolPose(t,p,heading){
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const wind=ease(p/.29)-ease((p-.29)/.29);
 const strike=ease((p-.29)/.29)-ease((p-.66)/.34);
 const pour=ease(p/.27)-ease((p-.74)/.26);
 const reach=Math.sin(Math.PI*p);
 let arm=-.74,angle=0,bend=0;
 switch(t){
 case 1: arm-=.67*reach;angle=.12+1.86*pour+.14*Math.sin(p*24)*reach;bend=.15*reach;break;
 case 2: arm-=.54*pour;angle=.08+.92*pour;bend=.24*pour;break;
 case 3: arm-=.23*wind+.52*strike;angle=.12*reach;bend=.44*strike;break;
 case 4: arm-=.92*wind+.23*strike;angle=1.34-.67*wind+1.15*strike;bend=.4*strike;break;
 case 8: arm-=.73*wind+.17*strike;angle=.98-.25*wind+1.08*strike;bend=.36*strike;break;
 case 9: arm-=1.12*wind+.16*strike;angle=1.04-.48*wind+1.19*strike;bend=.42*strike;break;
 case 10:arm-=1.45*wind+.31*strike;angle=1.03-.57*wind+1.13*strike;bend=.38*strike;break;
 case 11:arm-=1.52*wind+.24*strike;angle=1.09-.55*wind+1.08*strike;bend=.45*strike;break;
 case 12:arm-=.61*wind+.18*strike;angle=1.41-.55*wind+1.26*strike;bend=.36*strike;break;
 }
 // In the three-quarter view the near shoulder sits below the cheek.
 if(heading===1&&t>=4){
   arm+=Math.max(0,-arm-1.52)*.88;
   angle+=.18*wind;
 }
 return {arm,angle,bend};
}
function drawImplement(g,t,pose,length,preview){
 const spec=implementsById[t];
 if(!spec)return;
 // Parent transform already mirrors the farmer. Rotate around the palm
 // and keep the toolbar's display tilt out of the world pose.
 g.save();
 g.translate(0,length);
 g.rotate(pose.angle-pose.arm-pose.bend);
 g.scale(spec.scale,spec.scale);
 g.translate(-spec.grip[0],-spec.grip[1]);
 g.drawImage(toolArt(t),-20,-20,40,40);
 if(!preview && spec.tip && action && action.t===t){
   const pt=g.getTransform().transformPoint(new DOMPoint(...spec.tip));
   action.origin=[pt.x*W/c.width-W/2,pt.y*H/c.height-H/2];
   if(!action.source || performance.now()<action.hit)action.source=[action.origin[0]+(camX-camY)*24,action.origin[1]+(camX+camY)*12];
 }
 g.restore();
}
