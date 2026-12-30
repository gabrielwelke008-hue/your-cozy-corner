// Tudo que dá para ajustar sem mexer no resto do jogo.
export const CONFIG = {
  jogador: {
    altura: 1.8, raio: 0.32,
    andar: 1.6, trotar: 3.3, correr: 5.6, aceleracao: 7.5, giro: 10.5,
    pulo: 6.1, gravidade: 16,
    cores: { camisa: 0xe9e4d8, calca: 0x7389ab },
  },
  camera: { distancia: 3.7, altura: 1.55, lado: 0.35, fov: 62, sensibilidade: 0.0052 },
  luz: { sol: 0xffbf7a, forcaSol: 5.2, ambiente: 0.8, direcao: [0.24, 0.33, -1], exposicao: 0.8, neblina: 0xb9857c, neblinaPerto: 12, neblinaLonge: 330 },
  imagem: { brilho: 0.55, raios: 0.5, saturacao: 1.1 },
  mundo: { semente: 11, passo: 62, quadra: 46, raioQuadras: 4, limite: 285,
    // quadras [coluna, linha] contando da praça, que é [0, 0]
    // cada bairro tem o seu posto, loja de armas e delegacia, separados para a rua entre eles poder subir e descer
    postos: [[1, 1], [-1, -3], [3, -1], [3, 3], [-3, 1]], armas: [[-1, 1], [-3, -3], [3, -3], [1, 3], [-1, 3]], centro: [2, -3], campo: [1, 0], delegacias: [[-3, -1], [1, -3], [3, 1], [-3, 3], [0, 4]] },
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
  // [nome, como a polícia descreve, cor, preço, peça do modelo, tinge?] — sem tinge a cor é só a do botão
  roupas: [['Camisa bege', 'bege', 0xe9e4d8, 0, 'camiseta', 1], ['Camisa preta', 'preta', 0x1e1f24, 40, 'camiseta', 1], ['Camisa azul', 'azul', 0x2f5f9e, 40, 'camiseta', 1], ['Camisa vermelha', 'vermelha', 0xa8281e, 40, 'camiseta', 1], ['Camisa verde', 'verde', 0x3d6b45, 40, 'camiseta', 1], ['Camisa branca', 'branca', 0xf6f6f2, 40, 'camiseta', 1],
    ['Camisa 10', 'amarela', 0xe8bd2a, 80, 'time'], ['Cavada preta', 'cavada preta', 0x24252a, 40, 'regata', 1], ['Cavada branca', 'cavada branca', 0xf0f0ec, 40, 'regata', 1], ['Manga longa vinho', 'vinho', 0x7a2630, 60, 'manga', 1], ['Manga longa cinza', 'cinza', 0x8b9096, 60, 'manga', 1], ['Social listrada', 'listrada', 0x5a2029, 90, 'botao'], ['Jaqueta militar', 'jaqueta verde', 0x4a5240, 220, 'jaqueta'], ['Paletó', 'paletó preto', 0x2a2724, 450, 'paleto'], ['Macacão', 'macacão azul', 0x5d8fce, 120, 'macacao']],
  calcas: [['Calça jeans', 'jeans', 0x8fb0dc, 0, 'jeans', 1], ['Calça preta', 'preta', 0x44454c, 50, 'jeans', 1], ['Calça cáqui', 'cáqui', 0xd8b87c, 50, 'jeans', 1], ['Jeans claro', 'jeans claro', 0xd4e4fa, 60, 'jeans', 1], ['Calça social', 'social', 0x2a2724, 180, 'social'], ['Bermuda bege', 'bermuda bege', 0xe0cda4, 45, 'bermuda', 1], ['Bermuda jeans', 'bermuda jeans', 0x9dbfe8, 45, 'bermuda', 1], ['Bermuda preta', 'bermuda preta', 0x44454c, 45, 'bermuda', 1]],
  sapatos: [['Tênis branco', '', 0xf2f2f0, 0, 'tenis', 1], ['Tênis preto', '', 0x33343a, 70, 'tenis', 1], ['Tênis vermelho', '', 0xc23a2c, 70, 'tenis', 1], ['Tênis azul', '', 0x4a78c4, 70, 'tenis', 1], ['Bota marrom', '', 0x8a6040, 110, 'bota', 1], ['Sapato social', '', 0x2a2724, 140, 'sapato']],
  cabelos: [['Franja', '', 0, 0, 'franja'], ['Arrepiado', '', 0, 0, 'curto'], ['De lado', '', 0, 0, 'lado'], ['Para trás', '', 0, 0, 'tras'], ['Black power', '', 0, 0, 'black'], ['Rabo de cavalo', '', 0, 0, 'rabo'], ['Degradê', '', 0, 0, null, 1], ['Careca', '', 0, 0, null, 0]],
  coresCabelo: [['Castanho', '', 0x4e3324], ['Preto', '', 0x1c1614], ['Castanho claro', '', 0x80573a], ['Loiro', '', 0xc79a56], ['Ruivo', '', 0x8c3a1c], ['Grisalho', '', 0x8a8783], ['Azul', '', 0x2c4f8f]],
  peles: [['Clara', '', 0xffffff], ['Morena clara', '', 0xe0c0a6], ['Morena', '', 0xb98c6c], ['Parda', '', 0x8f6248], ['Negra', '', 0x623f2e]],
  // máscara esconde o rosto; moletom com capuz troca a descrição da roupa. [nome, como a polícia descreve, cor, preço, caveira]
  mascaras: [['Máscara preta', 'preta', 0x1b1c20, 30], ['Máscara de caveira', 'de caveira', 0x17181b, 60], ['Máscara vermelha', 'vermelha', 0x8e1f1a, 30]],
  moletons: [['Moletom preto', 'preto', 0x1d1e22, 90], ['Moletom cinza', 'cinza', 0x7d8085, 90], ['Moletom vinho', 'vinho', 0x5c1a22, 90], ['Moletom azul', 'azul', 0x24406b, 90]],
  itens: { curativo: 40, colete: 250, granada: 120, galao: 60, maxGranada: 5, maxItem: 6, litros: 20 },
  // energia: gasta correndo e volta parado; a fome diminui o máximo. foco: câmera lenta, em segundos cheia e para voltar
  corpo: { gasta: 3.4, volta: 9, foco: 7, focoVolta: 50, lento: .38 },
  vida: { dinheiro: 500, fomeMinutos: 45, lanche: 15, litro: 3 },
  roubo: { trancados: 0.6, arrombar: 3, ligacao: 2, puxar: 1.3 }, // segundos
  qualidade: { nivel: 2, dprMax: 1.5, sombra: 2048, grama: 11000, amostras: 4, luzes: 4, carros: 150, visao: 290, folhas: 17, carroFino: 60 },
};

// Celular: mesma cidade, menos trabalho para a placa de vídeo.
if (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) {
  Object.assign(CONFIG.qualidade, { nivel: 1, dprMax: 1.35, sombra: 1024, grama: 3500, amostras: 2, luzes: 1, carros: 110, visao: 200, folhas: 11, carroFino: 28 });
  CONFIG.pedestres = 18; CONFIG.policiais = 8; CONFIG.transito = 24; CONFIG.transitoVia = 18; CONFIG.luz.neblinaLonge = 240;
}
