// Participantes do sorteio do voucher de R$ 80 (avaliações no Google).
//
// Para colocar a foto de alguém: salve a imagem em `public/sorteio/` e preencha
// `foto` com o caminho, por exemplo: { nome: "Thaís Cabral", foto: "/sorteio/thais-cabral.jpg" }.
// Sem foto, a tela mostra as iniciais da pessoa.

export type Participante = { nome: string; foto?: string };

export const PREMIO = "Voucher de R$\u00a080";
/** Último dia para o ganhador agendar e usar o voucher. */
export const PRAZO = new Date(2026, 11, 16, 23, 59, 59); // 16/12/2026

export const PARTICIPANTES: Participante[] = [
  { nome: "Natann5_nk" },
  { nome: "Manoel Machado Morais" },
  { nome: "Danilo Mkt" },
  { nome: "João Elias" },
  { nome: "Pedro Rodrigues" },
  { nome: "Esdras Bitencourt" },
  { nome: "Iure nascimento da silva" },
  { nome: "Thaís Cabral" },
  { nome: "Biel Welke" },
  { nome: "Pratas 007" },
  { nome: "Maria Lucia Alcântara Mota" },
  { nome: "Helio Leite" },
  { nome: "Bernardo Gomes" },
  { nome: "Edson Junior" },
  { nome: "Ninhu Silva" },
  { nome: "jean charles" },
  { nome: "Cleiton Isaias" },
  { nome: "Leu Eloi" },
  { nome: "Esmeralda Silva" },
  { nome: "Wesley Ramos" },
  { nome: "Joao Vitor" },
  { nome: "Pedro henrique Santos de Moraes" },
  { nome: "Vladevi Vasconcelos" },
  { nome: "MUERT3 OFC" },
  { nome: "Saulo Vitor" },
  { nome: "Mariana Souza" },
  { nome: "Felipe Gabriel" },
  { nome: "Thauan Genoveze" },
  { nome: "Thauan Henrigue" },
  { nome: "Márcio Aurélio" },
  { nome: "yago" },
  { nome: "José gomes canal de jogos" },
  { nome: "Nilson Edmilson" },
  { nome: "Wagner Bartolomeu Jr." },
  { nome: "Davi Cavalcante" },
  { nome: "Lima" },
  { nome: "Ademilson Santos Nascimento" },
  { nome: "LAMPIÃO" },
  { nome: "Jon Santos" },
  { nome: "Anthony Eduardo" },
  { nome: "Carlos Medeiros" },
  { nome: "Marluce Ramos" },
  { nome: "Alan Amorim" },
  { nome: "Irlan Mateus" },
  { nome: "Pedro Lucas" },
  { nome: "Moisés Nato" },
  { nome: "Sem nada Pra fazer" },
  { nome: "Luiz Gustavo" },
  { nome: "Gessé Almeida" },
  { nome: "Leojunior Bastos" },
  { nome: "Everson Pereira" },
  { nome: "Jeferson de Almeida Barbosa" },
  { nome: "João Pedro Almeida" },
  { nome: "Marco Aurelio C" },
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

export function iniciais(nome: string): string {
  const partes = nome.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const a = partes[0]![0] ?? "";
  const b = partes.length > 1 ? (partes.at(-1)![0] ?? "") : (partes[0]![1] ?? "");
  return (a + b).toUpperCase();
}
