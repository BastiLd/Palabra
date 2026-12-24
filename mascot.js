// Ladore und Ladora: zwei kleine Tintenfische. Ladore (rosa) malt mit dem Pinsel, Ladora (türkis) schreibt mit dem Bleistift.
// Eigene Comic-Shader: zwei Tonstufen, Rasterpunkte im Schatten, harte Glanzlichter, farbiger Randlicht-Saum, Pigment-Körnung.
// Bewegung läuft über Federn und Schwung statt über feste Abläufe: wer schnell hintereinander tippt, gibt nur neuen Schwung dazu, nichts springt zurück.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const INK = '#22163d';
const LOOKS = {
  aquarell: {
    ladore: { body: '#ff8fbd', shade: '#d96cc8', dots: '#5a3cc0', ink: INK, rim: '#8be8f5', rimOn: 1, eye: '#ffffff', eyeShade: '#e6def7', iris: '#2b1f66', irisShade: '#1a1240', ring: '#7d63ff', cheek: '#ff4f8f', spot: '#ff6aa8', spotShade: '#c94fb4', handle: '#ffd36a', handleShade: '#f0a24a', tip: '#3fc8e0', tipShade: '#2a8fc0', ferr: '#d9d4e8', ferrShade: '#9d97b5', mouth: '#4a1638', tongue: '#ff6f91', dotAmt: 1, line: 1, shadow: 'rgba(60,20,90,.28)' },
    ladora: { body: '#74d9e8', shade: '#4aa9dc', dots: '#3a3cc0', ink: INK, rim: '#ffd0e6', rimOn: 1, eye: '#ffffff', eyeShade: '#e6def7', iris: '#3a1f66', irisShade: '#1a1240', ring: '#ff6fae', cheek: '#ff7fb0', spot: '#9aa6ff', spotShade: '#6f6fe6', handle: '#ffd36a', handleShade: '#f0a24a', tip: '#f6d9b8', tipShade: '#d9b48e', ferr: '#ff8fbd', ferrShade: '#d96cc8', mouth: '#3a1648', tongue: '#ff6f91', dotAmt: 1, line: 1, shadow: 'rgba(20,50,110,.26)' }
  },
  mono: {
    ladore: { body: '#ffffff', shade: '#f1f1f1', dots: '#111111', ink: '#111111', rim: '#ffffff', rimOn: 0, eye: '#ffffff', eyeShade: '#ffffff', iris: '#111111', irisShade: '#111111', ring: null, cheek: null, spot: '#ffffff', spotShade: '#f1f1f1', handle: '#111111', handleShade: '#111111', tip: '#111111', tipShade: '#111111', ferr: '#ffffff', ferrShade: '#ffffff', mouth: '#111111', tongue: '#9a9a9a', dotAmt: 0, line: .62, shadow: 'rgba(0,0,0,.12)' },
    ladora: { body: '#ffffff', shade: '#e6e6e6', dots: '#111111', ink: '#111111', rim: '#ffffff', rimOn: 0, eye: '#ffffff', eyeShade: '#ffffff', iris: '#111111', irisShade: '#111111', ring: null, cheek: null, spot: '#111111', spotShade: '#111111', handle: '#ffffff', handleShade: '#eeeeee', tip: '#ffffff', tipShade: '#eeeeee', ferr: '#111111', ferrShade: '#111111', mouth: '#111111', tongue: '#9a9a9a', dotAmt: .85, line: .62, shadow: 'rgba(0,0,0,.12)' }
  }
};

