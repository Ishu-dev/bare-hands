// The X-ray layer: a skull that follows the face and 28 bones per hand, lit so edges glow like film.
import * as THREE from 'three';

const vert = `varying vec3 vN; varying float vZ; varying vec3 vP; void main(){ vP = position; vN = normalize(normalMatrix*normal); vZ = position.z; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const solid = `varying vec3 vN; varying float vZ; varying vec3 vP; uniform vec3 tint; uniform float zfade; void main(){
  vec3 n = normalize(vN); float e = 1.-abs(n.z); float lit = .5+.5*dot(n, normalize(vec3(-.35,.6,.7)));
  float d = mix(1., smoothstep(-.12,.46,vZ), zfade);
  float v = (.10 + .30*lit*lit + .95*pow(e,2.4)) * mix(.22,1.,d);
  // eye sockets and nose are holes: nothing in them to stop the rays
  vec3 q = vec3(abs(vP.x),vP.yz); float eye = length((q-vec3(.185,.075,.36))/vec3(.135,.122,.30)), nose = length((q-vec3(.03,-.095,.42))/vec3(.062,.105,.2));
  v *= mix(1., mix(.10,1.,smoothstep(.86,1.04,min(eye,nose))), zfade);
  gl_FragColor = vec4(mix(tint, vec3(1.), clamp(v*v*.8,0.,1.))*v, 1.); }`;
const ghost = `varying vec3 vN; uniform vec3 tint; void main(){ float e = 1.-abs(normalize(vN).z); gl_FragColor = vec4(tint*(.012+.20*pow(e,3.)),1.); }`;

const mat = (zfade, tint) => [
  new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: solid, uniforms: { tint: { value: tint }, zfade: { value: zfade } }, side: THREE.DoubleSide }),
  new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: ghost, uniforms: { tint: { value: tint } }, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }),
];

async function loadMesh(url) {
  const b = await (await fetch(url)).arrayBuffer(), [nv, nt] = new Uint32Array(b, 0, 2);
  const q = new Int16Array(b, 8, nv * 4), pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[i * 4 + k] / 32767 * 1.2;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 8 + nv * 8, nt * 3), 1));
  g.computeVertexNormals();
  return g;
}

export class Bones {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.gl.setClearColor(0, 0);
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
    const tint = new THREE.Color(0.52, 0.80, 1.0);
    this.handMat = mat(0, tint); this.headMat = mat(1, tint);
    this.head = new THREE.Group(); this.jaw = new THREE.Group(); this.head.add(this.jaw); this.head.matrixAutoUpdate = false;
    this.scene.add(this.head);
    // one long bone: narrow shaft, knobbly ends
    const prof = [[0,0],[.10,.012],[.155,.05],[.15,.10],[.10,.17],[.078,.30],[.072,.5],[.08,.70],[.105,.83],[.145,.91],[.14,.965],[.08,.995],[0,1]].map(([r, y]) => new THREE.Vector2(r, y));
    this.shaft = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 20);
    this.pebble = new THREE.IcosahedronGeometry(1, 3);
    this.hands = [this.makeHand(), this.makeHand()];
    this.ready = Promise.all([loadMesh('assets/skull.bin'), loadMesh('assets/jaw.bin')]).then(([s, j]) => {
      this.headMat.forEach((m) => { this.head.add(new THREE.Mesh(s, m)); this.jaw.add(new THREE.Mesh(j, m)); });
    });
  }
  makeHand() {
    const g = new THREE.Group(), add = (geo) => { const o = new THREE.Group(); this.handMat.forEach((m) => o.add(new THREE.Mesh(geo, m))); g.add(o); return o; };
    const h = { g, long: Array.from({ length: 22 }, () => add(this.shaft)), small: Array.from({ length: 8 }, () => add(this.pebble)) };
    this.scene.add(g); return h;
  }
  place(o, a, b, w) {
    const d = new THREE.Vector3().subVectors(b, a), l = d.length() || 1e-5;
    o.position.copy(a); o.scale.set(w, l, w); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l));
  }
  poseHand(h, hand) {
    h.g.visible = !!hand; if (!hand) return;
    const P = hand.points.map((p) => new THREE.Vector3(p.x, -p.y, -p.z)), s = hand.size, at = (a, b, t) => a.clone().lerp(b, t);
    let n = 0; const bone = (a, b, w, g0 = .04, g1 = .04) => this.place(h.long[n++], at(a, b, g0), at(a, b, 1 - g1), w * s);
    const w = P[0];
    bone(P[1], P[2], .92, -.12); bone(P[2], P[3], .8); bone(P[3], P[4], .66, .04, -.06);
    [5, 9, 13, 17].forEach((m, f) => {
      const k = [1, 1, .94, .82][f];
      bone(at(w, P[m], .34), P[m], .95 * k, 0, .03); bone(P[m], P[m+1], .86 * k); bone(P[m+1], P[m+2], .7 * k); bone(P[m+2], P[m+3], .56 * k, .05, -.08);
    });
    // wrist pebbles and the two forearm bones
    const X = P[17].clone().sub(P[5]).multiplyScalar(.9), Y = P[9].clone().sub(w), c = w.clone().addScaledVector(Y, .06);
    [[-.32,.2],[-.1,.24],[.13,.24],[.34,.19],[-.27,.03],[-.05,.04],[.17,.04],[.36,.03]].forEach(([x, y], i) => {
      const o = h.small[i]; o.position.copy(c).addScaledVector(X, x).addScaledVector(Y, y - .02); o.scale.set(.1 * s, .088 * s, .085 * s);
    });
    const down = Y.clone().multiplyScalar(-1.9);
    [[-.17, 1.25], [.24, .95]].forEach(([x, t]) => { const a = w.clone().addScaledVector(X, x).addScaledVector(Y, -.06); this.place(h.long[n++], a, a.clone().add(down), t * s); });
    for (; n < h.long.length; n++) h.long[n].visible = false;
  }
  render(hands, head, view) {
    const { W, H, x0, y0, S } = view;
    if (this.canvas.width !== W || this.canvas.height !== H) this.gl.setSize(W, H, false);
    Object.assign(this.cam, { left: -x0 / S, right: (W - x0) / S, top: y0 / S, bottom: -(H - y0) / S }); this.cam.updateProjectionMatrix();
    this.hands.forEach((h, i) => this.poseHand(h, hands[i]));
    this.head.visible = !!head;
    if (head) {
      const { X, Y, Z } = head, w = head.width * 1.0, v = head.height / 1.24;
      const m = new THREE.Matrix4().set(X[0]*w, Y[0]*v, Z[0]*w, head.x, X[1]*w, Y[1]*v, Z[1]*w, -head.y, X[2]*w, Y[2]*v, Z[2]*w, 0, 0, 0, 0, 1);
      this.head.matrix.copy(m); this.head.matrixWorldNeedsUpdate = true;
      // the jaw hinges at the ears
      const a = head.jaw * .42; this.jaw.rotation.x = a; this.jaw.position.set(0, -.10 + .10 * Math.cos(a) - .06 * Math.sin(a), -.06 + .06 * Math.cos(a) + .10 * Math.sin(a));
    }
    this.gl.render(this.scene, this.cam);
    return this.canvas;
  }
}
