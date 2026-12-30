// Quem fala, fala só com a voz: não há balão nem legenda na tela.
export function criarFalas(cam) {
  const api = { vozes: null, dizer(p, texto) { api.vozes?.falar(p, texto, cam); p.falou = texto; }, atualizar() { api.vozes?.atualizar(); } }; return api;
}