const VERT = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const FRAG = `uniform vec3 uBase; uniform vec3 uShade; uniform vec3 uDots; uniform vec3 uRim; uniform float uRimOn; uniform float uDot; uniform float uDotAmt; uniform float uSpec;
varying vec3 vN; varying vec3 vV;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+vec2(1.,1.)), f.x), f.y); }
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(vV); vec3 L = normalize(vec3(-.45,.75,.6));
  float d = dot(N, L);
  vec3 col = mix(uShade, uBase, smoothstep(-.06, .06, d));
  vec2 p = gl_FragCoord.xy / uDot; p = mat2(.7071,-.7071,.7071,.7071) * p; vec2 g = fract(p) - .5;
  float dark = clamp(.28 - d, 0., 1.2);
  float rad = sqrt(dark) * .5 * uDotAmt;
  float dm = (1. - smoothstep(rad - .07, rad + .05, length(g))) * step(.01, uDotAmt);
  col = mix(col, uDots, dm * .8);
  vec3 H = normalize(L + V); col = mix(col, vec3(1.), smoothstep(.985, .99, dot(N, H)) * uSpec * uRimOn);
  float fr = 1. - max(dot(N, V), 0.);
  col = mix(col, uRim, smoothstep(.6, .66, fr) * uRimOn * (1. - smoothstep(-.2, .4, d)));
  float gr = n2(gl_FragCoord.xy * .04) * .6 + n2(gl_FragCoord.xy * .13) * .4;
  col *= mix(1., .94 + .09 * gr, uRimOn);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;
const OVERT = `uniform float uT; void main(){ vec3 p = position + normal * uT; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const OFRAG = `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.);
  #include <colorspace_fragment>
}`;
const sstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const SIDE = .2;     // so viel steht die Zeichenfläche links und rechts über (Anteil der Bühnenhöhe)
const HEAD = 1.36;   // so viel höher als die Bühne ist die Zeichenfläche (muss zur Höhe in styles.css passen)

class Fig {
  constructor(M, who) {
    this.M = M; this.who = who; this.holder = new THREE.Group();
    this.ph = { y: 0, vy: 0, spin: 0, spinT: 0, vspin: 0, sq: 0, vsq: 0 };       // Sprunghöhe, Tempo, Drehung, Ziel-Drehung, Stauchen
    this.tm = { happy: 0, sad: 0, wave: 0, open: 0, brow: 0, splay: 0 }; // Restzeiten der Gesten
    this.e = { happy: 0, sad: 0, open: 0, brow: 0, lift: 0, splay: 0 };
    this.look = { x: 0, y: 0, tx: 0, ty: 0 }; this.talking = false; this.blinkAt = 1 + Math.random() * 2.5; this.taps = 0; this.seed = who === 'ladora' ? 2.3 : 0;
    this.toolArm = who === 'ladora' ? 3 : 0; this.waveArm = who === 'ladora' ? 0 : 3;
    this.build();
  }
  toon(base, shade, spec = .9) {
    const P = this.P, M = this.M;
    return new THREE.ShaderMaterial({ uniforms: { uBase: { value: new THREE.Color(base) }, uShade: { value: new THREE.Color(shade) }, uDots: { value: new THREE.Color(P.dots) }, uRim: { value: new THREE.Color(P.rim) }, uRimOn: { value: P.rimOn }, uDot: { value: 5 * M.pr }, uDotAmt: { value: P.dotAmt }, uSpec: { value: spec } }, vertexShader: VERT, fragmentShader: FRAG });
  }
  line(t) { return new THREE.ShaderMaterial({ uniforms: { uT: { value: t * this.P.line }, uC: { value: new THREE.Color(this.P.ink) } }, vertexShader: OVERT, fragmentShader: OFRAG, side: THREE.BackSide }); }
  mk(geo, mat, t = .025, parent) { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); if (t) g.add(new THREE.Mesh(geo, this.line(t))); parent && parent.add(g); return g; }
  flat(geo, color, parent, opacity = 1) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })); parent && parent.add(m); return m; }

  build() {
    const P = this.P = LOOKS[this.M.style][this.who], lady = this.who === 'ladora', mono = this.M.style === 'mono';
    while (this.holder.children.length) this.holder.remove(this.holder.children[0]);
    const root = this.root = new THREE.Group(); this.holder.add(root);
    const rig = this.rig = new THREE.Group(); root.add(rig);
    const prof = new THREE.SplineCurve((lady ? [[.001, 0], [.5, .02], [.8, .2], [.92, .55], [.9, .9], [.74, 1.18], [.44, 1.36], [.001, 1.43]] : [[.001, 0], [.5, .02], [.82, .2], [.95, .55], [.92, .92], [.76, 1.22], [.46, 1.44], [.001, 1.52]]).map(p => new THREE.Vector2(p[0], p[1]))).getPoints(48);
    const head = this.head = new THREE.Group(); head.position.y = .42; rig.add(head);
    this.mk(new THREE.LatheGeometry(prof, 72), this.toon(P.body, P.shade), .03, head);
    // Flecken
    (lady ? [[-.4, 1.16, .42, .11], [.25, 1.3, .3, .08], [-.62, .9, -.4, .1], [.5, 1.08, -.45, .12], [.05, 1.36, -.2, .07]] : [[.42, 1.22, .38, .13], [-.2, 1.38, .3, .09], [.62, .95, -.4, .1], [-.55, 1.1, -.45, .12]]).forEach(([x, y, z, r]) => {
      const nn = new THREE.Vector3(x, y - .7, z).normalize();
      const s = this.mk(new THREE.SphereGeometry(r, 20, 12), this.toon(P.spot, P.spotShade, 0), 0, head);
      s.position.set(x, y, z); s.lookAt(new THREE.Vector3(x, y, z).add(nn)); s.scale.set(1, 1, .25);
    });
    // Augen
    this.eyes = []; this.pupils = []; this.happyEyes = [];
    for (const sx of [-1, 1]) {
      const eye = new THREE.Group(); eye.position.set(sx * .33, .62, .78); eye.rotation.y = sx * .32; head.add(eye);
      const w = this.mk(new THREE.SphereGeometry(.26, 40, 24), this.toon(P.eye, P.eyeShade, 0), .02, eye); w.scale.set(1, 1.12, .5);
      const pup = new THREE.Group(); pup.position.z = .1; eye.add(pup);
      const iris = this.mk(new THREE.SphereGeometry(.17, 32, 20), this.toon(P.iris, P.irisShade, 0), 0, pup); iris.scale.set(1, 1.12, .42);
      if (P.ring) { const ring = this.flat(new THREE.RingGeometry(.11, .135, 32), P.ring, pup); ring.position.z = .075; }
      const h1 = this.flat(new THREE.CircleGeometry(.06, 20), '#ffffff', pup); h1.position.set(-.055, .075, .08);
      const h2 = this.flat(new THREE.CircleGeometry(.026, 16), '#ffffff', pup); h2.position.set(.06, -.06, .08);
      if (lady) for (const k of [0, 1]) { const l = this.flat(new THREE.CapsuleGeometry(.016, .09, 3, 8), P.ink, eye); l.position.set(sx * (.2 + k * .05), .2 - k * .09, .07); l.rotation.z = -sx * (.75 + k * .45); }   // Wimpern
      this.eyes.push(eye); this.pupils.push(pup);
      const he = this.flat(new THREE.TorusGeometry(.13, .035, 10, 24, Math.PI), P.ink, head); he.position.set(sx * .33, .6, .86); he.rotation.y = sx * .32; he.visible = false;
      this.happyEyes.push(he);
    }
    this.brows = [-1, 1].map(sx => { const b = this.flat(new THREE.CapsuleGeometry(.028, .13, 4, 10), P.ink, head); b.position.set(sx * .33, .97, .78); b.rotation.z = Math.PI / 2; b.rotation.y = sx * .3; b.userData.sx = sx; return b; });
    if (P.cheek) for (const sx of [-1, 1]) { const c = this.flat(new THREE.CircleGeometry(.11, 24), P.cheek, head, .55); c.position.set(sx * .62, .38, .7); c.rotation.y = sx * .72; c.scale.y = .7; }
    this.smile = this.flat(new THREE.TorusGeometry(.085, .022, 8, 24, Math.PI), P.ink, head); this.smile.position.set(0, .38, .93); this.smile.rotation.z = Math.PI;
    const mo = this.mouthOpen = new THREE.Group(); mo.position.set(0, .4, .925); head.add(mo);
    this.flat(new THREE.CircleGeometry(.12, 28, Math.PI, Math.PI), P.mouth, mo);
    const tg = this.flat(new THREE.CircleGeometry(.06, 20, Math.PI, Math.PI), P.tongue, mo); tg.position.set(0, -.06, .002);
    mo.visible = false;
    if (lady) {                                       // Schleife am Kopf
      const bow = new THREE.Group(); bow.position.set(.5, 1.3, .32); bow.rotation.set(-.25, .5, -.55); head.add(bow);
      const col = mono ? '#111111' : '#ff5fa2', sh = mono ? '#111111' : '#d22f78';
      for (const sx of [-1, 1]) { const w = this.mk(new THREE.SphereGeometry(.16, 20, 14), this.toon(col, sh, 0), .022, bow); w.position.x = sx * .17; w.scale.set(1, .72, .42); }
      this.mk(new THREE.SphereGeometry(.07, 14, 10), this.toon(col, sh, 0), .02, bow);
    }
    // Arme: sich verjüngende Röhren, deren Form jedes Bild neu berechnet wird
    this.arms = []; const N = 22, Mr = 10;
    for (let i = 0; i < 8; i++) {
      const pos = new Float32Array((N + 1) * (Mr + 1) * 3), nor = new Float32Array(pos.length), idx = [];
      for (let j = 0; j < N; j++) for (let m = 0; m < Mr; m++) { const a = j * (Mr + 1) + m, b = a + Mr + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
      const g = this.mk(geo, this.toon(P.body, P.shade, 0), .028, rig); g.children.forEach(c => c.frustumCulled = false);
      const cap = this.mk(new THREE.SphereGeometry(1, 14, 10), this.toon(P.body, P.shade, 0), .028 / .044, rig);
      this.arms.push({ geo, pos, nor, cap, a: i / 8 * TAU + Math.PI / 8, i, N, M: Mr, phase: i * 1.37 + this.seed });
    }
    // Werkzeug: Pinsel (Ladore) oder Bleistift (Ladora)
    const tool = this.tool = new THREE.Group(); rig.add(tool);
    if (lady) {
      this.mk(new THREE.CylinderGeometry(.045, .045, .62, 6), this.toon(P.handle, P.handleShade), .015, tool).position.y = .08;
      this.mk(new THREE.CylinderGeometry(.047, .047, .09, 12), this.toon(P.ferr, P.ferrShade), .015, tool).position.y = -.27;
      this.mk(new THREE.ConeGeometry(.045, .15, 6), this.toon(P.tip, P.tipShade), .015, tool).position.y = .465;
      this.mk(new THREE.ConeGeometry(.018, .06, 6), this.toon(P.ink, P.ink, 0), 0, tool).position.y = .52;
    } else {
      this.mk(new THREE.CylinderGeometry(.035, .045, .78, 16), this.toon(P.handle, P.handleShade), .015, tool).position.y = .1;
      this.mk(new THREE.CylinderGeometry(.05, .045, .1, 16), this.toon(P.ferr, P.ferrShade), .015, tool).position.y = .53;
      this.mk(new THREE.ConeGeometry(.062, .26, 18), this.toon(P.tip, P.tipShade), .015, tool).position.y = .7;
    }
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d');
    const gr = sg.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, P.shadow); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
    const sh = this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -.12; root.add(sh);
  }

  // Gesten geben Schwung dazu, sie setzen nie etwas zurück
  react(kind) {
    const p = this.ph, tm = this.tm;
    // Obergrenzen: auch bei zwanzig schnellen Tipps bleibt die Figur im Bild und dreht sich nie so schnell, dass es ruckelt
    const hop = v => { const room = Math.max(0, .62 - p.y); p.vy = Math.min(Math.sqrt(2 * 10.5 * room), Math.max(p.vy, 0) + v); }, squash = v => { p.vsq = Math.max(-9, p.vsq - v); };
    if (kind === 'tap') { hop(p.y > .04 ? 1.3 : 2.4); squash(5); tm.happy = Math.max(tm.happy, .55); tm.open = Math.max(tm.open, .3); tm.splay = Math.max(tm.splay, .45); }
    else if (kind === 'happy') { hop(3.2); squash(7); if (p.spinT - p.spin < TAU * .3) p.spinT += TAU; tm.happy = Math.max(tm.happy, 1.15); tm.open = Math.max(tm.open, .9); tm.brow = Math.max(tm.brow, 1); tm.splay = Math.max(tm.splay, .9); }
    else if (kind === 'sad') { tm.sad = Math.max(tm.sad, 1.5); tm.happy = 0; }
    else if (kind === 'wave') { tm.wave = Math.max(tm.wave, 1.7); tm.open = Math.max(tm.open, .6); tm.brow = Math.max(tm.brow, .8); }
    else if (kind === 'nod') { p.vsq = Math.min(9, p.vsq + 4); tm.brow = Math.max(tm.brow, .5); }
  }

  update(dt, t) {
    const p = this.ph, tm = this.tm, e = this.e, L = this.look;
    L.x += (L.tx - L.x) * (1 - Math.exp(-dt * 5)); L.y += (L.ty - L.y) * (1 - Math.exp(-dt * 5));
    // Sprung mit Schwerkraft, Landung staucht
    p.vy -= 10.5 * dt; p.y += p.vy * dt;
    if (p.y <= 0) { if (p.vy < -.8) p.vsq += -p.vy * 1.7; p.y = 0; p.vy = 0; }
    // gestauchte Form als gedämpfte Feder
    p.vsq += (-170 * p.sq - 15 * p.vsq) * dt; p.sq += p.vsq * dt;
    if (Math.abs(p.sq) > .5) { p.sq = Math.sign(p.sq) * .5; p.vsq *= .3; }
    // Drehung läuft weich auf ihr Ziel zu, mit begrenztem Tempo (höchstens gut eine Umdrehung pro Sekunde)
    { const want = Math.max(-8.5, Math.min(8.5, (p.spinT - p.spin) * 6)); p.vspin += (want - p.vspin) * (1 - Math.exp(-dt * 12)); p.spin += p.vspin * dt; }
    if (Math.abs(p.spinT - p.spin) < .002 && Math.abs(p.spinT) >= TAU) { const k = Math.round(p.spinT / TAU) * TAU; p.spinT -= k; p.spin -= k; }
    for (const k in tm) tm[k] = Math.max(0, tm[k] - dt);
    const tg = { happy: tm.happy > 0 ? 1 : 0, sad: tm.sad > 0 ? Math.min(1, tm.sad / .25) : 0, open: this.talking ? .5 + Math.abs(Math.sin(t * 12 + this.seed)) * .5 : tm.open > 0 ? Math.min(1, tm.open / .25) * .85 : 0, brow: tm.sad > 0 ? -1 : tm.brow > 0 ? .7 : 0, lift: tm.wave > 0 ? Math.min(1, tm.wave / .3) : 0, splay: Math.min(1.2, tm.splay * 1.4 + p.y * 1.3) };
    for (const key in e) e[key] = lerp(e[key], tg[key], 1 - Math.exp(-dt * (key === 'lift' ? 9 : 11)));
    const shake = tm.sad > 0 ? Math.sin(t * 22) * .07 * Math.min(1, tm.sad / 1.2) : 0;
    this.rig.position.y = p.y + Math.sin(t * 1.9 + this.seed) * .05;
    const sq = p.sq * .5 + Math.sin(t * 3.8 + this.seed) * .012;
    this.head.scale.set(1 + sq * .7, 1 - sq, 1 + sq * .7);
    this.root.rotation.y = L.x * .5 + p.spin + Math.sin(t * .6 + this.seed) * .07 + shake;
    this.head.rotation.x = L.y * .2 + e.sad * .18; this.head.rotation.z = -L.x * .06 + Math.sin(t * 1.1 + this.seed) * .03;
    this.pupils.forEach(pp => { pp.position.x = L.x * .06; pp.position.y = -L.y * .06 - e.sad * .05; });
    let bl = 1;
    if (t > this.blinkAt) { const b = (t - this.blinkAt) / .16; bl = b < 1 ? Math.max(.06, Math.abs(1 - 2 * b)) : 1; if (b >= 1) this.blinkAt = t + 1.8 + Math.random() * 3.2; }
    const sleepy = this.M.idleT > 25 ? .55 : 1, hp = e.happy > .5;
    this.eyes.forEach(ey => { ey.visible = !hp; ey.scale.y = bl * sleepy * (1 - e.sad * .15); });
    this.happyEyes.forEach(h => h.visible = hp);
    this.brows.forEach(b => { b.position.y = .97 + e.brow * .05 - e.sad * .02; b.rotation.z = Math.PI / 2 + b.userData.sx * (e.sad * .45 - Math.max(e.brow, 0) * .15); });
    const op = e.open > .12;
    this.smile.visible = !op; this.mouthOpen.visible = op; this.mouthOpen.scale.set(1, .5 + e.open * .9, 1);
    this.smile.rotation.z = e.sad > .4 ? 0 : Math.PI; this.smile.position.y = e.sad > .4 ? .33 : .38;
    this.updateArms(t, sq);
    this.shadow.scale.set(1 - p.y * .32, 1, 1 - p.y * .32); this.shadow.material.opacity = 1 - Math.min(.6, p.y * .5);
  }

  updateArms(t, sq) {
    const e = this.e, tmp = this.M.tmp, up = this.M.up;
    for (const A of this.arms) {
      const { i, a, N, M, pos, nor } = A, pts = [];
      const isTool = i === this.toolArm, isWave = i === this.waveArm;
      const lift = isTool ? .42 : isWave ? e.lift * 1.2 : 0;
      for (let k = 0; k <= 6; k++) {
        const s = k / 6;
        const sway = Math.sin(t * 1.7 + A.phase + s * 2.4) * .2 * s * (1 + e.splay) + (isWave ? Math.sin(t * 9) * .35 * e.lift * s : 0);
        const ang = a + sway * (1 - lift * .3);
        const R = .42 + s * (.72 + e.splay * .35) - sstep(.62, 1, s) * .16 * (1 - lift) + lift * s * .25;
        let y = .54 - s * (.66 - e.sad * .1) * (1 - lift * .55) + sstep(.55, 1, s) * .3 * (1 - lift * .6) + Math.sin(t * 2.3 + A.phase + s * 4) * .045 * s + lift * s * s * 1.05;
        y -= sq * .6 * s;
        pts.push(new THREE.Vector3(Math.cos(ang) * R, y, Math.sin(ang) * R));
      }
      const curve = new THREE.CatmullRomCurve3(pts); curve.arcLengthDivisions = 36;
      const fr = curve.computeFrenetFrames(N, false);
      let p = 0;
      for (let j = 0; j <= N; j++) {
        const u = j / N, P0 = curve.getPointAt(u), n = fr.normals[j], b = fr.binormals[j], r = .2 * (1 - u * .78);
        for (let m = 0; m <= M; m++) {
          const th = m / M * TAU, c = Math.cos(th), sn = Math.sin(th);
          tmp.set(n.x * c + b.x * sn, n.y * c + b.y * sn, n.z * c + b.z * sn);
          pos[p] = P0.x + tmp.x * r; pos[p + 1] = P0.y + tmp.y * r; pos[p + 2] = P0.z + tmp.z * r;
          nor[p] = tmp.x; nor[p + 1] = tmp.y; nor[p + 2] = tmp.z; p += 3;
        }
      }
      A.geo.attributes.position.needsUpdate = true; A.geo.attributes.normal.needsUpdate = true;
      const end = curve.getPointAt(1); A.cap.position.copy(end); A.cap.scale.setScalar(.044);
      if (isTool) { const T = curve.getTangentAt(1).normalize(); this.tool.position.copy(end).addScaledVector(T, -.06); this.tool.quaternion.setFromUnitVectors(up, T); }
    }
  }
}

