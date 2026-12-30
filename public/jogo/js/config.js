// Tudo que dá para ajustar sem mexer no resto do jogo.
export const CONFIG = {
  jogador: {
    altura: 1.8, raio: 0.32,
    andar: 1.55, correr: 5.2, aceleracao: 9, giro: 9,
    pulo: 6.1, gravidade: 16,
    cores: { LightGreen: 0xe9e4d8, Green: 0xd9d3c5, Brown: 0x33486b, Brown2: 0x26385a, Hair: 0x17110d, Eyebrows: 0x17110d, Skin: 0xa8734c, Black: 0xe8e4dc, Grey: 0xb23a2a },
    esconder: /^Backpack/,
  },
  camera: { distancia: 3.7, altura: 1.55, lado: 0.35, fov: 62, sensibilidade: 0.0052 },
  luz: { sol: 0xffbf7a, forcaSol: 5.2, ambiente: 0.8, direcao: [0.24, 0.33, -1], exposicao: 0.8, neblina: 0xb9857c, neblinaPerto: 12, neblinaLonge: 330 },
  imagem: { brilho: 0.55, raios: 0.5, saturacao: 1.1 },
  mundo: { semente: 11, passo: 62, quadra: 46, raioQuadras: 4, limite: 285,
    // quadras [coluna, linha] contando da praça, que é [0, 0]
    postos: [[1, 1], [-3, 2], [3, -1], [-1, -3], [2, 4], [-4, -1]], armas: [[-1, 1], [2, -2], [-3, -2], [3, 2], [-2, 4]], centro: [2, -3] },
  pedestres: 28, policiais: 9, viaturas: 6,
  transito: 34,
  transitoVia: 30,
  // saque: segundos para tirar das costas ou da cintura. abre: quanto o tiro espalha. caixaBalas/precoBalas: munição na loja
  armas: {
    pistola: { nome: 'Pistola', onde: 'Fica no coldre, no quadril', preco: 350, longa: false, pente: 12, dano: 40, chumbos: 1, cadencia: .24, abre: .006, coice: .012, alcance: 90, recarga: 1.3, saque: .55, caixaBalas: 24, precoBalas: 30 },
    doze: { nome: 'Calibre 12', onde: 'Fica nas costas, sempre à vista', preco: 900, longa: true, pente: 6, dano: 18, chumbos: 8, cadencia: .85, abre: .032, coice: .04, alcance: 45, recarga: 2.4, saque: .95, caixaBalas: 12, precoBalas: 60 },
    fuzil: { nome: 'Fuzil', onde: 'Fica nas costas, sempre à vista', preco: 1800, longa: true, pente: 30, dano: 36, chumbos: 1, cadencia: .115, abre: .011, coice: .009, alcance: 140, recarga: 2, saque: .95, caixaBalas: 30, precoBalas: 90 },
  },
  portaMalas: 4,
  lanches: [['Pão de queijo', 8, 20], ['Coxinha', 12, 32], ['Refrigerante', 7, 14], ['Marmita', 25, 75]], // nome, preço, quanto mata da fome
  assalto: { segundos: 6, conveniencia: [120, 280], armas: [300, 600], esperaMinutos: 5 },
  saude: { volta: 9, porSegundo: 7 }, // segundos sem apanhar até começar a melhorar
  roupas: [['Camisa bege', 'bege', 0xe9e4d8, 0], ['Camisa preta', 'preta', 0x1e1f24, 40], ['Camisa azul', 'azul', 0x2f5f9e, 40], ['Camisa vermelha', 'vermelha', 0xa8281e, 40], ['Camisa verde', 'verde', 0x3d6b45, 40], ['Camisa branca', 'branca', 0xf6f6f2, 40]],
  calcas: [['Calça jeans', 'jeans', 0x33486b, 0], ['Calça preta', 'preta', 0x1c1c20, 50], ['Calça cáqui', 'cáqui', 0x8a7449, 50]],
  vida: { dinheiro: 500, fomeMinutos: 14, lanche: 15, litro: 3 },
  roubo: { trancados: 0.6, arrombar: 3, ligacao: 2, puxar: 1.3 }, // segundos
  qualidade: { nivel: 2, dprMax: 1.5, sombra: 2048, grama: 11000, amostras: 4, luzes: 4, carros: 150, visao: 290, folhas: 17, carroFino: 60 },
};

// Celular: mesma cidade, menos trabalho para a placa de vídeo.
if (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) {
  Object.assign(CONFIG.qualidade, { nivel: 1, dprMax: 1.35, sombra: 1024, grama: 3500, amostras: 2, luzes: 1, carros: 110, visao: 200, folhas: 11, carroFino: 28 });
  CONFIG.pedestres = 18; CONFIG.policiais = 8; CONFIG.transito = 24; CONFIG.transitoVia = 18; CONFIG.luz.neblinaLonge = 240;
}
