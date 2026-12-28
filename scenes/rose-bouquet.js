// Rose bouquet · particle edition. 36 red roses built only from glowing dots: each rose is 22 parametric
// petals (golden angle), rebuilt in the vertex shader every frame so they bloom outer-to-inner and sway in the wind.
// Wrapped in kraft paper with a satin ribbon. Inspired by "Rose bouquet — 3D particle edition" by @arpita_techai.
import { boot, THREE, Q, rng, ss, lerp, photoMorph, glowTexture } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'thirty-six roses, grown in code', title: 'A bouquet that blooms for you',
  accent: '#ff3d6e', accent2: '#ffc6a8', background: '#07020a', fov: 34, camera: [0, 3.2, 10.5], target: [0, 2.2, 0],
  bloom: [0.55, 0.5, 0.35], exposure: 1.05, revealAt: 15, cardTop: true, minDistance: 4, maxDistance: 22,
  defaultMsg: 'One rose for every reason I love you (I ran out of roses).', shareText: 'These roses bloom only for you 🌹',
  photoHint: 'tucked into the bouquet as a card',
});
const { scene, camera, controls, renderer } = ctx;
const R = rng(2025);
const PX = { value: innerHeight * renderer.getPixelRatio() };
ctx.onResize = () => (PX.value = innerHeight * renderer.getPixelRatio());
const U = { uTime: { value: 0 }, uT: { value: 0 }, uPx: PX };

// ---------------------------------------------------------------- rose layout on a dome (1 + 6 + 11 + 13 + 5 buds)
const DOME = new THREE.Vector3(0, 2.0, 0), DR = 1.55, TIE = new THREE.Vector3(0, 0.15, 0);
const roses = [];
[[1, 0], [6, 0.42], [11, 0.82], [13, 1.18], [5, 1.42]].forEach(([n, polar], ring) => {
  for (let i = 0; i < n; i++) {
    const az = i / n * Math.PI * 2 + ring * 0.6 + (R() - 0.5) * 0.2, pol = polar + (R() - 0.5) * 0.08;
    const axis = new THREE.Vector3(Math.sin(pol) * Math.cos(az), Math.cos(pol), Math.sin(pol) * Math.sin(az));
    const bud = ring === 4, half = !bud && R() < 0.14;
    roses.push({ c: DOME.clone().addScaledVector(axis, DR), axis, size: bud ? 0.55 : 0.82 + R() * 0.22,
      start: 1.2 + ring * 1.7 + R() * 1.2, open: bud ? 0.12 : half ? 0.5 : 0.82 + R() * 0.18, ring });
  }
});

