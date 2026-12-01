// The drawing and its hit areas share the same coordinate system at every size.
export default function drawPlant(parentElement, onSelect) {
  const canvas = parentElement.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const buttons = [...parentElement.querySelectorAll("button[data-part]")];
  const W = 440, H = 350;
  const zones = [];
  let selected = null;
  let hover = null;

  function path(d, fill, stroke, width = 1, part, hitWidth = width) {
    const shape = new Path2D(d);
    const active = part && (part === selected || selected === "Whole plant");
    ctx.lineWidth = active ? width + 1.8 : width;
    if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
    if (stroke) { ctx.strokeStyle = active ? "#163f2d" : stroke; ctx.stroke(shape); }
    if (part) zones.push({ shape, part, solid: Boolean(fill), width: hitWidth });
  }

  function leaf(x, y, angle, length, breadth) {
    const rotate = angle * Math.PI / 180;
    function point(a, b) {
      const u = a * length, v = b * breadth;
      return (x + u * Math.cos(rotate) - v * Math.sin(rotate)) + " " +
             (y + u * Math.sin(rotate) + v * Math.cos(rotate));
    }
    const rim = [[0,0],[.15,-.35],[.23,-.28],[.33,-.70],[.42,-.50],[.55,-.78],
      [.60,-.52],[.75,-.50],[.79,-.32],[1,0],[.80,.22],[.75,.44],[.63,.41],
      [.56,.69],[.46,.52],[.38,.63],[.29,.40],[.19,.42],[.11,.20]];
    path("M" + rim.map(p => point(...p)).join(" L") + " Z",
         y < 130 ? "#7f9d5d" : "#547852", "#3b6046", 1.1, "Leaf");
    path("M" + point(.03,0) + " Q" + point(.55,.04) + " " + point(.96,0), null, "#c0cf97", 1);
    for (const t of [.25,.43,.62]) {
      for (const sign of [-1,1]) {
        path("M" + point(t,0) + " L" + point(t+.14,.43*sign), null, "#aec28e", .8);
      }
    }
  }

  function tomato(x, y, r, colour) {
    const fruit = new Path2D();
    fruit.ellipse(x,y,r,r*.92,-.1,0,2*Math.PI);
    ctx.fillStyle = colour; ctx.fill(fruit);
    const active = selected === "Fruit" || selected === "Whole plant";
    ctx.strokeStyle = active ? "#163f2d" : "#92513a"; ctx.lineWidth = active ? 3.4 : 1.3; ctx.stroke(fruit);
    zones.push({shape:fruit, part:"Fruit", solid:true, width:0});
    ctx.beginPath(); ctx.ellipse(x-r*.35,y-r*.19,r*.19,r*.09,-.75,0,2*Math.PI);
    ctx.fillStyle="#efac83"; ctx.fill();
    const top = y-r*.81;
    path(`M${x} ${top} l-11 -3 7 5 -5 4 10 -3 7 5 -3 -7 6 -2 -9 0 -2 -6Z`,
         "#48623c", null, 1, "Fruit");
  }

  function draw() {
    const scale = Math.max(1, window.devicePixelRatio || 1) * canvas.clientWidth / W;
    if (!scale) return;
    canvas.width = Math.round(W*scale); canvas.height = Math.round(H*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    zones.length = 0;
    ctx.fillStyle="#f0f4e9"; ctx.fillRect(0,0,W,H);
    ctx.fillStyle="#e6dfcd"; ctx.fillRect(0,247,W,H-247);
    path("M0 247 Q97 244 170 247 T320 247 T440 246", null,"#c2b99e",1);
    for (let i=0; i<155; i++) {
      const x=(i*79.9)%W, y=251+(i*34.1)%97;
      path(`M${x} ${y} l2 -.7`,null,"#c8bda9",.8);
    }
    const roots = [
      "M217 246 Q216 263 225 275 Q234 291 222 331",
      "M219 254 Q205 271 184 279 T150 311",
      "M220 260 Q237 271 257 276 T289 299",
      "M218 264 Q213 286 200 299 T190 326",
      "M225 280 Q244 290 245 308 T256 332",
      "M195 275 Q190 289 181 295 M180 283 Q165 283 156 292 M204 294 Q204 307 198 316",
      "M248 274 Q253 287 265 292 M275 287 Q286 286 296 293 M228 296 Q216 304 213 313",
      "M244 303 Q239 314 242 325 M169 293 Q158 296 154 302"
    ];
    roots.forEach((d,i) => path(d,null,"#946f4d",i===0?3.8:i<5?2.4:1.2,"Roots",13));
    const branches = [
      ["M217 249 C213 215 223 195 216 162 S211 92 228 46",6],
      ["M217 188 Q191 175 156 156 T119 145",3.6],
      ["M216 162 Q236 140 274 127 T305 112",3.4],
      ["M214 125 Q186 98 159 91",3],
      ["M218 92 Q243 81 260 62",2.7],
      ["M217 178 Q237 164 251 179 Q256 184 258 190 M249 178 Q271 165 278 181",2.7]
    ];
    branches.forEach(([d,w]) => path(d,null,"#557547",w,"Stem",15));
    [[122,146,193,45,14],[140,151,228,37,12],[153,155,158,40,12],
     [173,166,233,39,12],[184,171,159,32,11],[162,92,202,43,13],
     [177,99,245,37,12],[187,106,161,39,12],[300,115,-22,44,14],
     [285,123,-67,39,12],[272,128,22,44,13],[252,137,-67,35,11],
     [240,145,18,36,10],[255,70,-40,40,12],[238,81,-79,32,11],
     [226,51,-63,33,10],[223,68,-133,33,10]].forEach(args => leaf(...args));
    tomato(278,197,17,"#d9875e"); tomato(257,207,22,"#c9694b");
    const anchors = {Leaf:[166,91,121,69,87],Stem:[216,201,153,207,90],
      Fruit:[279,200,310,179,348],Roots:[243,288,300,300,345]};
    for (const [part, [x,y,elbow,endY,endX]] of Object.entries(anchors)) {
      const ink = selected===part || hover===part ? "#245941" : "#838b77";
      path(`M${x} ${y} L${elbow} ${endY} H${endX}`,null,ink,1.2);
      ctx.beginPath(); ctx.arc(x,y,3,0,2*Math.PI); ctx.fillStyle=ink; ctx.fill();
    }
  }

  function paint() {
    for (const button of buttons) button.setAttribute("aria-pressed",String(button.dataset.part === selected));
    draw();
  }
  function select(part) {
    if (!part || part === selected) return;
    selected = part; paint(); onSelect(part);
  }
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    const x=(event.clientX-rect.left)*W/rect.width, y=(event.clientY-rect.top)*H/rect.height;
    ctx.save(); ctx.resetTransform();
    let part = null;
    for (let i=zones.length-1; i>=0; i--) {
      const z=zones[i]; ctx.lineWidth=z.width;
      if ((z.solid && ctx.isPointInPath(z.shape,x,y)) || ctx.isPointInStroke(z.shape,x,y)) {
        part=z.part; break;
      }
    }
    ctx.restore(); return part;
  }
  for (const button of buttons) button.onclick = () => select(button.dataset.part);
  canvas.onclick = event => select(pick(event));
  canvas.onpointermove = event => {
    const part=pick(event); canvas.style.cursor=part?"pointer":"default";
    if (part!==hover) { hover=part; draw(); }
  };
  canvas.onpointerleave = () => { hover=null; draw(); };
  const observer=new ResizeObserver(draw); observer.observe(canvas);
  paint();
  return part => { selected=part; paint(); };
}
