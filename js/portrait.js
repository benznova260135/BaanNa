const animalBounds=new WeakMap();
const meadow=new Image();meadow.src="assets/meadow.webp";
function petScale(p,i){
 return [36,73,69,45,41,0,57][i]*[.8,.89,1,1][age(p,i)];
}
function paving(n){
 tile("#82543a",24.4);
 tile("#eab875",23);
 for(const j of [-1,1]){
   poly("#ffdd9e",0,-10,j*20,0,0,10,j*1.4,0);
   poly(j===1?"#cc925a":"#dba46c",0,-8,j*18,0,0,9,j*1.4,0);
 }
 for(let i=0;i<6;i++)oval((n+i*7)%21-10,(n+i*5)%9-4,1.4,.65,"#81513766");
}