// ---------------------------------------------------------------- rose petals (particles)
{
  const PER = Math.floor(5200 * Q), n = roses.length * PER;
  const pos = new Float32Array(n * 3), ax = new Float32Array(n * 3), pp = new Float32Array(n * 4), rr = new Float32Array(n * 4);
  let k = 0;
  for (const r of roses) {
    for (let j = 0; j < PER; j++, k++) {
      const petal = Math.floor(Math.pow(R(), 0.7) * 22), f = petal / 21;
      pos.set([r.c.x, r.c.y, r.c.z], k * 3); ax.set([r.axis.x, r.axis.y, r.axis.z], k * 3);
      pp.set([petal * 2.39996 + (r.ring * 1.7), f, R() * 2 - 1, Math.sqrt(R())], k * 4);
      rr.set([r.start, r.open, r.size, R()], k * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAxis', new THREE.BufferAttribute(ax, 3));
  g.setAttribute('aP', new THREE.BufferAttribute(pp, 4)); g.setAttribute('aR', new THREE.BufferAttribute(rr, 4));
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aAxis; attribute vec4 aP, aR; uniform float uTime, uT, uPx; varying vec3 vC; varying float vA;
      void main(){
        float appear = smoothstep(aR.x - 1.2, aR.x - 0.2, uT);
        float f = aP.y, u = aP.z, v = aP.w;
        // outer petals open first, inner last
        float open = smoothstep(aR.x + (1.-f)*2.6, aR.x + (1.-f)*2.6 + 3.4, uT) * aR.y;
        vec3 up = normalize(aAxis), side = normalize(cross(up, abs(up.y) > .9 ? vec3(1.,0.,0.) : vec3(0.,1.,0.))), fwd = cross(up, side);
        float a = aP.x; vec3 d = cos(a)*side + sin(a)*fwd, tg = -sin(a)*side + cos(a)*fwd;
        float S = aR.z * .62 * (.25 + .75*appear);
        float r0 = (.04 + .22*f) * (.55 + .45*open);
        float L = (.42 + .55*f);
        float phi = mix(.06 + .12*f, .25 + 1.25*f*f, open);           // lean away from the centre
        float roll = open * smoothstep(.55, 1., v) * (.4 + .9*f);         // rim rolls back
        float w = (.28 + .5*f) * pow(sin(3.14159*min(v*1.05, 1.)), .55);
        vec3 p = d*r0 + (d*sin(phi*v*1.2) + up*cos(phi*v))*L*v;
        p += tg*u*w*.55 - d*u*u*(.16 - .08*open)*(.4+f);                // cup
        p += d*roll*.22 - up*roll*.06;
        // wind: whole head sways, tips flutter
        float gust = .5 + .5*sin(uTime*.35 + aR.w*.5);
        vec3 wind = vec3(sin(uTime*1.3 + position.x*2.), 0., cos(uTime*1.1 + position.z*2.)) * (.03 + .05*gust);
        vec3 P = position + p*S + wind*(.6 + v*f);
        vec4 mv = modelViewMatrix*vec4(P,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = (2.2 + 1.8*aR.w) * uPx / 900. * (6.5 / -mv.z) * (.3 + .7*appear);
        // colour: burgundy folds -> crimson -> scarlet lit rims
        vec3 n = normalize(d*cos(phi) - up*sin(phi)*.3 + tg*u*.4);
        float lit = clamp(dot(n, normalize(vec3(-.4,.7,.6))), 0., 1.);
        float rim = smoothstep(.65, 1., v);
        vec3 deep = vec3(.22,.01,.04), crim = vec3(.78,.04,.12), scar = vec3(1.,.28,.32);
        vC = mix(deep, crim, smoothstep(.0,.6, v*(.4+f)));
        vC = mix(vC, scar, rim*lit*.85) * (.45 + .9*lit) * (1. - .45*(1.-f)*(1.-open));
        vA = appear;
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); if(d > .5 || vA < .01) discard;
      float hi = smoothstep(.3, .0, length(c - vec2(-.12,-.12))); gl_FragColor = vec4(vC*(1. + hi*.5), vA*smoothstep(.5,.3,d)); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p);
}

// ---------------------------------------------------------------- stems, leaves, kraft-paper wrap, ribbon (one Points draw)
{
  const P = [], C = [], A = [];
  const push = (v, col, appear) => { P.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); A.push(appear); };
  const green = new THREE.Color(0x1f5a2a), leafG = new THREE.Color(0x2f7a36), kraft = new THREE.Color(0xb88a5a), kraftD = new THREE.Color(0x6b4a2c), satin = new THREE.Color(0xffb3c4);
  for (const r of roses) {          // stems curve down to the tie point
    const base = r.c.clone().addScaledVector(r.axis, -0.12);
    for (let i = 0; i < 260 * Q; i++) { const s = R(), p = base.clone().lerp(TIE, s); p.x *= 1 - 0.25 * Math.sin(s * Math.PI); p.z *= 1 - 0.25 * Math.sin(s * Math.PI);
      p.add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.03)); p.y -= s * 0.0; push(p, green, r.start - 0.8); }
    if (R() < 0.7) for (let l = 0; l < 2; l++) {   // leaves
      const at = base.clone().lerp(TIE, 0.12 + R() * 0.2), dir = r.axis.clone().setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), (R() - 0.5) * 2).setY(0.4).normalize();
      const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      for (let i = 0; i < 700 * Q; i++) { const v = R(), u = (R() * 2 - 1) * Math.sin(v * Math.PI) * 0.16;
        const p = at.clone().addScaledVector(dir, v * 0.55).addScaledVector(side, u).addScaledVector(new THREE.Vector3(0, 1, 0), -v * v * 0.12 + Math.abs(u) * 0.3);
        push(p, leafG.clone().multiplyScalar(0.55 + 0.6 * (1 - Math.abs(u) / 0.16) * 0.7), r.start - 0.6); }
    }
  }
  // kraft paper cone with folded, fanned top edge
  for (let i = 0; i < 46000 * Q; i++) {
    const a = R() * Math.PI * 2, h = R(), open = Math.abs(Math.sin(a * 0.5 + 0.4));
    if (Math.sin(a) > 0.45 && h > 0.25) continue;                    // the front (+z) is open so the roses show
    const rad = lerp(0.18, 2.0 + 0.35 * Math.sin(a * 5), h ** 1.3), y = lerp(-1.1, 2.4 + 0.4 * Math.sin(a * 3) * h, h);
    const p = new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad);
    const shade = 0.55 + 0.45 * Math.max(0, Math.cos(a - 2.4)) + 0.1 * Math.sin(a * 22 + h * 4);
    push(p, kraftD.clone().lerp(kraft, shade * (0.7 + 0.3 * open)), 0.1);
  }
  // satin ribbon bow at the tie
  for (let i = 0; i < 9000 * Q; i++) {
    const t = R(); let p;
    if (t < 0.35) { const a = R() * Math.PI * 2; p = new THREE.Vector3(Math.cos(a) * 0.42, -0.05 + (R() - 0.5) * 0.14, Math.sin(a) * 0.42); }
    else if (t < 0.85) { const s = t < 0.6 ? 1 : -1, a = R() * Math.PI * 2, rr = 0.5 * Math.sqrt(R());
      p = new THREE.Vector3(0.42 + Math.cos(a) * rr * 0.25, -0.05 + Math.sin(a) * rr * 0.22, s * (0.25 + Math.abs(Math.cos(a)) * rr * 0.55)); }
    else { const s = R() < 0.5 ? 1 : -1, v = R(); p = new THREE.Vector3(0.45 + v * 0.15, -0.1 - v * 0.9, s * (0.08 + v * 0.18) + (R() - 0.5) * 0.06); }
    push(p, satin.clone().multiplyScalar(0.7 + R() * 0.5), 0.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexColors: true, transparent: true, depthWrite: false,
    vertexShader: `attribute float aA; uniform float uT, uTime, uPx; varying vec3 vC; varying float vA;
      void main(){ vA = smoothstep(aA, aA + 1.2, uT); vec3 p = position; p.x += sin(uTime*1.2 + p.y*2.)*.01*max(p.y,0.);
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = 2.2 * uPx / 900. * (6.5 / -mv.z); vC = color; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5 || vA<.01) discard; gl_FragColor = vec4(vC, vA*smoothstep(.5,.25,d)); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.position.y = 0; scene.add(p);
}

// ---------------------------------------------------------------- warm dust + floor glow
const NDU = Math.floor(900 * Q), dp = new Float32Array(NDU * 3); for (let i = 0; i < NDU; i++) dp.set([(R() - 0.5) * 14, R() * 7, (R() - 0.5) * 14], i * 3);
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.05, map: glowTexture('rgba(255,200,190,1)', 'rgba(255,120,140,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }));
scene.add(dust);
const floor = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,60,110,.5)', 'rgba(0,0,0,0)', 128), blending: THREE.AdditiveBlending, depthWrite: false }));
floor.scale.set(9, 3, 1); floor.position.set(0, -1.3, -0.5); scene.add(floor);

photoMorph(ctx, { position: [1.9, 0.9, 1.4], width: 1.25, at: 13, dur: 2.5, count: 5000, size: 0.035, spread: 8 });

ctx.onFrame((t, dt, T) => {
  U.uTime.value = T; U.uT.value = t;
  for (let i = 0; i < NDU; i++) { dp[i * 3 + 1] += dt * 0.08; if (dp[i * 3 + 1] > 7) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true;
  if (!ctx.manual) {
    const a = 0.3 + t * 0.09, r = lerp(11.5, 8.2, ss(0, 16, t)), y = lerp(5.5, 3.4, ss(0, 12, t));
    camera.position.set(Math.sin(a) * r, y, Math.cos(a) * r); controls.target.set(0, lerp(1.4, 2.2, ss(0, 10, t)), 0);
  }
});
