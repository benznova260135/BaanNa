s.hits??={};
deferRegrowth();
function wildLevel(x,y,type){
  if(type===4)return 1;
  if(type===1||type===3)return 3;
  const roll=hash(x+75,y-47)+.5;
  return type===-1?1+Math.floor(roll*3):2+Math.floor(roll*2);
}
function strikeNode(key,type,name){
  const [x,y]=key.split(",").map(Number);
  const total=wildLevel(x,y,type);
  const count=(s.hits[key]||0)+1;
  s.energy--;
  if(count>=total){
    delete s.hits[key];
    return true;
  }
  s.hits[key]=count;
  say(name+" ระดับ "+total+" • อีก "+(total-count)+" ครั้ง");
  return false;
}
// A small, fixed set of transparent sprites shared by all map tiles.
// Preserve world scale and hit feedback independently of the cached art.
const wildSprites=new Map();
function wildSprite(type,variant,dense){
  const key=type+":"+variant+":"+dense;
  if(wildSprites.has(key))return wildSprites.get(key);
  const r=type===6?42:type===0?34:26;
  const h=type===6?84:type===0?76:44;
  const canvas=layer(r*6,(h+11)*3);
  const ctx=canvas.getContext("2d");
  ctx.scale(3,3);ctx.translate(r,h);
  if(type===-1){
    if(dense)for(const side of [-1,1]){
      ctx.save();ctx.translate(side*6,1);ctx.rotate(side*.37);ctx.scale(.72,.86);
      grass(ctx,variant+side,17);ctx.restore();
    }
    grass(ctx,variant,17,variant===2||variant===5);
  }else if(type===6)banana(ctx);
  else drawResource(ctx,type,variant);
  const sprite={canvas,r,h};
  wildSprites.set(key,sprite);
  return sprite;
}
function drawWild(x,y,type){
  const level=wildLevel(x,y,type),done=s.hits[K(x,y)]||0;
  const factor=.63+level*.2-done*.1;
  const kind=type===0&&tree(x,y)?6:type;
  const variant=Math.floor((hash(x-43,y+53)+.5)*(kind===-1?8:kind===0?3:kind===2||kind===3?2:1));
  const {canvas,r,h}=wildSprite(kind,variant,kind===-1&&level>1);
  const needed=type===-1?8:resources[type]?.[2];
  if(tool===needed)toolHits.push({tool,x,y,u:W/2+(x-y-camX+camY)*24,v:H/2+(x+y-camX-camY)*12,r:r*factor*.8,h:h*factor});
  g.drawImage(canvas,-r*factor,-h*factor,2*r*factor,(h+11)*factor);
  if(done){
    const yOffset=-[25,70,16,21,34,18,38,80][kind+1]*factor-4;
    for(let i=0;i<level;i++){
      const u=(i-(level-1)/2)*7;
      oval(u,yOffset,3.4,3.4,"#412918");
      oval(u,yOffset,2.4,2.4,i<done?"#896145":"#ffe184");
    }
  }
}
