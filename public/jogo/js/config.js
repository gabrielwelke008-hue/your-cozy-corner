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
  luz: { sol: 0xffbf7a, forcaSol: 5.2, ambiente: 0.8, direcao: [0.24, 0.33, -1], exposicao: 0.8, neblina: 0xb98a72, neblinaPerto: 12, neblinaLonge: 330 },
  imagem: { brilho: 0.55, raios: 0.5, saturacao: 1.1 },
  mundo: { semente: 11, passo: 62, quadra: 46, raioQuadras: 2, limite: 99 },
  pedestres: 9,
  transito: 5,
  qualidade: { nivel: 2, dprMax: 1.5, sombra: 2048, grama: 11000 },
};
