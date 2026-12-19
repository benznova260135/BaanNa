function shelter(i) {
  if (!art.naturalWidth) return;
  let w = positions[i][2]*(1+.04*(s.buildLv[i]-1)),
    r = frames[i],
    h = (w * r[3]) / r[2];
  g.save();
  g.imageSmoothingQuality = "high";
  shade(w * 0.39);
  for(let level=2;level<=s.buildLv[i];level++)outsideWing(i,level,w,h);
  g.drawImage(art, ...r, -w / 2, 10 - h, w, h);
  if(i===6){
    g.translate(0,-h*.53);
    oval(0,0,15,12,"#6e3422");oval(0,-1,14,11,"#f8c27c");
    g.font="17px system-ui";g.textAlign="center";g.fillText("🐷",0,5);
  }
  g.restore();
}
function weed(x, y) {
  if (!s.nodes) return legacyWeed(x, y);
  const k = K(x, y);
  return s.nodes[k]?.t === -1 && owned(x, y) && !s.tiles[k] && !yards.has(k);
}
function legacyWeed(x, y) {
  let k = K(x, y);
  return (
    !s.cleared[k] &&
    !fixed(x, y) &&
    !yards.has(k) &&
    !s.tiles[k] &&
    !(x===8&&y===8) &&
    !(s.recover[k]>s.day) &&
    (hash(x+18,y-19)>.25 || !!s.hits[k]) &&
    // Never start a grass hit on a thinned legacy rock or tree tile.
    hash(x+221,y-132)<.32
  );
}
function grass(g,x,y,flowers=false) {
  const {shade,poly,oval}=drawingTools(g);
  let a = hash(x, y);
  shade(11);
  for (let i = -5; i <= 5; i++) {
    let d = i * 2.4,
      h = 7 + 15 * (0.5 + hash(x + i, y + 3));
    poly(
      i % 2 ? "#43611c" : "#6f942d",
      i,
      1,
      d * 0.72,
      -h * 0.81,
      d,
      -h,
      i + 3,
      1,
    );
    poly("#bfd459", i + 1, 0, d, -h, i + 2, -2);
    if (i % 4 === 0 && flowers) {
      oval(d, -h, 1.9, 1.6, "#fffae2");
      oval(d, -h, 0.8, 0.8, "#efad29");
    }
    if (a < -0.22 && i % 3 === 0) oval(d, -h, 1, 4, "#ded78a");
  }
}
function plant(p) {
  shade(14);
  if(p.wilted){poly("#805027",-12,-8,-3,-5,0,-17,3,-5,12,-9,4,1,-5,1);oval(0,-14,4,2,"#d5a15e");return}
  let ripe = p.age >= harvestDays(p),
    k = ripe ? 1 : 0.48 + 0.45*p.age/harvestDays(p);
  g.save();
  g.scale(k, k);
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(0, -5 - i * 5);
    g.scale(1 - i * 0.18, 1);
    for (let j of [-1, 1]) {
      g.save();
      g.scale(j, 1);
      poly("#234c23", 0, 0, 5, -5, 11, -4, 15, 2, 9, 0, 6, 3, 2, 2);
      poly("#55953b", 0, -1, 5, -6, 10, -5, 14, 0, 7, -3, 3, 0);
      poly("#8fbd55", 1, -2, 6, -6, 11, -4, 6, -4);
      g.restore();
    }
    ball(0, 1, 4, 4, "#78ac43", "#244b24");
    g.restore();
  }
  if (ripe)
    for (let j of [-1, 1]) {
      ball(
        j * 7,
        -6,
        4,
        5,
        ["#c2e853", "#ff7546", "#dfa1fe", "#aacc50", "#ffdc69"][p.id]||["#ffb65c","#b8db67","#ff8877"][crops[p.id][4]]||"#c3de78",
        ["#357121", "#921e12", "#71438c", "#356c1b", "#b47e17"][p.id]||"#70401b",
      );
      oval(j * 7, -11, 3, 1.5, "#325c20");
    }
  g.restore();
}
const tex = document.createElement("canvas");
tex.width = tex.height = 768;
function hash(x, y) {
  let a = Math.imul(x, 73939) ^ Math.imul(y, 193939);
  a = Math.imul(a ^ (a >>> 13), 1597334677);
  return (a >>> 0) / 4294967296 - 0.5;
}
function noise(x, y, n) {
  let a = Math.floor(x / n),
    b = Math.floor(y / n),
    u = x / n - a,
    v = y / n - b;
  return (
    (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) +
    (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v
  );
}
{
  let t = tex.getContext("2d"),
    img = t.createImageData(768, 768);
  for (let j = 0; j < 768; j++)
    for (let i = 0; i < 768; i++) {
      let x = i - 384,
        y = j - 384,
        a = x / 48 + y / 24,
        b = y / 24 - x / 48;
      let n = noise(i, j, 13),
        d = hash(i, j) * 12 + noise(i, j, 4) * 25 + n * 20;
      let e = Math.min(
        Math.hypot((a - 8) / 4.8, (b - 9) / 4.4),
        Math.hypot((a - 9) / 2.7, (b - 5) / 3.3),
        Math.hypot((a - 5) / 4, (b - 7) / 1.1),
      );
      let f = Math.min(
        1,
        Math.max(0, (1 - e + n * 0.45 + noise(i, j, 5) * 0.16) * 6 + 0.4),
      );
      let z = (j * 768 + i) * 4;
      img.data[z] = 65 + 134 * f + d;
      img.data[z + 1] = 170 + 8 * f + d;
      img.data[z + 2] = 53 + 52 * f + d;
      img.data[z + 3] = 255;
    }
  t.putImageData(img, 0, 0);
}
function landBase() {
  if(seasonGround())return;
  if(meadow.naturalWidth){
    const u=W/2-(camX-camY)*24,v=H/2-(camX+camY)*12;
    for(let x=u%444-444;x<W;x+=444)for(let y=v%444-444;y<H;y+=444)g.drawImage(meadow,x,y,444.4,444.4);
    box(0,0,W,H,"#15783633");return;
  }
  let u = Math.round(W / 2) - (camX - camY) * 24 - 384,
    v = Math.round(H / 2) - (camX + camY) * 12 - 384;
  for (let i = (u % 768) - 768; i < W; i += 768)
    for (let j = (v % 768) - 768; j < H; j += 768) g.drawImage(tex, i, j);
}
function banana(g) {
  const {shade,shape,oval}=drawingTools(g);
  shade(23);
  for (let i of [-1, 1, 0]) {
    g.save();
    g.translate(i * 13, 0);
    if (i) g.scale(0.62, 0.62);
    shape("M-6 0 Q-2 -23 -6 -42 L4 -43 Q2 -17 7 0Z", "#b4aa36", "#6a7725");
    for (let j = 0; j < 4; j++) oval(0, -6 - j * 8, 4, 1, "#e9d949");
    g.translate(0, -41);
    for (let j = 0; j < 7; j++) {
      g.save();
      g.rotate(0.91 * j);
      let leaf = g.createLinearGradient(0, -10, 2, 6);
      leaf.addColorStop(0, "#96b64a");
      leaf.addColorStop(0.5, "#549633");
      leaf.addColorStop(1, "#235a20");
      shape(
        "M0 0 Q23 -26 37 8 Q31 4 23 4 L19 0 L20 5 Q10 6 0 0Z",
        leaf,
        "#356224",
        0.65,
      );
      shape("M0 0 Q20 -13 34 5 Q21 -7 0 0", "#84ae42", null);
      g.restore();
    }
    for (let j = 0; j < 4; j++) {
      oval(j * 3 - 6, 9 + (j % 2) * 3, 2.6, 5, "#ac6521");
      oval(j * 3 - 6, 8 + (j % 2) * 3, 2, 4, "#ffe537");
    }
    g.restore();
  }
}
function hen() {
  shade(10);
  g.save();
  g.translate(0, Math.sin(last / 360));
  oval(-6, -9, 5, 5, "#d5ac7a");
  oval(0, -7, 9, 7, "#ad673e");
  ball(0, -8, 8, 6, "#ffffef", "#aa915f");
  ball(-3, -7, 5, 3, "#fffedd", "#b4a47b");
  oval(5, -17, 4, 3, "#dc3021");
  ball(5, -12, 6, 5, "#fffbea", "#cebe91");
  oval(7, -13, 1.4, 1.6, "#422323");
  poly("#f79516", 9, -12, 14, -10, 9, -9);
  g.restore();
}
function home() {
  g.save();
  g.translate(-12, 4);
  poly("#39301a65", -83, -11, 5, 27, 97, -17, 0, -59);
  for (let x of [-64, -32, 0, 32, 64]) {
    let y = -Math.abs(x) / 2;
    box(x - 3, y - 38, 7, 42, "#532f22");
    box(x - 2, y - 32, 2, 34, "#a56734");
    box(x - 4, y, 10, 5, "#988365");
  }
  for (let i of [1, -1]) {
    g.save();
    g.transform(i, -0.5, 0, 1, 0, 0);
    box(0, -74, 66, 55, "#4b241e");
    for (let j = 0; j < 11; j++) {
      box(j * 6, -69, 5, 44, i === 1 ? "#8c6437" : "#be914d");
      box(j * 6, -63, 1, 36, "#cfaa64");
    }
    box(0, -65, 65, 6, "#58271c");
    for (let l = 0; l < 170; l++)
      box(
        Math.floor((hash(l, i) + 0.5) * 64),
        -60 + Math.floor((hash(i, l) + 0.5) * 32),
        1,
        4,
        "#43241128",
      );
    box(0, -25, 70, 3, "#ffbb65");
    box(18, -51, 26, i === 1 ? 18 : 26, "#351e20");
    if (i === 1) {
      for (let j = 20; j < 44; j += 5) box(j, -51, 2, 18, "#c18043");
      box(15, -34, 33, 3, "#de8c45");
    } else {
      for (let j = 0; j < 6; j++) {
        box(17, -24 + j * 4, 29, 4, "#623323");
        box(17, -24 + j * 4, 29, 2, "#efad5d");
      }
      box(47, -47, 5, 10, "#ffba36");
    }
    g.restore();
  }
  poly("#6e3025", -80, -63, -41, -119, 37, -81, 3, -25);
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 12; i++) {
      let x = -40 - j * 5 + i * 6.6,
        y = -120 + j * 7 + i * 3.3;
      poly(
        (i + j) % 3 ? "#924631" : "#b36040",
        x,
        y,
        x + 7,
        y + 3,
        x + 2,
        y + 11,
        x - 5,
        y + 8,
      );
      poly("#e9996688", x, y, x + 7, y + 3, x + 6, y + 5, x - 1, y + 2);
    }
  poly("#56281d", 0, -25, 40, -83, 82, -65);
  poly("#ab5226", 9, -35, 40, -78, 72, -66);
  poly(
    "#ffb84d",
    -83,
    -72,
    -77,
    -65,
    0,
    -29,
    40,
    -88,
    80,
    -69,
    84,
    -77,
    82,
    -61,
    41,
    -80,
    1,
    -22,
    -81,
    -61,
  );
  poly("#f69f45", -45, -129, -38, -123, 42, -84, 46, -91, 43, -79, -42, -120);
  shape(
    "M-81 -65 Q-45 -38 0 -27 Q23 -63 40 -84 L82 -63 L86 -72 Q74 -70 40 -90 Q22 -68 -2 -34 Q-54 -48 -84 -74Z",
    "#bd813b",
    "#743928",
  );
  for (let x of [16, 35]) {
    oval(x, -12, 9, 12, "#82441f");
    oval(x - 2, -13, 6, 9, "#c47e3d");
    box(x - 8, -21, 16, 3, "#623329");
    box(x - 8, -13, 16, 2, "#ffd363");
  }
  g.restore();
}
function ground(x, y, n, p) {
  if (p?.kind === "pond") return drawPond(p, x, y);
  if (x === 2 || p?.kind === "ditch") {
    tile(x === 2 ? "#298f92" : "#87512d", 25);
    if (x === 2 || p.water) {
      if (x === 2) {
        poly("#227c86", -25, 0, -4, -10, 25, 0, 4, 10);
        poly("#3fb7ab", -22, 2, -6, -7, 22, -2, 6, 7);
      } else tile("#319da0", 20);
      if (x === 2) {
        poly("#42804b", -24, 0, 0, -12, 1, -9, -20, 2);
        poly("#42804b", 0, 12, 24, 0, 21, -1, -3, 10);
      }
      box(-8 + Math.round(Math.sin(last / 600 + y) * 4), 0, 8, 1, "#bbf1d2");
      if (y % 4 === 1) oval(3, 2, 4, 2, "#80b936");
    }
    if (p?.bridge) drawBridge();
    if (x === 2 && !river(x, y)) {
      tile("#733e20", 25);
      for (let j = 0; j < 5; j++) {
        let a = j * 5;
        poly(
          "#e69c4d",
          -24 + a,
          a / 2,
          -20 + a,
          2 + a / 2,
          4 + a,
          -10 + a / 2,
          a,
          -12 + a / 2,
        );
      }
    }
  }
}
function place(x, y) {
  let a = c.width / W,
    b = c.height / H;
  g.setTransform(a, 0, 0, b, a * x, b * y);
}



