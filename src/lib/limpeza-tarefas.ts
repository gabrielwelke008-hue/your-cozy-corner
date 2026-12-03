// Padrão de Limpeza Welke — conteúdo das tarefas do checklist diário.

export type Tarefa = {
  id: string;
  titulo: string;
  area: string;
  minutos: number;
  materiais: string[];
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
    cuidados: [
      "Máquinas sempre desligadas e longe da água.",
      "Não use cloro nem produto abrasivo: mancha a bancada.",
      "Mesmo resistente, não deixe água parada nas bordas.",
    ],
  },
  {
    id: "prateleira-produtos",
    titulo: "Tirar poeira da prateleira de produtos",
    area: "Salão",
    minutos: 8,
    materiais: [
      "Espanador",
      "Pano de microfibra seco",
      "Pano de microfibra levemente úmido (só água)",
    ],
    cuidados: [
      "Não molhe os rótulos nem as embalagens de papel.",
      "Coloque os produtos de volta só com a prateleira seca.",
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
      "Pano de microfibra exclusivo do bebedouro",
      "Detergente neutro",
      "Escovinha de uso exclusivo do bebedouro",
      "Álcool 70%",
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
    cuidados: [
      "Excesso de produto deixa o piso grudento e escorregadio.",
      "Não use cera nem óleo na cerâmica.",
      "Não misture produtos no balde.",
    ],
  },
];
