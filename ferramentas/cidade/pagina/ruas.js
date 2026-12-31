// Traçado das ruas: eixo e meia largura.
export const RUAS = { ns: [{ c: -76, m: 5 }, { c: 0, m: 8.5 }, { c: 76, m: 5 }], lo: [{ c: -88, m: 5 }, { c: 0, m: 5 }, { c: 88, m: 5 }], X: [-138, 138], Z: [-150, 150] };
// faixas onde os carros andam (posição de lado e sentido) e onde fica a linha que divide
export const FAIXAS = { ns: { '-76': [[-79.05, 1], [-75.15, -1]], 0: [[-1.7, 1], [-4.75, 1], [1.7, -1], [4.75, -1]], 76: [[72.95, 1], [76.85, -1]] }, lo: [[.9, 1], [-3.05, -1]], meio: { '-76': -77.1, 76: 74.9 }, meioLo: -1.08 };
