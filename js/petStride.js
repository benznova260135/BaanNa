// Cat poses in the atlas are seated. Use the original fur, collar and paws
// as separate layers for the three views where the flank is visible.
// Paths are local to the 280px source cell.
const catParts=new Map();
function catPart(name){
  if(catParts.has(name))return catParts.get(name);
  const paths={
    head1:"M55 0H230V148L189 153Q193 192 162 184L154 166L103 156L58 128Z",
    head2:"M98 0H268V188H204L198 169Q150 172 125 151L99 134Z",
    head3:"M106 0H270V171H213L201 146Q169 131 136 133L106 105Z",
    tail:"M12 110H97L72 180L72 224H12Z",
    body:"M73 191Q89 156 131 152Q160 173 203 171Q219 212 171 227Q128 241 90 224Q65 216 73 191Z",
    back:"M85 167Q119 122 194 146Q225 178 190 204Q148 231 103 203Q84 191 85 167Z",
    thigh:"M72 205C83 157 142 185 129 220C116 248 66 250 72 205Z",
    leg:"M144 195C141 171 190 170 189 200L184 242Q204 264 173 263Q152 264 154 247Z"
  };
  const part=layer(280,280),ctx=part.getContext("2d");
  ctx.clip(new Path2D(paths[name]));
  if(name==="head1")ctx.drawImage(atlas,-1120,-540);
  else ctx.drawImage(views,-1120,name==="head3"||name==="back"?-280:0);
  catParts.set(name,part);
  return part;
}
function strideCat(p,j,d,size,phase,mix,time){
  const scale=size/280*[.65,.82,1,1][j];
  const depth=2-d, span=depth?38:54;
  const back=-88+mix*3*Math.cos(2*phase)+1.2*Math.sin(time*3);
  const neck=back-30+depth*13+(depth<0?8:0);
  function part(name,x,y,ax,ay,sx=1,sy=1,angle=0){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(sx,sy);
    g.drawImage(catPart(name),-ax,-ay);g.restore();
  }
  function legs(near){
    for(const end of (depth<0?[1,-1]:[-1,1])){
      const a=phase+(near<0?Math.PI:0)+(end>0?Math.PI+.55:0);
      const reach=Math.sin(a)*mix,lift=Math.max(0,Math.cos(a))*mix;
      const x=end*span+near*(depth?20:-9);
      const y=back+end*depth*16+near*8;
      const dx=reach*(depth?14:21),dy=-8+end*depth*16+near*8+depth*reach*10-lift*14-y;
      part("leg",x,y,166,186,.94,Math.hypot(dx,dy)/76,-Math.atan2(dx,dy));
      if(end<0)part("thigh",x,y,100,198,1,1,-dx*.009);
    }
  }
  function tail(){
    part("tail",-span-8,back-depth*16,71,204,1,1,.16*Math.sin(time*4));
  }
  function head(){
    part("head"+d,span,neck,d===1?149:169,d===3?134:160,1,1,.024*mix*Math.sin(phase));
  }
  g.save();g.scale(scale,scale);
  if(depth<0)head();else tail();
  legs(-1);
  if(depth<0)part("back",0,back,146,174,1.24,1.1,-.17);
  else part("body",0,back,140,193,depth?1.17:1.32,1.1,depth*.31);
  legs(1);
  if(depth<0)tail();else head();
  g.restore();
  movement(p).clipPoint=[span*scale,neck*scale];
}
