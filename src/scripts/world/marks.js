/* "Marks": every flat graphic on the werkblad (strokes, rounded outlines, fills, pills, dots)
   is a quad rendered with a rounded-rect signed distance field. One merged geometry per layer = one draw call.
   Each mark has an `order` (0..1); the layer's uDraw uniform wipes marks in left-to-right, one after another,
   which reads as lines being drawn on the table. */
import * as THREE from "three";

const vert = /* glsl */ `
attribute vec2 aUv; attribute vec2 aSize; attribute float aRad; attribute float aStroke; attribute float aOrder; attribute vec4 aColor;
varying vec2 vUv; varying vec2 vSize; varying float vRad; varying float vStroke; varying float vOrder; varying vec4 vColor;
#include <fog_pars_vertex>
void main(){
  vUv = aUv; vSize = aSize; vRad = aRad; vStroke = aStroke; vOrder = aOrder; vColor = aColor;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const frag = /* glsl */ `
uniform float uDraw; uniform float uSpan; uniform float uOpacity;
varying vec2 vUv; varying vec2 vSize; varying float vRad; varying float vStroke; varying float vOrder; varying vec4 vColor;
#include <fog_pars_fragment>
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  float reveal = clamp((uDraw - vOrder) / uSpan, 0.0, 1.0);
  if (vUv.x > reveal || reveal <= 0.0) discard;
  vec2 p = (vUv - 0.5) * vSize;
  float d = sdRound(p, vSize * 0.5, min(vRad, min(vSize.x, vSize.y) * 0.5));
  if (vStroke > 0.0) d = abs(d + vStroke * 0.5) - vStroke * 0.5;
  float aa = max(fwidth(d), 1e-4);
  float a = 1.0 - smoothstep(-aa, aa, d);
  a *= vColor.a * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor.rgb, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export class MarkLayer {
  constructor() { this.items = []; }
  /* x,z = top-left corner on the table (units = grid cells); w,d = size; opts: color, alpha, rad, stroke, order */
  add(x, z, w, d, { color = "#ffffff", alpha = 1, rad = 0, stroke = 0, order = 0 } = {}) {
    this.items.push({ x, z, w, d, color: new THREE.Color(color), alpha, rad, stroke, order });
    return this;
  }
  line(x, z, len, { vertical = false, width = 0.05, ...o } = {}) {
    return vertical ? this.add(x - width / 2, z, width, len, { rad: width / 2, ...o }) : this.add(x, z - width / 2, len, width, { rad: width / 2, ...o });
  }
  build({ span = 0.12, opacity = 1, fog = true } = {}) {
    const n = this.items.length, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), size = new Float32Array(n * 8);
    const rad = new Float32Array(n * 4), stroke = new Float32Array(n * 4), order = new Float32Array(n * 4), col = new Float32Array(n * 16), idx = [];
    this.items.forEach((m, i) => {
      const c = [[m.x, m.z], [m.x + m.w, m.z], [m.x + m.w, m.z + m.d], [m.x, m.z + m.d]], u = [[0, 1], [1, 1], [1, 0], [0, 0]];
      for (let k = 0; k < 4; k++) {
        pos.set([c[k][0], 0, c[k][1]], i * 12 + k * 3); uv.set(u[k], i * 8 + k * 2); size.set([m.w, m.d], i * 8 + k * 2);
        rad[i * 4 + k] = m.rad; stroke[i * 4 + k] = m.stroke; order[i * 4 + k] = m.order; col.set([m.color.r, m.color.g, m.color.b, m.alpha], i * 16 + k * 4);
      }
      const b = i * 4; idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aUv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 2));
    g.setAttribute("aRad", new THREE.BufferAttribute(rad, 1));
    g.setAttribute("aStroke", new THREE.BufferAttribute(stroke, 1));
    g.setAttribute("aOrder", new THREE.BufferAttribute(order, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 4));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDraw: { value: 1 + span }, uSpan: { value: span }, uOpacity: { value: opacity } }])
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    /* draw: 0 = nothing, 1 = everything */
    mesh.setDraw = (t) => { mat.uniforms.uDraw.value = t * (1 + span); mesh.visible = t > 0.0005 && mat.uniforms.uOpacity.value > 0.003; };
    mesh.setOpacity = (o) => { mat.uniforms.uOpacity.value = o; mesh.visible = o > 0.003 && mat.uniforms.uDraw.value > 0.0005; };
    return mesh;
  }
}

/* Screenshot plane with rounded corners, an optional vertical scroll window and fade. Unlit: client colours stay exact. */
const shotFrag = /* glsl */ `
uniform sampler2D uMap; uniform float uOpacity; uniform vec2 uSize; uniform float uRad; uniform float uWindow; uniform float uScroll; uniform float uReady;
varying vec2 vUv;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRound(p, uSize * 0.5, uRad);
  float aa = max(fwidth(d), 1e-4);
  float a = (1.0 - smoothstep(-aa, aa, d)) * uOpacity;
  if (a < 0.003) discard;
  /* show a window of the (tall) screenshot: uWindow = visible fraction of image height, uScroll = 0 top .. 1 bottom */
  float v = 1.0 - ((1.0 - vUv.y) * uWindow + uScroll * (1.0 - uWindow));
  vec4 tex = texture2D(uMap, vec2(vUv.x, v));
  vec3 col = mix(vec3(0.91, 0.94, 0.92), tex.rgb, uReady);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
export function shotMesh(w, d, rad = 0.12) {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: shotFrag, transparent: true, depthWrite: false,
    uniforms: { uMap: { value: null }, uOpacity: { value: 1 }, uSize: { value: new THREE.Vector2(w, d) }, uRad: { value: rad }, uWindow: { value: 1 }, uScroll: { value: 0 }, uReady: { value: 0 } }
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 3;
  m.setTexture = (tex) => {
    mat.uniforms.uMap.value = tex; mat.uniforms.uReady.value = 1;
    const img = tex.image, aspectPlane = w / d, aspectImg = img.width / img.height;
    mat.uniforms.uWindow.value = Math.min(1, aspectImg / aspectPlane); /* <1 when the image is taller than the plane */
  };
  return m;
}

/* Soft contact shadow under a sheet: one shared radial texture. */
let shadowTex = null;
function getShadowTex() {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(0.55, "rgba(0,0,0,0.22)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c); return shadowTex;
}
export function contactShadow(w, d) {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false, opacity: 0.5, color: 0x000000 }));
  m.scale.set(w * 1.25, 1, d * 1.35); m.renderOrder = 1; m.position.y = 0.012;
  m.base = { w, d };
  return m;
}

/* Mono text label lying on the table (Geist Mono, uppercase). Height in grid units. */
export function label(text, { color = "#56675F", height = 0.42, align = "left", weight = 500, upright = false } = {}) {
  const px = 64, font = `${weight} ${px}px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace`;
  const c = document.createElement("canvas"), x = c.getContext("2d");
  x.font = font; const tw = Math.ceil(x.measureText(text).width + px * 0.6);
  c.width = tw; c.height = Math.ceil(px * 1.4);
  x.font = font; x.fillStyle = color; x.textBaseline = "middle"; x.fillText(text, px * 0.3, c.height / 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const w = height * (c.width / c.height);
  const g = new THREE.PlaneGeometry(w, height); if (!upright) g.rotateX(-Math.PI / 2); g.translate(align === "left" ? w / 2 : align === "right" ? -w / 2 : 0, 0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.renderOrder = 4;
  return m;
}
