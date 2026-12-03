// Padrão de Limpeza Welke — conteúdo das tarefas do checklist diário.

export type Tarefa = {
  id: string;
  titulo: string;
  area: string;
  minutos: number;
  materiais: string[];
  passos: string[];
  cuidados: string[];
};

export const REGRAS_DE_OURO: { titulo: string; texto: string }[] = [
  { titulo: "De cima para baixo", texto: "Sempre comece pelo alto. A sujeira cai e o chão fica por último." },
  { titulo: "Seco antes do úmido", texto: "Tire poeira e cabelo primeiro. Depois use pano úmido." },
  { titulo: "Um produto por vez", texto: "Nunca misture produtos. Use um, enxágue, e só depois outro." },
  { titulo: "Cada pano no seu lugar", texto: "Use panos separados para cada área. Pano do banheiro não sai do banheiro." },
];

export const TAREFAS: Tarefa[] = [
  {
    id: "espelhos",
    titulo: "Limpar os 3 espelhos",
    area: "Salão",
    minutos: 10,
    materiais: [
      "Limpa-vidros",
      "2 panos de microfibra (um para limpar, um para secar)",
      "Espanador",
    ],
    passos: [
      "Tire a poeira da moldura com o espanador.",
      "Borrife o limpa-vidros no pano, não direto no espelho.",
      "Limpe de cima para baixo, em movimentos em “S”.",
      "Passe o pano seco até sumir todas as marcas.",
      "Olhe o espelho de lado, contra a luz, para conferir.",
      "Repita nos outros dois espelhos.",
    ],
    cuidados: [
      "Não borrife direto: o produto escorre e mancha a moldura e a bancada.",
      "Não use papel ou jornal, eles soltam fiapos.",
    ],
  },
  {
    id: "porta-vidro",
    titulo: "Limpar a porta de vidro",
    area: "Entrada",
    minutos: 10,
    materiais: [
      "Limpa-vidros",
      "2 panos de microfibra (limpar e secar)",
      "Álcool 70% para o puxador",
      "Rodo pequeno de vidro (se tiver)",
    ],
    passos: [
      "Comece pelo lado de dentro, de cima para baixo.",
      "Borrife o produto no pano e limpe todo o vidro.",
      "Seque com o pano seco ou com o rodo, sempre de cima para baixo.",
      "Repita do lado de fora.",
      "Limpe o puxador com álcool 70%, onde ficam as digitais.",
      "Confira contra a luz se não ficaram marcas.",
    ],
    cuidados: [
      "Não use esponja áspera ou palha de aço: risca o vidro.",
      "A parte de baixo costuma ser a mais suja: deixe para o final da passada.",
    ],
  },
  {
    id: "bancada",
    titulo: "Limpar a bancada resistente à água",
    area: "Salão",
    minutos: 10,
    materiais: [
      "Borrifador com detergente neutro diluído em água",
      "Pano de microfibra",
      "Pano seco",
      "Álcool 70%",
    ],
    passos: [
      "Desligue e retire tudo da bancada: máquinas, pentes, frascos.",
      "Recolha os cabelos com o pano seco, puxando para uma pá.",
      "Borrife o detergente e passe o pano do fundo para a frente.",
      "Passe o pano úmido só com água para tirar o detergente.",
      "Seque bem toda a superfície.",
      "Finalize com álcool 70% e deixe secar.",
      "Recoloque os itens limpos e alinhados.",
    ],
    cuidados: [
      "Máquinas sempre desligadas e longe da água.",
      "Não use cloro nem produto abrasivo: mancha a bancada.",
      "Mesmo resistente, não deixe água parada nas bordas.",
    ],
  },
  {
    id: "cafeteira-prateleira",
    titulo: "Tirar poeira da cafeteira e da prateleira",
    area: "Área do café",
    minutos: 8,
    materiais: [
      "Espanador",
      "Pano de microfibra seco",
      "Pano de microfibra levemente úmido (só água)",
    ],
    passos: [
      "Desligue a cafeteira da tomada e espere esfriar.",
      "Retire os objetos da prateleira.",
      "Tire a poeira da prateleira de cima para baixo.",
      "Passe o pano úmido e seque em seguida.",
      "Limpe a cafeteira por fora com o pano úmido e seque.",
      "Recoloque os objetos alinhados e ligue a cafeteira.",
    ],
    cuidados: [
      "Nunca molhe a parte elétrica nem a tomada.",
      "Não use produto com cheiro forte perto do café.",
      "Use panos só desta área e do bebedouro.",
    ],
  },
  {
    id: "poltrona",
    titulo: "Limpar a poltrona do barbeiro",
    area: "Salão",
    minutos: 10,
    materiais: [
      "Escova macia ou aspirador",
      "Pano úmido com detergente neutro",
      "Pano seco",
      "Álcool 70% (só para as partes de metal)",
    ],
    passos: [
      "Retire os cabelos com a escova ou aspirador, inclusive nas dobras e costuras.",
      "Siga de cima para baixo: apoio de cabeça, encosto, assento e braços.",
      "Passe o pano úmido com detergente em todo o estofado.",
      "Seque na hora com o pano seco.",
      "Limpe as partes de metal com álcool 70%.",
      "Por último, limpe a base e o pedal.",
    ],
    cuidados: [
      "Não encharque o estofado.",
      "Não passe álcool no couro sintético: resseca e racha.",
      "Ninguém senta antes de secar.",
    ],
  },
  {
    id: "recepcao",
    titulo: "Organizar a recepção",
    area: "Recepção",
    minutos: 10,
    materiais: [
      "Saco de lixo",
      "Pano úmido",
      "Pano seco",
      "Álcool 70%",
    ],
    passos: [
      "Recolha copos, papéis e lixo. Esvazie a lixeira.",
      "Tire a poeira de cima para baixo: quadros, balcão, sofá.",
      "Limpe o balcão com o pano úmido e seque.",
      "Passe álcool em maçanetas, canetas e pontos de toque.",
      "Limpe a maquininha de cartão com pano apenas levemente úmido.",
      "Alinhe almofadas, revistas e cadeiras.",
      "Pare na porta e olhe a recepção como um cliente veria.",
    ],
    cuidados: [
      "Nunca borrife produto em eletrônicos.",
      "Não mexa em papéis do caixa, apenas alinhe.",
    ],
  },
  {
    id: "bebedouro",
    titulo: "Limpar o bebedouro",
    area: "Área do café",
    minutos: 8,
    materiais: [
      "Pano de microfibra exclusivo do bebedouro e da cafeteira",
      "Detergente neutro",
      "Escovinha de uso exclusivo do bebedouro",
      "Álcool 70%",
    ],
    passos: [
      "Retire a bandeja de água e lave com detergente.",
      "Limpe a parte de fora de cima para baixo com o pano.",
      "Limpe as torneiras com a escovinha.",
      "Passe álcool 70% por fora das torneiras e deixe secar.",
      "Seque tudo e recoloque a bandeja.",
      "Reponha os copos.",
    ],
    cuidados: [
      "Não use cloro nem sapólio no bebedouro.",
      "O pano do bebedouro nunca pode vir do banheiro.",
    ],
  },
  {
    id: "banheiro",
    titulo: "Limpar o banheiro completo",
    area: "Banheiro",
    minutos: 20,
    materiais: [
      "Kit exclusivo do banheiro: luvas, pano, balde e escova sanitária",
      "Desinfetante",
      "Água sanitária (somente no vaso, sozinha)",
      "Limpa-vidros e 1 pano guardado só para o espelho do banheiro",
      "Reposição: papel higiênico, papel toalha e sabonete",
    ],
    passos: [
      "Coloque as luvas e deixe a porta aberta para ventilar.",
      "Recolha o lixo e troque o saco.",
      "Aplique o produto dentro do vaso e deixe agir.",
      "Enquanto age, limpe de cima para baixo: espelho, prateleiras, pia e torneira.",
      "Esfregue o vaso por dentro com a escova e dê descarga.",
      "Limpe por fora do vaso: tampa, assento e base, com o pano do kit do banheiro.",
      "Limpe o piso por último, do fundo para a porta.",
      "Reponha papel higiênico, papel toalha e sabonete.",
      "Lave o kit do banheiro, guarde separado e lave as mãos.",
    ],
    cuidados: [
      "NUNCA misture água sanitária com desinfetante, multiuso, vinagre ou amônia: forma gás tóxico.",
      "Use um produto, enxágue com água, e só então use outro.",
      "Nada do kit do banheiro sai do banheiro.",
    ],
  },
  {
    id: "varrer",
    titulo: "Varrer a barbearia",
    area: "Piso",
    minutos: 10,
    materiais: [
      "Vassoura de cerdas macias",
      "Pá",
      "Escovinha para cantos",
      "Saco de lixo",
    ],
    passos: [
      "Só comece depois de limpar espelhos, bancadas e poltrona.",
      "Afaste lixeiras e cadeiras leves.",
      "Varra do fundo para a porta, com movimentos curtos.",
      "Capriche embaixo das poltronas, bancadas e nos cantos.",
      "Junte o cabelo em montes e recolha com a pá.",
      "Coloque no saco de lixo e feche bem.",
    ],
    cuidados: [
      "Não varra com força: espalha cabelo nas superfícies já limpas.",
      "Cabelo nunca vai para o ralo.",
    ],
  },
  {
    id: "piso",
    titulo: "Limpar o piso de cerâmica",
    area: "Piso",
    minutos: 15,
    materiais: [
      "Balde e rodo",
      "Pano de chão do salão (nunca o do banheiro)",
      "Detergente neutro ou limpador de piso",
      "Placa de “piso molhado”",
    ],
    passos: [
      "Faça somente depois de varrer.",
      "Coloque a placa de piso molhado.",
      "Dilua o produto no balde conforme o rótulo.",
      "Passe o pano do fundo para a porta, sem pisar no que já limpou.",
      "Troque a água quando ficar escura.",
      "Deixe secar bem antes de liberar a passagem.",
    ],
    cuidados: [
      "Excesso de produto deixa o piso grudento e escorregadio.",
      "Não use cera nem óleo na cerâmica.",
      "Não misture produtos no balde.",
    ],
  },
];
