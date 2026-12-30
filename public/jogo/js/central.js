// Central da polícia: ocorrências, o que se sabe do suspeito, nível de procurado e regiões quentes.
// Regra principal: aqui não entra nada que ninguém viu, filmou ou contou.
import { CRIMES } from './eventos.js';

export const NIVEIS = [null,
  { nome: 'Suspeita', viaturas: 1, vmax: 14, some: 24, raio: 45 },
  { nome: 'Procurado', viaturas: 2, vmax: 25, some: 36, raio: 80 },
  { nome: 'Perseguição', viaturas: 3, vmax: 31, some: 55, raio: 115, antecipa: true, cerco: true },
  { nome: 'Operação', viaturas: 4, vmax: 38, some: 80, raio: 160, antecipa: true, cerco: true, bloqueio: true },
  { nome: 'Caçada', viaturas: 5, vmax: 44, some: 115, raio: 230, antecipa: true, cerco: true, bloqueio: true, varre: true, taticas: 1 },
  { nome: 'Ameaça máxima', viaturas: 6, vmax: 48, some: 170, raio: 320, antecipa: true, cerco: true, bloqueio: true, varre: true, taticas: 3, espinhos: true }];
const DEGRAUS = [0, 1, 3, 7, 13, 22, 36], ZONA = 124, VALIDADE = 480;

