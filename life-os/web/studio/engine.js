const muscles = [
    "",
    "Chest",
    "Shoulders",
    "Biceps",
    "Triceps",
    "Forearms",
    "Abs",
    "Obliques",
    "Traps",
    "Lats",
    "Serratus",
    "Glutes",
    "Quads",
    "Adductors",
    "Hamstrings",
    "Calves",
    "Shins",
    "Neck",
    "Upper back",
    "Hip flexors",
  ],
  { sin, cos, PI, min, max } = Math;
let angle = 0,
  zoom = 1,
  shift = 0,
  selected = 0,
  trained = [],
  widthFactor = 1,
  tint = 0,
  ready = false,
  spin = false,
  raf = 0,
  pan = 0;
const surface = document.createElement("canvas"),
  startTime = performance.now();
const gl = surface.getContext("webgl2", {
  antialias: true,
  alpha: true,
  powerPreference: "low-power",
  preserveDrawingBuffer: true,
});
const motion = [],
  groups = [],
  base = "/studio/";
const credit =
  '<a href="https://sketchfab.com/3d-models/male-full-body-ecorche-ab11ebff89224f03bd75efede1164cf6">Male Full Body Ecorche</a> · Diego Luján García · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · Adapted mesh, lighting, materials and grouping · via Objaverse';
