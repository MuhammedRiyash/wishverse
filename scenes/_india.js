// Shared pieces for the Republic Day and Independence Day scenes: the tricolour and a waving cloth flag.
import { THREE } from '/assets/core.js';

export const SAFFRON = 0xff9933, WHITE = 0xffffff, GREEN = 0x138808, NAVY = 0x000080;

export function chakra(x, cx, cy, r, col = '#000080') {
  x.save(); x.translate(cx, cy); x.strokeStyle = col; x.fillStyle = col;
  x.lineWidth = r * 0.08; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(0, 0, r * 0.18, 0, Math.PI * 2); x.fill();
  for (let i = 0; i < 24; i++) {
    x.save(); x.rotate(i / 24 * Math.PI * 2);
    x.beginPath(); x.moveTo(0, -r * 0.16); x.lineTo(r * 0.06, -r * 0.55); x.lineTo(0, -r * 0.96); x.lineTo(-r * 0.06, -r * 0.55); x.closePath(); x.fill();
    x.beginPath(); x.arc(0, -r * 0.97, r * 0.04, 0, Math.PI * 2); x.fill(); x.restore();
  }
  x.restore();
}

export function flagTexture() {
  const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d');
  x.fillStyle = '#ff9933'; x.fillRect(0, 0, 900, 200); x.fillStyle = '#ffffff'; x.fillRect(0, 200, 900, 200); x.fillStyle = '#138808'; x.fillRect(0, 400, 900, 200);
  chakra(x, 450, 300, 88);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** A cloth flag that ripples in the wind. Its left edge is fixed at x = 0. Returns { mesh, update(T) }. */
export function wavingFlag(width = 4.5, height = 3, { unfurl = null } = {}) {
  const geo = new THREE.PlaneGeometry(width, height, 60, 30); geo.translate(width / 2, 0, 0);
  const u = { uTime: { value: 0 }, uW: { value: width }, uOpen: { value: unfurl ?? 1 } };
  const mat = new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.75 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'uniform float uTime, uW, uOpen;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float kx = position.x / uW;
        float dz = cos(position.x*1.6 - uTime*3.2)*1.6*.22*kx + cos(position.y*1.1 + position.x*.9 - uTime*2.1)*.9*.08*kx;
        objectNormal = normalize(vec3(-dz, 0., 1.));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float k = position.x / uW;
        transformed.z += sin(position.x*1.6 - uTime*3.2)*.22*k + sin(position.y*1.1 + position.x*.9 - uTime*2.1)*.08*k;
        transformed.x *= mix(.06, 1., uOpen); transformed.y *= mix(.35, 1., uOpen);
        transformed.z += (1.-uOpen) * sin(position.y*9.)*.05;`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, u, update(T) { u.uTime.value = T; } };
}
