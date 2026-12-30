// Cobertura: encosta as costas em um muro, caixa ou carro, anda colado nele e sai só para mirar.
import { moveis, perto } from './mundo.js';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), ang = a => Math.atan2(Math.sin(a), Math.cos(a));

export function criarCobertura({ J, postura, heroi, som }) {
  const F = .3, o = { ativo: null, sai: 0, espia: 0, lado: 0 };
  // Lado do obstáculo mais perto do boneco; prefere o que está na direção do olhar
  function achar(rx, rz, max = 1.15) {
    let m = null, md = 1e9; if (!J.chao) return null; for (const l of [perto(J.x, J.z), moveis]) for (const b of l) {
      const alto = b.y - J.y; if (alto < .75 || b.tela || b.porta || b.v?.tipo === 'moto' || Math.abs(b.v?.vel || 0) > .5 || J.y > b.y - .5) continue; const w = b.x1 - b.x0, d = b.z1 - b.z0; if (Math.max(w, d) < .7) continue;
      const px = lim(J.x, b.x0, b.x1), pz = lim(J.z, b.z0, b.z1), dx = J.x - px, dz = J.z - pz, dist = Math.hypot(dx, dz); if (dist > max || dist < .01) continue; const eixoX = Math.abs(dx) > Math.abs(dz), nx = eixoX ? Math.sign(dx) : 0, nz = eixoX ? 0 : Math.sign(dz); if ((eixoX ? d : w) < .7) continue;
      const nota = dist - .5 * (-(nx * rx + nz * rz)); if (nota < md) { md = nota; m = { b, nx, nz, alto, baixo: alto < 1.5 }; }
    } return m;
  }
  // Meio, começo e fim da face, no sentido da tangente (tx, tz)
  function face(c) { const b = c.b, tx = c.nz, tz = -c.nx, f = c.nx ? (c.nx > 0 ? b.x1 : b.x0) + c.nx * F : (c.nz > 0 ? b.z1 : b.z0) + c.nz * F, [a, z] = c.nx ? [b.z0, b.z1] : [b.x0, b.x1], s = c.nx ? tz : tx, r = Math.min(.22, (z - a) / 2); return { tx, tz, f, a: a + r, z: z - r, s }; }
  o.achar = achar; o.entrar = c => { if (!c) return; o.ativo = c; o.sai = o.espia = 0; o.lado = 0; J.vx = J.vz = 0; if (c.baixo) postura.modo = 'agacha'; else postura.pe(); som.pano(); };
  o.soltar = () => { if (!o.ativo) return; const c = o.ativo; o.ativo = null; o.espia = 0; if (c.baixo && postura.modo === 'agacha') postura.pe(); };
  // Devolve { v, a }: quanto anda e para onde olha. (ax, az) = direção pedida; mira = mirando ou atirando; yaw = para onde a câmera olha
  o.atualizar = (dt, ax, az, forca, mira, yaw) => {
    const c = o.ativo; if (!c) return null; const b = c.b, q = face(c), parado = Math.abs(b.v?.vel || 0) < .8 && b.y - J.y > .7; if (!parado || !J.chao) { o.soltar(); return null; }
    const foge = ax * c.nx + az * c.nz; o.sai = forca > .5 && foge > .8 && !mira ? o.sai + dt : 0; if (o.sai > .16) { o.soltar(); return null; }
    let p = c.nx ? J.z : J.x; const t = (ax * q.tx + az * q.tz) * (forca > .15 && !mira ? 1 : 0), v = t * (c.baixo ? 1.5 : 1.75); // t > 0 = para a tangente
    if (o.espia < .05) { o.base = p = lim(p + v * q.s * dt, q.a, q.z); }
    // mirando: por cima do que é baixo; no canto, um passo para o lado do que é alto
    const canto = o.base - q.a < .75 ? -1 : q.z - o.base < .75 ? 1 : 0, sobe = mira && c.baixo, abre = mira && !c.baixo && canto; o.espia += ((abre ? 1 : 0) - o.espia) * (1 - Math.exp(-11 * dt)); if (o.espia < .01) o.espia = 0; const alvo = lim(o.base, q.a, q.z) + (abre || o.canto || 0) * o.espia * (.72 + Math.max(0, canto < 0 || o.canto < 0 ? o.base - q.a : q.z - o.base)); if (abre) o.canto = abre; else if (!o.espia) o.canto = 0;
    postura.modo = c.baixo && !sobe ? 'agacha' : 'pe'; const g = 1 - Math.exp(-14 * dt); if (c.nx) { J.x += (q.f - J.x) * g; J.z += (alvo - J.z) * Math.min(1, g * 1.6); } else { J.z += (q.f - J.z) * g; J.x += (alvo - J.x) * Math.min(1, g * 1.6); }
    const noFim = v && (v * q.s > 0 ? q.z - o.base < .01 : o.base - q.a < .01), anda = Math.abs(v) > .1 && !noFim; if (anda) o.lado = Math.sign(v); o.preso = mira && !c.baixo && !canto; J.vx = anda ? q.tx * v : 0; J.vz = anda ? q.tz * v : 0;
    return { v: Math.abs(anda ? v : 0), a: mira ? yaw + Math.PI : anda ? Math.atan2(q.tx * v, q.tz * v) : Math.atan2(c.nx, c.nz) + o.lado * .0 };
  };
  return o;
}
