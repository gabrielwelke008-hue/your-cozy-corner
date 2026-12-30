// Roda de armas e itens: 8 espaços em volta, com duas abas. O jogo fica quase parado enquanto ela está aberta.
import { svg } from './icones.js';
const LUGAR = [[0, -114], [132, -60], [166, 2], [132, 64], [0, 118], [-132, 64], [-166, 2], [-132, -60]];

// abas: { armas: () => [8 espaços], itens: () => [...] }. Espaço: { nome, sub, qtd, foto, icone, cor, ativo, vazio, usar } ; usar() devolve true para fechar ou uma função que monta outra lista
export function criarRoda({ abas, aoAbrir, aoFechar }) {
  const $ = i => document.getElementById(i), caixa = $('roda'), o = { aberta: false, aba: 'armas' }; let sub = null, foco = null;
  function desenhar() {
    for (const k of ['armas', 'itens']) $('r' + k).setAttribute('aria-pressed', o.aba === k); const l = (sub || abas[o.aba])(); if (sub) l[4] = { nome: 'Voltar', sub: '', icone: 'volta', usar: () => { sub = null; } };
    const ativo = l.find(q => q?.ativo); if (!foco) foco = ativo || null; $('rcentro').innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = foco?.nome || ''; s.textContent = foco?.sub || ''; $('rcentro').append(b, s);
    $('rlugares').replaceChildren(...LUGAR.map(([x, y], i) => { const q = l[i], d = document.createElement('button'); d.style.transform = `translate(${x}px,${y}px)`; if (!q) { d.className = 'nada'; d.innerHTML = svg('mais'); d.disabled = true; d.setAttribute('aria-label', 'Vazio'); return d; }
      d.className = (q.ativo ? 'on ' : '') + (q.vazio ? 'vazio' : ''); d.setAttribute('aria-label', q.nome + (q.sub ? ', ' + q.sub : '')); if (q.foto) { const m = new Image(); m.src = q.foto; m.alt = ''; d.append(m); } else { d.innerHTML = svg(q.icone); if (q.cor) { d.firstChild.style.fill = q.cor; d.firstChild.classList.add('cor'); } } if (q.qtd !== undefined) { const n = document.createElement('small'); n.textContent = q.qtd; d.append(n); }
      d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { foco = q; b.textContent = q.nome; s.textContent = q.sub || ''; } });
      d.addEventListener('click', () => { const r = q.usar?.(); if (r === true) return o.fechar(); if (typeof r === 'function') { sub = r; foco = null; } else foco = q.usar ? null : q; if (!sub && !foco) { const n = abas[o.aba]()[i]; foco = n; } desenhar(); }); return d; }));
  }
  o.abrir = (aba = o.aba) => { if (o.aberta) return; o.aberta = true; o.aba = aba; sub = foco = null; caixa.hidden = false; document.exitPointerLock?.(); aoAbrir?.(); desenhar(); };
  o.fechar = () => { if (!o.aberta) return; o.aberta = false; caixa.hidden = true; aoFechar?.(); }; o.desenhar = desenhar;
  for (const k of ['armas', 'itens']) $('r' + k).addEventListener('click', () => { o.aba = k; sub = foco = null; desenhar(); }); $('rfecha').addEventListener('click', o.fechar); caixa.addEventListener('pointerdown', e => { if (e.target === caixa || e.target === $('rlugares')) o.fechar(); });
  return o;
}