export class Mascot {
  constructor() {
    this.ok = false;
    try { this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return; }
    if (!this.r.getContext()) return;
    this.ok = true;
    this.pr = Math.min(window.devicePixelRatio || 1, 2); this.r.setPixelRatio(this.pr);
    this.canvas = this.r.domElement; this.canvas.className = 'mascot-canvas';
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, .1, 60);
    this.style = 'aquarell'; this.mode = 'ladore'; this.t = 0; this.idleT = 0; this.vis = true;
    this.tmp = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.figs = { ladore: new Fig(this, 'ladore'), ladora: new Fig(this, 'ladora') };
    this.scene.add(this.figs.ladore.holder, this.figs.ladora.holder);
    this.bubbles = []; this.buildBubbles();
    window.addEventListener('pointermove', e => this.aim(e.clientX, e.clientY), { passive: true });
    // Getippt wird auf die Bühne. Die Zeichenfläche selbst ragt nach oben über sie hinaus (Platz zum Springen) und lässt Tipps durch.
    this.onTap = e => {
      if (!this.el) return; this.aim(e.clientX, e.clientY);
      const r = this.el.getBoundingClientRect(), right = (e.clientX - r.left) / r.width > .52;
      const f = this.mode === 'duo' ? (right ? this.figs.ladora : this.figs.ladore) : this.figs[this.mode];
      f.react(['tap', 'happy', 'wave'][f.taps++ % 3]); this.idleT = 0;
    };
    this.ro = new ResizeObserver(() => this.resize());
    this.io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { this.vis = es[es.length - 1].isIntersecting; }) : null;
    this.loop = this.loop.bind(this); this.layout();
  }
  buildBubbles() {
    this.bubbles.forEach(b => this.scene.remove(b)); this.bubbles = [];
    if (this.style !== 'aquarell') return;
    const f = this.figs.ladore;
    for (let i = 0; i < 5; i++) {
      const b = f.mk(new THREE.SphereGeometry(.07 + (i % 3) * .03, 16, 12), f.toon('#ffffff', '#bfe9f5', 1), .012, this.scene);
      b.userData = { x: (i % 2 ? 1 : -1) * (1.15 + (i % 3) * .2), z: -.3 + (i % 2) * .2, s: .25 + i * .06, o: i * .7 }; this.bubbles.push(b);
    }
  }
  aim(x, y) {
    this.idleT = 0;
    const r = this.el ? this.el.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const tx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (r.width * .8 + 1))), ty = Math.max(-1, Math.min(1, (y - (r.top + r.height * .45)) / (r.height * .8 + 1)));
    for (const k in this.figs) { this.figs[k].look.tx = tx; this.figs[k].look.ty = ty; }
  }
  layout() {
    const a = this.figs.ladore, b = this.figs.ladora, duo = this.mode === 'duo';
    a.holder.visible = duo || this.mode === 'ladore'; b.holder.visible = duo || this.mode === 'ladora';
    if (duo) { a.holder.position.set(-1.05, 0, .25); a.holder.scale.setScalar(1); b.holder.position.set(1.2, 0, -.45); b.holder.scale.setScalar(.86); }
    else { a.holder.position.set(0, 0, 0); b.holder.position.set(0, 0, 0); a.holder.scale.setScalar(1); b.holder.scale.setScalar(1); }
    this.bubbles.forEach(x => x.visible = true);
    this.resize();
  }
  setStyle(style) { if (!this.ok || style === this.style) return; this.style = style; for (const k in this.figs) this.figs[k].build(); this.buildBubbles(); this.layout(); }
  mount(el) {
    if (!this.ok) return;
    const mode = el.dataset.mascot || 'ladore'; this.mode = ['duo', 'ladora', 'ladore'].includes(mode) ? mode : 'ladore';
    if (this.el && this.el !== el) this.el.removeEventListener('pointerdown', this.onTap);
    this.el = el; el.appendChild(this.canvas); el.addEventListener('pointerdown', this.onTap); this.ro.disconnect(); this.ro.observe(el); if (this.io) { this.io.disconnect(); this.io.observe(el); } this.vis = true; this.layout();
    if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); }
  }
  unmount() { if (this.el) this.el.removeEventListener('pointerdown', this.onTap); this.el = null; this.ro && this.ro.disconnect(); this.io && this.io.disconnect(); if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.canvas && this.canvas.remove(); for (const k in this.figs) this.figs[k].talking = false; }
  resize() {
    if (!this.el) return;
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    const H = Math.round(h * HEAD);                    // Zeichenfläche ist höher als die Bühne: oben bleibt Luft für Sprünge und den Pinsel
    const W = w / h < 2 ? w + 2 * Math.round(h * SIDE) : w;   // schmale Bühnen: auch links und rechts Luft, sonst sind die Arme beim Drehen abgeschnitten
    this.r.setSize(W, H, false); this.canvas.style.width = W + 'px'; this.canvas.style.left = (w - W) / 2 + 'px';
    this.cam.aspect = w / h; this.cam.setViewOffset(w, h, (w - W) / 2, h - H, W, H); const ar = w / h, duo = this.mode === 'duo';
    this.cam.position.set(duo ? .08 : 0, duo ? 1.12 : 1.05, duo ? (ar < .9 ? 14.2 : ar < 1.3 ? 11 : ar > 1.9 ? 8.2 : 9) : (ar < .75 ? 9.6 : ar > 1.4 ? 6.9 : 7.6));
    this.cam.lookAt(duo ? .08 : 0, duo ? .86 : .82, 0); this.cam.updateProjectionMatrix();
  }
  // who: 'ladore', 'ladora' oder leer für alle sichtbaren
  react(kind, who) { if (!this.ok) return; this.idleT = 0; for (const k in this.figs) if ((!who || who === k) && this.figs[k].holder.visible) this.figs[k].react(kind); }
  talk(on, who) { if (!this.ok) return; for (const k in this.figs) this.figs[k].talking = !!on && (!who || who === k) && this.figs[k].holder.visible; }
  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden || !this.vis) { this.last = now; return; }
    const dt = Math.min((now - this.last) / 1000, .05); this.last = now; this.t += dt; this.idleT += dt;
    const t = this.t;
    if (this.mode === 'duo' && this.idleT > 5) {       // wenn niemand tippt, schauen sich die beiden zwischendurch an
      const k = (Math.sin(t * .5) + 1) / 2 > .62 ? 1 : 0;
      this.figs.ladore.look.tx = k * .75; this.figs.ladora.look.tx = -k * .8; this.figs.ladore.look.ty = this.figs.ladora.look.ty = k * -.05;
    }
    for (const k in this.figs) if (this.figs[k].holder.visible) this.figs[k].update(dt, t);
    const spread = this.mode === 'duo' ? 1.75 : 1;
    this.bubbles.forEach(b => { const u = b.userData; const k = ((t * u.s + u.o) % 2.6); b.position.set(u.x * spread + Math.sin(t * 1.5 + u.o) * .08, -.1 + k * 1.1, u.z); const sc = Math.min(1, k * 3) * (k > 2.3 ? (2.6 - k) / .3 : 1); b.scale.setScalar(Math.max(sc, .001)); });
    this.r.render(this.scene, this.cam);
  }
}