export function criarCentral(eventos, avisar = () => {}) {
  const c = { t: 0, nivel: 0, pontos: 0, fase: 'nada', ocorrencias: [], ficha: {}, rastro: null, semVer: 0, historico: 0, presos: 0, zonas: new Map(), visto: false, antigo: 0, buscaRaio: 0, armado: 0 }; let id = 0, foge = 0;
  const zona = (x, z) => { const i = Math.round(x / ZONA), j = Math.round(z / ZONA), k = i + ',' + j; let q = c.zonas.get(k); if (!q) c.zonas.set(k, q = { k, x: i * ZONA, z: j * ZONA, lado: ZONA, ocorrencias: [], quenteAte: 0, conhecidos: [], unidades: 0, rotas: [] }); return q; };
  c.zona = zona; c.quente = (x, z) => zona(x, z).quenteAte > c.t; c.quentes = () => [...c.zonas.values()].filter(z => z.quenteAte > c.t);

  // Um crime aconteceu. Só vira ocorrência da polícia quando alguém relata.
  c.registrar = e => {
    const v = c.ocorrencias.find(o => o.tipo === e.crime && !o.fechada && c.t - o.ultima < 20 && Math.hypot(o.x - e.x, o.z - e.z) < 45); if (v) { v.ultima = c.t; v.vezes++; v.x = e.x; v.z = e.z; return v; }
    const o = { id: ++id, tipo: e.crime, nome: CRIMES[e.crime].nome, x: e.x, z: e.z, hora: c.t, ultima: c.t, vezes: 1, conhecida: false, envolvidos: 1, fatos: {}, direcao: null, testemunhas: [], cameras: [], gravacoes: [], local: false }; c.ocorrencias.push(o); if (c.ocorrencias.length > 60) c.ocorrencias.shift(); return o;
  };
  eventos.antes = e => { if (e.crime) c.ultima = e.oc = c.registrar(e); };

  // Junta uma informação à ficha. Cada item tem estado próprio e envelhece sozinho.
  function juntar(alvo, nome, valor, certeza, fonte) {
    const a = alvo[nome], igual = a && (nome === 'veiculo' ? a.valor.tipo === valor.tipo && a.valor.cor === valor.cor : a.valor === valor), forte = fonte === 'policial' || certeza >= .85;
    if (igual) { if (nome === 'veiculo' && valor.id) a.valor.id = valor.id; a.n++; a.certeza = Math.max(a.certeza, certeza); a.t = c.t; if (a.estado !== 'confirmada' && (forte || a.n > 1)) a.estado = 'confirmada'; if (a.estado === 'abandonado' && fonte === 'policial') a.estado = 'confirmada'; return; }
    if (a && !forte && a.certeza >= certeza && a.estado !== 'abandonado') return; // palpite fraco não apaga informação melhor
    if (a && nome !== 'arma') (alvo.anteriores ??= []).push({ nome, ...a }); alvo[nome] = { valor: nome === 'veiculo' ? { ...valor } : valor, certeza, estado: forte ? 'confirmada' : 'incerta', t: c.t, n: 1, fonte };
  }
  function subir(o, peso = 1) {
    const q = CRIMES[o.tipo], reg = c.quente(o.x, o.z) ? 1.25 : 1, hist = 1 + Math.min(.5, c.historico * .06), antes = c.nivel; let p = q.pontos * peso * reg * hist, alvo = c.pontos + p; const teto = DEGRAUS[Math.min(6, q.teto + 1)] ?? 99;
    if (q.teto < 6) alvo = Math.max(c.pontos, Math.min(alvo, teto - .01)); c.pontos = alvo; nivelar(); return c.nivel > antes;
  }
  function nivelar() { let n = 0; for (let i = 1; i <= 6; i++) if (c.pontos >= DEGRAUS[i]) n = i; if (!['camisa', 'corpo', 'rosto', 'veiculo'].some(k => c.ficha[k])) n = Math.min(n, 1); if (n > c.nivel) { c.nivel = n; if (c.fase === 'nada') c.fase = n === 1 ? 'averiguar' : 'busca'; if (n > 1 && c.fase === 'averiguar') c.fase = 'busca'; } }

  // Alguém contou: testemunha, câmera, atendente ou policial. fatos = { nome: { valor, certeza } }
  c.relatar = (o, fatos, fonte, quem) => {
    const nova = !o.conhecida; o.conhecida = true; o.fonte ??= fonte; if (fonte === 'testemunha') o.testemunhas.push(quem); if (fonte === 'camera') o.cameras.push(quem); if (fatos.direcao) { o.direcao = fatos.direcao.valor; }
    let novidade = false; for (const k in fatos) if (k !== 'direcao') { const a = c.ficha[k]; if (!a || k === 'veiculo' && a.valor.cor !== fatos[k].valor.cor || a.valor !== fatos[k].valor && k !== 'veiculo') novidade = true; juntar(o.fatos, k, fatos[k].valor, fatos[k].certeza, fonte); juntar(c.ficha, k, fatos[k].valor, fatos[k].certeza, fonte); }
    const z = zona(o.x, o.z); if (nova) { z.ocorrencias.push(o.id); if (z.ocorrencias.length > 12) z.ocorrencias.shift(); c.historico++; subir(o); if (!c.rastro || c.rastro.t < o.ultima) { c.rastro = { x: o.x, z: o.z, vx: 0, vz: 0, t: o.ultima, fonte }; if (o.direcao !== null) c.rastro.rumo = o.direcao; } c.semVer = Math.min(c.semVer, 4); } else nivelar();
    z.quenteAte = Math.max(z.quenteAte, c.t + 60 + 40 * c.nivel); z.conhecidos = Object.keys(o.fatos); if (o.direcao !== null) z.rotas = [o.direcao]; if (nova || novidade) avisar(nova ? `${{ testemunha: 'Testemunha ligou', camera: 'Câmera registrou', atendente: 'Atendente ligou', policial: 'A polícia viu' }[fonte]}: ${o.nome}` : `Nova informação: ${c.procuram()}`); return novidade;
  };

  const val = k => { const f = c.ficha[k]; return f && c.t - f.t < VALIDADE && f.estado !== 'abandonado' ? f : null; };
  c.sabe = val;
  c.procuram = () => { const l = [], v = val('veiculo'), s = val('camisa'), k = val('corpo'); if (v) l.push(`${{ sedan: 'sedã', esportivo: 'esportivo', moto: 'moto', picape: 'picape', viatura: 'viatura' }[v.valor.tipo]} ${v.valor.tipo === 'viatura' ? 'roubada' : v.valor.tipo === 'moto' || v.valor.tipo === 'picape' ? v.valor.cor.replace(/o$/, 'a') : v.valor.cor}`); if (s) l.push(`${/^(moletom|jaqueta|paletó|macacão)/.test(s.valor) ? '' : 'camisa '}${s.valor}${s.estado === 'incerta' ? '?' : ''}`); if (!s && k) l.push(k.valor); if (val('arma')) l.push('armado'); return l.length ? l.join(', ') : 'suspeito sem descrição'; };
  // Quanto a pessoa à vista combina com a ficha (0 a 1). Usa só o que dá para ver nessa distância.
  c.reconhece = (desc, d) => {
    let pe = 0; const s = val('camisa'), p = val('calca'), k = val('corpo'), r = val('rosto'), a = val('arma'); if (s && d < 45) pe += s.valor === desc.camisa ? (s.estado === 'confirmada' ? .45 : .35) : -.1; if (p && d < 22 && p.valor === desc.calca) pe += .1; if (k && d < 20 && k.valor === desc.corpo) pe += .2; if (r && d < 10 && desc.rosto === r.valor) pe += .6; if (a && d < 28 && desc.arma === a.valor) pe += .2; pe = Math.max(0, pe);
    if (!desc.veiculo) return Math.min(1, pe); let q = 0; const v = val('veiculo'); if (v && v.valor.tipo === desc.veiculo.tipo && v.valor.cor === desc.veiculo.cor) q = v.valor.id === desc.veiculo.id && d < 22 ? 1 : d < 60 ? .55 : 0;
    return Math.min(1, q + (desc.aberto ? pe : d < 12 ? pe * .6 : 0));
  };
  // Policial (ou câmera pública) está vendo o suspeito agora
  c.avistar = (J, desc, fonte, d = 10) => {
    if (fonte === 'policial') { const novo = {}; if (desc.veiculo) { const a = c.ficha.veiculo; if (d < 40) novo.veiculo = desc.veiculo; if (a && a.valor.id && a.valor.id !== desc.veiculo.id) a.estado = 'abandonado'; } else { const a = c.ficha.veiculo; if (a && a.estado !== 'abandonado' && c.visto) a.estado = 'abandonado'; }
      if (!desc.veiculo || desc.aberto || d < 9) { if (d < 35) novo.camisa = desc.camisa; if (d < 20) novo.calca = desc.calca, novo.corpo = desc.corpo; if (d < 8 && desc.rosto) novo.rosto = desc.rosto; if (desc.arma && d < 28) novo.arma = desc.arma; } for (const k in novo) juntar(c.ficha, k, novo[k], 1, 'policial'); }
    c.rastro = { x: J.x, z: J.z, vx: J.vx || 0, vz: J.vz || 0, t: c.t, fonte }; c.semVer = 0; if (fonte === 'policial') c.visto = true; if (c.nivel && c.fase !== 'perseguicao' && fonte === 'policial') { c.fase = 'perseguicao'; }
  };
  // Carro procurado achado vazio: o carro sai da lista, a descrição da pessoa continua valendo
  c.acharCarro = v => { const f = c.ficha.veiculo; if (!f || f.estado === 'abandonado') return; f.estado = 'abandonado'; c.rastro = { x: v.x, z: v.z, vx: 0, vz: 0, t: c.t, fonte: 'carro' }; c.semVer = Math.min(c.semVer, 6); avisar('A polícia achou o carro vazio'); };
  c.reabrir = () => { c.nivel = Math.max(1, Math.min(4, (c.antigo || 2) - 1)); c.pontos = Math.max(c.pontos, DEGRAUS[c.nivel]); c.fase = 'busca'; c.semVer = 0; avisar('A polícia te reconheceu'); };
  c.suspeitar = (x, z) => { if (c.nivel) return; c.nivel = 1; c.pontos = Math.max(c.pontos, 1); c.fase = 'averiguar'; c.rastro = { x, z, vx: 0, vz: 0, t: c.t, fonte: 'policial' }; c.semVer = 0; };
  function encerrar(aviso = 'Você despistou a polícia') { const n = c.nivel; c.noLocal = false; if (!n) return; if (c.rastro) { const z = zona(c.rastro.x, c.rastro.z); z.quenteAte = Math.max(z.quenteAte, c.t + 90 + 50 * n); } for (const o of c.ocorrencias) if (o.conhecida && !o.fechada) { const z = zona(o.x, o.z); z.quenteAte = Math.max(z.quenteAte, c.t + 60 + 50 * n); o.fechada = true; } c.antigo = n; c.nivel = 0; c.pontos = 0; c.fase = 'nada'; c.visto = false; c.buscaRaio = 0; foge = 0; if (aviso) avisar(aviso); }
  c.encerrar = encerrar;
  c.limpar = () => { encerrar(null); for (const o of c.ocorrencias) o.conhecida = o.fechada = true; c.ficha = {}; c.rastro = null; c.antigo = 0; for (const z of c.zonas.values()) z.quenteAte = 0; c.presos++; };

  c.atualizar = (dt, J) => {
    c.t += dt; c.visto = c.semVer < 1 && c.fase === 'perseguicao'; c.armado = Math.max(0, c.armado - dt); if (!c.nivel) return; const N = NIVEIS[c.nivel]; c.semVer += dt * (c.fase === 'averiguar' && !c.noLocal ? .3 : 1);
    if (c.visto) { c.buscaRaio = 0; if (c.nivel >= 2 && Math.hypot(J.vx || 0, J.vz || 0) > 2.5 && (foge += dt) > 14) { foge = 0; const o = c.registrar({ crime: 'resistencia', x: J.x, z: J.z }); o.conhecida ? subir(o) : c.relatar(o, {}, 'policial'); } }
    else { if (c.fase === 'perseguicao' && c.semVer > 3) c.fase = 'busca'; c.buscaRaio = Math.min(N.raio, 22 + c.semVer * 5); if (c.semVer > N.some) encerrar(c.fase === 'averiguar' ? 'A polícia foi embora' : 'Você despistou a polícia'); }
  };
  eventos.ouvir('*', e => { if (e.tipo === 'tiro' && e.autor === 'jogador') c.armado = 14; });
  return c;
}
