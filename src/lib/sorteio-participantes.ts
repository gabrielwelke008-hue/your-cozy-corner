// Participantes do sorteio do voucher de R$ 80 (avaliações no Google).
//
// Para colocar a foto de alguém: salve a imagem em `public/sorteio/` e preencha
// `foto` com o caminho, por exemplo: { nome: "Thaís Cabral", foto: "/sorteio/thais-cabral.jpg" }.
// Sem foto, a tela mostra as iniciais da pessoa.

export type Participante = {
  nome: string;
  foto?: string;
  /** Linha abaixo do nome, como no Google: "1 avaliação", "Local Guide · 17 avaliações". */
  info?: string;
  /** Quando avaliou, como aparece no Google. */
  quando?: string;
  /** Comentário da avaliação. */
  texto?: string;
};

export const PREMIO = "Voucher de R$\u00a080";
/** Último dia para o ganhador agendar e usar o voucher. */
export const PRAZO = new Date(2026, 11, 16, 23, 59, 59); // 16/12/2026
/** Dia em que o sorteio acontece. */
export const DATA_SORTEIO = new Date(2026, 11, 3); // 03/12/2026
export const INSTAGRAM = "@WELKEBARBERSPA";

export const PARTICIPANTES: Participante[] = [
  { nome: "Natann5_nk", info: "1 avaliação", quando: "6 horas atrás", texto: "Melhor barbeiro de p.a city" },
  { nome: "Manoel Machado Morais", quando: "12 horas atrás", texto: "A recepção extraordinária, excelente profissional. Indico muito." },
  { nome: "Danilo Mkt", info: "1 avaliação", quando: "um dia atrás", texto: "So corto com o Gabriel á anos! Barba e cabelo só com ele! 👏👏" },
  { nome: "João Elias", info: "1 avaliação", quando: "2 dias atrás", texto: "excelente profissional, ótimo tratamento, e serviço de qualidade" },
  { nome: "Pedro Rodrigues", quando: "2 dias atrás" },
  { nome: "Esdras Bitencourt", quando: "uma semana atrás" },
  { nome: "Iure nascimento da silva", info: "1 avaliação", quando: "uma semana atrás" },
  { nome: "Thaís Cabral", info: "1 avaliação", quando: "uma semana atrás", texto: "Trabalho impecável! Gostei muito do trabalho, local aconchegante e atendimento ótimo. Se eu fosse indicar, com certeza seria essa barbearia." },
  { nome: "Biel Welke", quando: "uma semana atrás" },
  { nome: "Pratas 007", info: "1 avaliação", quando: "uma semana atrás", texto: "Barbearia top de linha!" },
  { nome: "Maria Lucia Alcântara Mota", info: "1 avaliação", quando: "uma semana atrás" },
  { nome: "Helio Leite", info: "3 avaliações", quando: "uma semana atrás", texto: "Diferenciado! Profissional top" },
  { nome: "Bernardo Gomes", info: "1 avaliação", quando: "uma semana atrás", texto: "Excelente!" },
  { nome: "Edson Junior", info: "1 avaliação", quando: "uma semana atrás", texto: "Experiência top, mãos de fada😏💥💥" },
  { nome: "Ninhu Silva", quando: "uma semana atrás" },
  { nome: "jean charles", quando: "uma semana atrás" },
  { nome: "Cleiton Isaias", quando: "uma semana atrás" },
  { nome: "Leu Eloi", info: "2 avaliações", quando: "uma semana atrás", texto: "Sem dúvidas está um dos melhores de Paulo Afonso. O ambiente é super aconchegante, você se sente literalmente em casa. Atendimento admirável, e o corte de cabelo é show de bola." },
  { nome: "Esmeralda Silva", quando: "uma semana atrás" },
  { nome: "Wesley Ramos", info: "Local Guide · 17 avaliações · 2 fotos", quando: "uma semana atrás", texto: "Melhor barbearia da região, em serviço, conforte e inovação, recomendo !!" },
  { nome: "Joao Vitor", quando: "uma semana atrás" },
  { nome: "Pedro henrique Santos de Moraes", quando: "uma semana atrás" },
  { nome: "Vladevi Vasconcelos", quando: "uma semana atrás" },
  { nome: "MUERT3 OFC", info: "1 avaliação", quando: "uma semana atrás", texto: "Muito boa" },
  { nome: "Saulo Vitor", info: "1 avaliação", quando: "uma semana atrás", texto: "Corta muito bem" },
  { nome: "Mariana Souza", quando: "uma semana atrás" },
  { nome: "Felipe Gabriel", info: "2 avaliações", quando: "uma semana atrás", texto: "Incrível, lugar aconchegante, serviço de qualidade e profissionais de qualidade" },
  { nome: "Thauan Genoveze", quando: "uma semana atrás" },
  { nome: "Thauan Henrigue", info: "1 avaliação", quando: "uma semana atrás", texto: "Experiência muito boa, atendimento top e qualificado" },
  { nome: "Márcio Aurélio", info: "1 avaliação", quando: "uma semana atrás", texto: "Ótimo atendimento e qualidade" },
  { nome: "yago", info: "1 avaliação", quando: "uma semana atrás", texto: "Muito boa! O atendimento é excelente, rápido e eficiente!" },
  { nome: "José gomes canal de jogos", info: "1 avaliação", quando: "uma semana atrás", texto: "Melhor barbearia de Paulo Afonso🔥🔥" },
  { nome: "Nilson Edmilson", info: "Local Guide · 52 avaliações · 7 fotos", quando: "uma semana atrás", texto: "O salão está cada dia melhor, com vários serviços, sem falar no ótimo atendimento de toda equipe!" },
  { nome: "Wagner Bartolomeu Jr.", info: "3 avaliações", quando: "uma semana atrás", texto: "Corto desde o Natal, nunca fui em um barbeiro que me deu uma atenção como a quele me deu no natal. Então só por isso e pela qualidade do corte, me convenceu a sempre cortar com ele" },
  { nome: "Davi Cavalcante", info: "1 avaliação", quando: "uma semana atrás" },
  { nome: "Lima", info: "1 avaliação", quando: "2 semanas atrás", texto: "A melhor barbearia de PA sem dúvidas" },
  { nome: "Ademilson Santos Nascimento", info: "1 avaliação", quando: "2 semanas atrás", texto: "Muito bom gostei bastante" },
  { nome: "LAMPIÃO", info: "1 avaliação · 1 foto", quando: "2 semanas atrás", texto: "Uma barbearia muito excelente e também um local muito aconchegante que proporciona um bom estar para os clientes" },
  { nome: "Jon Santos", info: "1 avaliação", quando: "2 semanas atrás", texto: "A MELHOR BARBEARIA DE PA" },
  { nome: "Anthony Eduardo", info: "1 avaliação", quando: "2 semanas atrás", texto: "Excelente" },
  { nome: "Carlos Medeiros", info: "4 avaliações · 3 fotos", quando: "2 semanas atrás", texto: "Lugar fantástico , nível hard , padrão nível elevadíssimo" },
  { nome: "Marluce Ramos", info: "3 avaliações · 2 fotos", quando: "2 semanas atrás", texto: "Super confortável, e ótimo atendimento." },
  { nome: "Alan Amorim", info: "1 avaliação", quando: "2 semanas atrás", texto: "Atendimento top! recomendo demais 👏🏻" },
  { nome: "Irlan Mateus", info: "2 avaliações · 11 fotos", quando: "2 semanas atrás", texto: "Atendimento e qualidade. O barbearia é muito bonita, as experiências são sempre magníficas" },
  { nome: "Pedro Lucas", info: "1 avaliação", quando: "2 semanas atrás", texto: "top dms recomendo mt" },
  { nome: "Moisés Nato", info: "1 avaliação · 1 foto", quando: "2 semanas atrás", texto: "Atendimento de qualidade com um ambiente super agradável" },
  { nome: "Sem nada Pra fazer", info: "1 avaliação", quando: "2 semanas atrás", texto: "O melhor da cidade ✔️" },
  { nome: "Luiz Gustavo", info: "2 avaliações", quando: "2 semanas atrás", texto: "Melhor barbearia, hospitalidade massa e a melhor qualidade." },
  { nome: "Gessé Almeida", quando: "2 semanas atrás" },
  { nome: "Leojunior Bastos", info: "1 avaliação", quando: "2 semanas atrás", texto: "Excelente atendimento, corte impecável e ambiente muito agradável. Recomendo!" },
  { nome: "Everson Pereira", info: "3 avaliações · 1 foto", quando: "2 semanas atrás", texto: "Atendimento rápido, prático, aconchegante, moderno" },
  { nome: "Jeferson de Almeida Barbosa", info: "1 avaliação · 7 fotos", quando: "2 semanas atrás", texto: "Ótima experiência, lugar agradável e moderno!" },
  { nome: "João Pedro Almeida", info: "1 avaliação", quando: "2 semanas atrás", texto: "O barbeiro é excelente" },
  { nome: "Marco Aurelio C", info: "2 avaliações", quando: "2 semanas atrás", texto: "Muito bom" },
  { nome: "Kurtz" },
];

/** Índice aleatório justo (usa o gerador criptográfico do navegador). */
export function indiceAleatorio(total: number): number {
  if (total <= 0) throw new Error("Nenhum participante");
  const c = globalThis.crypto;
  if (!c?.getRandomValues) return Math.floor(Math.random() * total);
  const limite = Math.floor(0x1_0000_0000 / total) * total; // evita viés do módulo
  const buf = new Uint32Array(1);
  do c.getRandomValues(buf);
  while (buf[0]! >= limite);
  return buf[0]! % total;
}

/** Cor do círculo com a letra, no estilo dos avatares do Google. */
const CORES_AVATAR = ["#7B1FA2", "#1976D2", "#388E3C", "#E64A19", "#5D4037", "#0097A7", "#C2185B", "#455A64", "#F57C00", "#512DA8"];
export function corDoAvatar(nome: string): string {
  let h = 0;
  for (const ch of nome) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return CORES_AVATAR[h % CORES_AVATAR.length]!;
}

export function iniciais(nome: string): string {
  const partes = nome.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const a = partes[0]![0] ?? "";
  const b = partes.length > 1 ? (partes.at(-1)![0] ?? "") : (partes[0]![1] ?? "");
  return (a + b).toUpperCase();
}