function message(txt) {
  let e = panel.querySelector(".space");
  if (!e) return;
  let l = e.querySelector(".loading") || document.createElement("div");
  l.className = "loading";
  l.textContent = txt;
  e.append(l);
}
async function loadMesh() {
  if (!gl) throw Error("WebGL 2 required for this 3D preview");
  const p = gl.createProgram();
  function shader(k, s) {
    let h = gl.createShader(k);
    gl.shaderSource(h, "#version 300 es\nprecision highp float;\n" + s);
    gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  shader(
    gl.VERTEX_SHADER,
    `
 layout(location=0) in vec3 xyz;layout(location=1) in vec2 tag;layout(location=2) in vec3 norm;layout(location=3) in vec4 tang;layout(location=4) in vec2 uv;
 uniform vec4 pose;uniform vec3 offset;uniform int mark; uniform uint logs;uniform uint secondaryLogs;
 out vec3 N,T;out float ao,signT;out vec2 tex;flat out int id,state;
 void main(){
 float a=pose.x,b=pose.y;
 mat3 rot=mat3(a,0.,-b,0.,1.,0.,b,0.,a);
 vec3 pos=rot*(xyz/900.*vec3(offset.z,1.,offset.z));
 gl_Position=vec4((pos.xy-offset.xy)*pose.zw,-pos.z/40.,1.);
 N=rot*norm;T=rot*tang.xyz;signT=tang.w;tex=uv;ao=tag.y/255.;
 id=int(tag.x);if(id==21)id=10;if(id==20)id=0;state=id==0?0:id==mark?1:(logs & (1u<<id))!=0u?2:(secondaryLogs & (1u<<id))!=0u?3:0;
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
 in vec3 N,T;in float ao,signT;in vec2 tex;flat in int id,state;uniform sampler2D detail;uniform int pick;uniform vec3 accent;
 out vec4 frag;
 void main(){
 if(pick==1){frag=vec4(float(id)/255.,float(id*id%251)/255.,0.,1.);return;}
 vec3 n=normalize(N);
 if(abs(signT)>.5){
 vec3 t=normalize(T-n*dot(T,n)),bit=cross(n,t)*signT;
 vec3 map=texture(detail,tex).xyz*2.-1.;
 n=normalize(n+(.74*map.x*t+.74*map.y*bit));
 }
 if(!gl_FrontFacing)n=-n;
 vec3 l=normalize(vec3(-.58,.7,.83));
 float diffuse=max(0.,dot(n,l)),edge=pow(1.-clamp(n.z,0.,1.),3.);
 float spec=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),19.);
 float rim=pow(max(0.,dot(n,normalize(vec3(.9,.36,-.2)))),2.);
 vec3 base=state==1?accent:state==2?vec3(.07,.78,.7):state==3?vec3(.49,.40,.87):vec3(.78,.855,.965);
 vec3 c=base*(vec3(.31,.36,.46)+diffuse*.63+.12*max(0.,n.z))+vec3(.18,.19,.18)*spec+vec3(.38,.47,.64)*rim+.12*edge;
 c*=.42+.58*smoothstep(.015,1.,ao);
 frag=vec4(c,1.);
 }`,
  );
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  surface.U = Object.fromEntries(
    ["pose", "offset", "mark", "logs", "secondaryLogs", "pick", "accent"].map((n) => [
      n,
      gl.getUniformLocation(p, n),
    ]),
  );
  async function readModel(arr, path) {
    const res = await fetch(base + path);
    let buf = await new Response(
      res.body.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
    let dv = new DataView(buf),
      images = [];
    for (let k = 0; k < buf.byteLength;) {
      let i = dv.getUint32(k, true),
        count = dv.getUint32(k + 4, true),
        faces = dv.getUint32(k + 8, true);
      k += 12;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      function upload(target, size) {
        gl.bindBuffer(target, gl.createBuffer());
        gl.bufferData(target, new Uint8Array(buf, k, size), gl.STATIC_DRAW);
        k += size;
      }
      upload(gl.ARRAY_BUFFER, count * 20);
      upload(gl.ELEMENT_ARRAY_BUFFER, faces * 6);
      [
        [3, gl.SHORT, false, 0],
        [2, gl.UNSIGNED_BYTE, false, 6],
        [3, gl.BYTE, true, 8],
        [4, gl.BYTE, true, 12],
        [2, gl.UNSIGNED_SHORT, true, 16],
      ].forEach(([n, t, b, o], j) => {
        gl.enableVertexAttribArray(j);
        gl.vertexAttribPointer(j, n, t, b, 20, o);
      });
      let map = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([128, 128, 255, 255]),
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      arr.push({ i, vao, map, faces });
      if (arr === groups && i !== 4 && i !== 13)
        images.push(
          (async () => {
            let img = await createImageBitmap(
              await (await fetch(base + i + ".webp")).blob(),
              { colorSpaceConversion: "none" },
            );
            gl.bindTexture(gl.TEXTURE_2D, map);
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RG8,
              gl.RG,
              gl.UNSIGNED_BYTE,
              img,
            );
            img.close();
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(
              gl.TEXTURE_2D,
              gl.TEXTURE_MIN_FILTER,
              gl.LINEAR_MIPMAP_LINEAR,
            );
          })(),
        );
    }
    await Promise.all(images);
  }
  gl.enable(gl.DEPTH_TEST);
  await readModel(groups, "form.bin");
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  if (
    info &&
    /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  )
    await readModel(motion, "motion.bin").catch(() => (motion.length = 0));
  if (gl.getError()) throw Error("Texture upload failed");
  ready = true;
  panel.querySelectorAll(".loading").forEach((x) => x.remove());
  draw();
  window.loadedMs = performance.now() - startTime;
}
function draw(pick = false) {
  if (!ready || !surface.isConnected || !surface.clientWidth) return;
  let U = surface.U,
    dpr = min(2, window.devicePixelRatio || 1.5),
    w = Math.round(surface.clientWidth * dpr),
    h = Math.round(surface.clientHeight * dpr);
  if (surface.width !== w || surface.height !== h) {
    surface.width = w;
    surface.height = h;
  }
  gl.viewport(0, 0, w, h);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  let sz = min(h / 70, w / 29) * zoom;
  surface.scale = sz / dpr;
  gl.uniform4f(U.pose, cos(angle), sin(angle), (sz * 2) / w, (sz * 2) / h);
  gl.uniform3f(U.offset, pan, shift, 1);
  gl.uniform1i(U.pick, pick === true ? 1 : 0);
  gl.uniform1i(U.mark, selected);
  gl.uniform1ui(
    U.logs,
    trained.reduce((a, b) => a | (1 << b), 0),
  );
  gl.uniform1ui(U.secondaryLogs,secondaryGroups.reduce((mask,id)=>mask|(1<<id),0));
  gl.uniform3fv(
    U.accent,
    [
      [0.16, 0.43, 1],
      [0.5, 0.26, 1],
      [0.02, 0.8, 0.73],
    ][tint],
  );
  for (let g of pick === "moving" && motion.length ? motion : groups) {
    gl.bindVertexArray(g.vao);
    gl.bindTexture(gl.TEXTURE_2D, g.map);
    gl.drawElements(gl.TRIANGLES, g.faces * 3, gl.UNSIGNED_SHORT, 0);
  }
}
function hit(x, y) {
  let r = surface.getBoundingClientRect(),
    px = new Uint8Array(4);
  draw(true);
  gl.readPixels(
    floorX(((x - r.left) * surface.width) / r.width),
    floorX(((r.bottom - y) * surface.height) / r.height),
    1,
    1,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    px,
  );
  return px[1] === (px[0] * px[0]) % 251 && px[0] < muscles.length ? px[0] : 0;
}
const floorX = Math.floor;
let loadPromise;
function bind() {
  let el = panel.querySelector("canvas");
  if (el !== surface) el.replaceWith(surface);
  surface.setAttribute(
    "aria-label",
    "3D muscle map by Diego Luján García. Drag horizontally to rotate. Tap to select.",
  );
  if (!ready) message("Loading anatomical model…");
  if (!loadPromise)
    loadPromise = loadMesh().catch((e) => {
      message(e.message);
      console.error(e);
    });
  let down = false,
    x,
    y,
    initial,
    dy,
    dx,
    frame;
  surface.onpointerdown = (e) => {
    stop();
    down = true;
    surface.setPointerCapture(e.pointerId);
    x = e.clientX;
    y = e.clientY;
    initial = angle;
    dy = shift;
    dx = pan;
  };
  surface.onpointercancel = () => {
    cancelAnimationFrame(frame);
    down = false;
    draw();
  };
  surface.onpointermove = (e) => {
    if (!down || !ready) return;
    let px = e.clientX - x,
      py = e.clientY - y;
    if (e.shiftKey && zoom > 1)
      pan = max(-12, min(12, dx - px / surface.scale));
    else angle = initial + px * 0.012;
    if (zoom > 1) shift = max(-32, min(32, dy + py / surface.scale));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => draw("moving"));
  };
  surface.onpointerup = (e) => {
    if (!down || !ready) return;
    cancelAnimationFrame(frame);
    down = false;
    choose(
      Math.hypot(e.clientX - x, e.clientY - y) < 5
        ? hit(e.clientX, e.clientY)
        : selected,
    );
  };
}
function stop() {
  if (spin) draw();
  spin = false;
  cancelAnimationFrame(raf);
  document.querySelector("#spin")?.setAttribute("aria-pressed", "false");
}
function auto() {
  if (spin) {
    stop();
    return;
  }
  spin = true;
  document.querySelector("#spin")?.setAttribute("aria-pressed", "true");
  let t = performance.now();
  function tick(now) {
    if (!spin) return;
    angle += (now - t) * 0.00055;
    t = now;
    draw("moving");
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
}
function turn(t) {
  stop();
  angle += t;
  choose(selected);
}
function face(i) {
  stop();
  zoom = 1;
  pan = shift = 0;
  angle = i * PI;
  choose(selected);
}
function reset() {
  stop();
  angle = 0;
  zoom = 1;
  shift = pan = 0;
  draw();
}
function scale(f) {
  zoom = min(4, max(1, zoom * f));
  if (zoom === 1) shift = pan = 0;
  else if (!shift) shift = 14;
  draw();
}
function upper() {
  zoom = 2.04;
  shift = 17.3;
  pan = 0;
  draw();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
let panel, onInspect;
function choose(i) {
  selected = i;
  draw();
  onInspect(i, angle);
}
let secondaryGroups=[];
export function display(root, groups, listener, secondary=[]) {
  secondaryGroups=secondary;
  panel = root;
  trained = groups;
  onInspect = listener;
  bind();
  if (ready) panel.querySelector(".loading")?.remove();
  choose(0);
  return {
    face,
    turn,
    scale,
    reset: () => {
      reset();
      choose(0);
    },
    draw,
    credit,
    upper,
    choose,
  };
}
