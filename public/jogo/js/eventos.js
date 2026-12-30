// Acontecimentos do mundo. Quem faz algo avisa aqui; quem está por perto decide se percebeu.
// Cada evento: { tipo, x, z, som (alcance em m), visao (alcance em m), perigo 0 a 1, grave 0 a 1, autor, vitima, crime }
export const CRIMES = { // pontos: quanto pesa para a polícia. teto: sozinho não passa desse nível
  arma_exposta: { nome: 'homem armado', pontos: 1.5, teto: 2 }, ameaca: { nome: 'ameaça com arma', pontos: 3, teto: 3 }, direcao: { nome: 'direção perigosa', pontos: 1, teto: 2 },
  agressao: { nome: 'agressão', pontos: 2, teto: 2 }, arrombamento: { nome: 'arrombamento de carro', pontos: 2, teto: 2 }, roubo_carro: { nome: 'roubo de veículo', pontos: 3.5, teto: 3 },
  tiros: { nome: 'tiros', pontos: 3.5, teto: 4 }, assalto: { nome: 'assalto a loja', pontos: 5, teto: 4 }, roubo_pessoa: { nome: 'assalto a pessoa', pontos: 3.5, teto: 3 }, atropelamento: { nome: 'atropelamento', pontos: 3, teto: 3 }, homicidio: { nome: 'homicídio', pontos: 8, teto: 5 },
  resistencia: { nome: 'fuga da polícia', pontos: 2, teto: 3 }, contra_policia: { nome: 'ataque à polícia', pontos: 8, teto: 5 }, morte_policial: { nome: 'morte de policial', pontos: 16, teto: 6 },
};
export function criarEventos() {
  const ouvintes = {}, recentes = [];
  return { recentes, ouvir(tipo, f) { (ouvintes[tipo] ??= []).push(f); }, emitir(e) { this.antes?.(e); recentes.push(e); if (recentes.length > 40) recentes.shift(); for (const t of [e.tipo, '*']) for (const f of ouvintes[t] || []) f(e); return e; } };
}
