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
  pedestres: 16,
  transito: 10,
  transitoVia: 18,
  vida: { dinheiro: 500, fomeMinutos: 14, lanche: 15, litro: 3 },
  roubo: { trancados: 0.6, arrombar: 3, ligacao: 2, puxar: 1.3 }, // segundos
  qualidade: { nivel: 2, dprMax: 1.5, sombra: 2048, grama: 11000, amostras: 4, visao: 290, folhas: 17, carroFino: 60 },
};

// Celular: mesma cidade, menos trabalho para a placa de vídeo.
if (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) {
  Object.assign(CONFIG.qualidade, { nivel: 1, dprMax: 1.35, sombra: 1024, grama: 3500, amostras: 2, visao: 200, folhas: 11, carroFino: 28 });
  CONFIG.pedestres = 10; CONFIG.transito = 7; CONFIG.transitoVia = 10; CONFIG.luz.neblinaLonge = 240;
}
