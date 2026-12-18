// Artwork coordinates are shared by the toolbar, palm and effect emitters.
// Only the toolbar rotates the artwork into a diagonal display pose.
const implementsById={
  1:{grip:[-7,4],tip:[0,-12],scale:2.55},
  2:{grip:[-13,-1],tip:[16,-8],scale:2.72},
  3:{grip:[0,-11],tip:[0,1],scale:2.78},
  4:{grip:[0,9],scale:3.75,tilt:.55},
  8:{grip:[0,8],scale:3.55,tilt:.22},
  9:{grip:[0,9],scale:4,tilt:.45},
  10:{grip:[0,9],scale:4.05,tilt:.34},
  11:{grip:[0,9],scale:4,tilt:.43},
  12:{grip:[0,9],scale:3.8,tilt:.38}
};
const crafted=new Map();
function toolArt(t){
 const fine=(s.levels[t]||1)>1,key=t+":"+fine;
 if(!crafted.has(key)){
   const sheet=document.createElement("canvas");sheet.width=sheet.height=240;
   const b=sheet.getContext("2d");b.translate(120,120);b.scale(6,6);
   paintTool(b,t,fine);crafted.set(key,sheet);
 }
 return crafted.get(key);
}
function icon(ctx,t){
 const spec=implementsById[t];
 if(!spec)return;
 ctx.save();
 ctx.rotate(spec.tilt||0);
 const r=t===2||t===4?18:20;
 ctx.drawImage(toolArt(t),-r,-r,r*2,r*2);
 ctx.restore();
}
function paintTool(b,t,fine){
 b.lineJoin=b.lineCap="round";
 const rim="#502e20",gold="#ffce69",cream="#fff5bd";
 function band(x,y,u,v,...colors){
   const l=b.createLinearGradient(x,y,u,v);
   colors.forEach((c,n)=>l.addColorStop(n/(colors.length-1),c));return l;
 }
 function draw(d,fill,stroke=rim,w=1.15){
   const path=new Path2D(d);
   if(fill){b.fillStyle=fill;b.fill(path)}
   if(stroke){b.lineWidth=w;b.strokeStyle=stroke;b.stroke(path)}
 }
 const line=(d,color,w=.75)=>draw(d,null,color,w);
 const brass=band(-4,0,4,0,"#8e471c","#ffdb78","#e7a035","#a9571e");
 const steel=band(0,-16,3,-3,"#f4fffe","#b1d5dc","#658397","#344856");
 const edge=band(4,-13,11,-6,"#f6ffff","#95b7c8","#ebfbff");
 const ink="#263447",wrap=fine?"#0c7068":"#92362c";
 const piping=fine?"#ffe9a2":"#ffb060";
 function loop(path){
   line(path,rim,3.5);line(path,"#d99437",2);line(path,cream,.55);
 }
 function stud(x,y){
   b.beginPath();b.arc(x,y,.95,0,Math.PI*2);b.fillStyle=gold;b.fill();
   b.strokeStyle=rim;b.lineWidth=.45;b.stroke();
 }
 if(t>=4){
   // The shaft always runs along local -Y. The blade faces the swing (+X).
   const end=t===8?-5:-10;
   draw("M-1.8 14L-1.45 "+end+"H1.45L1.8 14Q0 16 -1.8 14Z",band(-1.7,0,1.7,0,"#89421d","#f4b75b","#ad602b"));
   line("M-.55 4Q.35 0 -.65 -4","#ffe499",.45);
   draw("M-2 5H2V13H-2Z",wrap,rim,.75);
   for(let y=7;y<=13;y+=2)line("M-1.6 "+y+"l3.2 -1.25",piping,.66);
   draw("M-2.1 12.7H2.1V14.5H-2.1Z",brass,rim,.6);
   if(t===4){
     draw("M-7 -6Q-8 -13 0 -17Q8 -13 7 -6Q0 -4 -7 -6Z",steel,ink);
     draw("M-7 -7Q-7 -14 0 -17Q7 -14 7 -7Q3 -13 0 -14Q-4 -12 -7 -7Z",edge,ink,.6);
     line("M0 -13V-6","#effaff",1.15);
   }
   if(t===8){
     draw("M-2 -3C-6 -15 9 -20 14 -5C9 -10 2 -11 2 -3Z",steel,ink);
     draw("M0 -4Q3 -16 14 -5Q3 -11 2 -3Z",edge,ink,.5);
     line("M-1 -9Q2 -14 7 -12","#e9f6fa",.85);
   }
   if(t===9){
     draw("M-3 -12H4L13 -8L10 1L4 -1L4 -7H-3Z",steel,ink);
     draw("M4 -4L11 -2L10 1L4 -1Z",edge,ink,.65);
     line("M4 -10L9 -8L7 -5","#d8f7ff",.9);
   }
   if(t===10){
     draw("M-4 -13L2 -12Q6 -11 10 -16Q15 -10 11 -3Q6 -7 2 -7H-4Z",fine?brass:steel,ink);
     draw("M8 -14Q11 -10 9 -5L11 -3Q15 -10 10 -16Z",edge,ink,.65);
     line("M3 -10L7 -11",cream,.7);
   }
   if(t===11){
     draw("M-8 -13L-5 -14H7L10 -12V-6L7 -4H-6L-8 -6Z",steel,ink);
     draw("M-9 -14H-6V-4H-9Z M7 -14H10V-4H7Z",edge,ink,.8);
     line("M-5 -12H6","#eefcff",1.1);
     draw("M-2.4 -14H2.4V-4H-2.4Z",fine?brass:wrap,rim,.75);
   }
   if(t===12){
     draw("M-11 -13H11V-10L8 -8H-8L-11 -10Z",steel,ink);
     draw("M-10 -14H10V-12H-10Z",edge,ink,.75);
     draw("M-7 -9L-2 -6H2L7 -9Z",brass);
     line("M-7 -11H7",cream,.55);
   }
   const y=t===8?-5:t===4?-8:t===12?-8:-10;
   draw("M-2.1 "+y+"h4.2v5h-4.2Z",fine?brass:wrap,rim,.75);
   line("M-2 "+(y+4)+"h4",gold,1.2);stud(0,y+1.6);
 }else if(t===2){
   const enamel=band(-10,0,7,0,"#125662","#55ccbb","#25958a","#0b4d59");
   loop("M-8 6C-15 6 -15 -8 -8 -7");
   loop("M-7 -6C-8 -15 4 -16 4 -6");
   draw("M2 2Q8 1 14 -8L16 -6L7 8H3Z",enamel);
   line("M6 3L13 -5","#bbffde",.85);
   draw("M11 -9L15 -11L18 -5L14 -4Z",brass);
   line("M15 -10L17 -6",cream,1.1);
   draw("M-10 -6Q-1 -9 6 -6L7 8Q-1 12 -11 8Z",enamel);
   draw("M-10 -6Q-1 -9 6 -6Q-1 -3 -10 -6Z","#173e48",gold,.9);
   line("M-10 7Q-2 10 6 7",gold,1.2);
   line("M-8 -3V5","#adffe6",.8);
   draw("M-2 -3C-9 4 -2 8 1 4Q3 2 -2 -3Z","#cbf9eb","#165965",.65);
   line("M-4 2Q-4 4 -2 4","#55b2bc",1);
 }else if(t===3){
   loop("M-10 0C-10 -15 10 -15 10 0");
   line("M-3 -11Q0 -12 3 -11",wrap,2.6);
   draw("M-13 -1L-9 10Q0 13 9 10L13 -1Z",band(0,-2,0,12,"#935026","#ffd07b","#bc6827"));
   for(let x=-9;x<=9;x+=3)line("M"+x+" 0l"+(-x*.26)+" 10","#854222",.9);
   for(let y=2;y<=8;y+=3)line("M-10 "+y+"q10 3 20 0","#ffe5a0",1);
   draw("M-13 -1Q0 -6 13 -1Q0 4 -13 -1Z","#6b351b",rim,1.8);
   line("M-13 -1Q0 4 13 -1",gold,1.45);
   for(const x of [-10,10])stud(x,0);
 }else{
   draw("M-9 -12L9 -12L11 12Q0 14 -11 12Z",band(-10,0,10,0,"#bd7436","#fff0bf","#e9ae55"));
   draw("M-10 -13H10V-7H-10Z",wrap);line("M-8 -10H8M-8 10H8",cream);
   draw("M0 8Q-1 2 -7 1Q-1 -2 0 3Q2 -4 7 -4Q7 2 1 4L1 8Z","#62a341","#385d29",.85);
   line("M1 3L5 -1","#e0f597");
 }
}
