import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, RotateCcw, Send, Trophy } from "lucide-react";

import {
  DATA_SORTEIO,
  INSTAGRAM,
  PARTICIPANTES,
  PRAZO,
  corDoAvatar,
  indiceAleatorio,
  type Participante,
} from "@/lib/sorteio-participantes";
import { chuvaDeConfete, somDoGanhador, somTique } from "@/lib/comemoracao";

export const Route = createFileRoute("/sorteio")({
  head: () => ({
    meta: [
      { title: "Sorteio · Barbearia Welke" },
      { name: "description", content: "Sorteio do voucher de R$ 80 da Barbearia Welke." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Anton&family=Montserrat:wght@400;500;600;700;800&family=Roboto:wght@400;500&display=swap",
      },
    ],
  }),
  component: Sorteio,
});

const DURACAO_MS = 15_000;
const ALTURA_ITEM = 62;
const ITENS_NA_ROLETA = 160;
const CHAVE_HISTORICO = "welke-sorteio-historico-v2";

const TITULO = "'Anton', 'Bebas Neue', Impact, sans-serif";
const TEXTO = "'Montserrat', ui-sans-serif, system-ui, sans-serif";

type Sorteado = { nome: string; quando: string };
type Fase = "pronto" | "girando" | "resultado";

const prazoTexto = PRAZO.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
const diaSorteio = DATA_SORTEIO.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

function lerHistorico(): Sorteado[] {
  try {
    const s = localStorage.getItem(CHAVE_HISTORICO);
    if (s) return JSON.parse(s) as Sorteado[];
  } catch {
    /* sem armazenamento */
  }
  return [];
}

function salvarHistorico(h: Sorteado[]) {
  try {
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(h));
  } catch {
    /* sem armazenamento */
  }
}

/** Desacelera bem devagar no fim, como roleta de verdade. */
const desacelerar = (t: number) => 1 - Math.pow(1 - t, 5);

const RUIDO =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const CSS = `
.sx-pagina { position: relative; min-height: 100vh; overflow: hidden; color: #F2F2F2; font-family: ${TEXTO};
  background: radial-gradient(900px 700px at 50% 18%, #3A3A3A 0%, #222 45%, #141414 100%); }
.sx-pagina::before { content: ""; position: absolute; inset: 0; background-image: ${RUIDO}; pointer-events: none; z-index: 0; }
.sx-luz { position: absolute; width: 140%; height: 70px; left: -20%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.05), transparent);
  transform: rotate(-35deg); pointer-events: none; animation: sx-luz 9s linear infinite; z-index: 0; }
@keyframes sx-luz { from { top: -20%; } to { top: 120%; } }
.sx-selo { position: absolute; pointer-events: none; z-index: 0; filter: drop-shadow(0 18px 30px rgba(0,0,0,.55)); }
.sx-selo .sx-dentes { animation: sx-girar 26s linear infinite; }
.sx-selo .sx-check { animation: sx-flutuar 5s ease-in-out infinite; }
.sx-girando .sx-selo .sx-dentes { animation-duration: 3s; }
@keyframes sx-girar { to { transform: rotate(360deg); } }
@keyframes sx-flutuar { 0%,100% { transform: translateY(0) rotate(-8deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
.sx-titulo { font-family: ${TITULO}; font-weight: 400; font-size: clamp(92px, 27vw, 168px); line-height: 1; padding-top: .06em; letter-spacing: -1px; margin: 0;
  background: linear-gradient(180deg, #FFFFFF 0%, #E6E6E6 38%, #8C8C8C 62%, #F4F4F4 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 10px 22px rgba(0,0,0,.6)); animation: sx-respirar 6s ease-in-out infinite; }
.sx-titulo.sx-longo { font-size: clamp(60px, 18.5vw, 120px); }
.sx-girando .sx-titulo { animation: sx-brilho 1.1s linear infinite; background-size: 100% 200%; }
@keyframes sx-respirar { 0%,100% { transform: scale(1); } 50% { transform: scale(1.025); } }
@keyframes sx-brilho { from { background-position: 0 0; } to { background-position: 0 200%; } }
.sx-entrar { animation: sx-entrar .8s cubic-bezier(.2,1.2,.4,1) both; }
@keyframes sx-entrar { from { opacity: 0; transform: translateY(24px) scale(.96); } to { opacity: 1; transform: none; } }
.sx-voucher { animation: sx-boiar 5.5s ease-in-out infinite; transform-origin: 50% 60%; }
@keyframes sx-boiar { 0%,100% { transform: translateY(0) rotate(-1.2deg); } 50% { transform: translateY(-8px) rotate(1.2deg); } }
.sx-pop { animation: sx-pop .7s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes sx-pop { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
.sx-botao { transition: transform .15s ease, box-shadow .2s ease; }
.sx-botao:not(:disabled):hover { transform: translateY(-2px); }
.sx-botao:not(:disabled):active { transform: scale(.98); }
.sx-pulsar:not(:disabled) { animation: sx-pulsar 2.2s ease-in-out infinite; }
@keyframes sx-pulsar { 0%,100% { box-shadow: 0 0 0 0 rgba(255,255,255,.35); } 60% { box-shadow: 0 0 0 14px rgba(255,255,255,0); } }
@media (prefers-reduced-motion: reduce) { .sx-pagina *, .sx-pagina::before { animation: none !important; } }
`;

/** Selo dentado com check, como os do pôster. */
function Selo({ tamanho, style }: { tamanho: number; style: CSSProperties }) {
  const pontas = 18;
  const pts: string[] = [];
  for (let i = 0; i < pontas * 2; i++) {
    const a = (Math.PI * i) / pontas;
    const r = i % 2 === 0 ? 50 : 44;
    pts.push(`${(60 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <div className="sx-selo" style={{ width: tamanho, height: tamanho, ...style }}>
      <svg className="sx-dentes" viewBox="0 0 120 120" width={tamanho} height={tamanho} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="sx-selo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4A4A4A" />
            <stop offset="1" stopColor="#1A1A1A" />
          </linearGradient>
        </defs>
        <polygon points={pts.join(" ")} fill="url(#sx-selo-g)" stroke="#555" strokeWidth=".6" strokeLinejoin="round" />
      </svg>
      <svg className="sx-check" viewBox="0 0 120 120" width={tamanho} height={tamanho} style={{ position: "absolute", inset: 0 }}>
        <path
          d="M38 62 L54 78 L86 42"
          fill="none"
          stroke="#F5F5F5"
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 6px 6px rgba(0,0,0,.5))" }}
        />
      </svg>
    </div>
  );
}

/** Voucher em formato de ticket, no lugar das fotos de produto do pôster. */
function Voucher({ compacto = false }: { compacto?: boolean }) {
  const canhoto = compacto ? 74 : 92;
  const furo = (lado: "top" | "bottom"): CSSProperties => ({
    position: "absolute",
    [lado]: -13,
    right: canhoto - 13,
    width: 26,
    height: 26,
    borderRadius: "50%",
    background: "#262626",
  });
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        maxWidth: compacto ? 360 : 430,
        background: "linear-gradient(140deg, #FFFFFF 0%, #EDEDED 55%, #D9D9D9 100%)",
        color: "#151515",
        borderRadius: 22,
        boxShadow: "0 24px 50px rgba(0,0,0,.55), inset 0 1px 0 #fff",
        boxSizing: "border-box",
        textAlign: "left",
      }}
    >
      <div style={{ flex: 1, padding: compacto ? "16px 18px" : "22px 22px 20px", display: "grid", gap: compacto ? 4 : 8, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              background: "#151515",
              color: "#fff",
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 2,
              padding: "4px 10px",
              borderRadius: 999,
            }}
          >
            VOUCHER
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#555" }}>VALE-PRESENTE</span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 4, lineHeight: 0.9 }}>
          <span style={{ fontFamily: TITULO, fontSize: compacto ? 26 : 34, marginTop: compacto ? 6 : 8 }}>R$</span>
          <span style={{ fontFamily: TITULO, fontSize: compacto ? 70 : 96, letterSpacing: -1 }}>80</span>
          <span style={{ fontFamily: TITULO, fontSize: compacto ? 26 : 34, marginTop: compacto ? 6 : 8 }}>,00</span>
        </div>
        <div style={{ fontSize: compacto ? 13 : 15, fontWeight: 700 }}>Barbearia Welke</div>
        <div style={{ fontSize: compacto ? 11 : 12, color: "#555", fontWeight: 500, lineHeight: 1.45 }}>
          Para gastar em qualquer serviço.
          <br />
          Agende e use até <strong style={{ color: "#151515" }}>{prazoTexto}</strong>.
        </div>
      </div>
      <div
        style={{
          width: canhoto,
          borderLeft: "2px dashed #BDBDBD",
          display: "grid",
          placeItems: "center",
          padding: "12px 0",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            fontFamily: TITULO,
            fontSize: compacto ? 18 : 24,
            letterSpacing: 3,
            color: "#151515",
          }}
        >
          WELKE · 1 GANHADOR
        </div>
      </div>
      <span style={furo("top")} />
      <span style={furo("bottom")} />
    </div>
  );
}

function Pilula({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        border: "2px solid rgba(255,255,255,.75)",
        borderRadius: 22,
        padding: "12px 22px",
        textAlign: "center",
        fontSize: "clamp(15px, 4.2vw, 19px)",
        lineHeight: 1.35,
        background: "rgba(0,0,0,.18)",
        boxShadow: "0 0 0 1px rgba(0,0,0,.4), inset 0 0 18px rgba(255,255,255,.04)",
        width: "100%",
        maxWidth: 470,
        boxSizing: "border-box",
      }}
    >
      {children}
    </div>
  );
}

function Rodape() {
  return (
    <footer
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: "12px 18px",
        fontSize: 13,
        color: "#DADADA",
      }}
    >
      <span style={{ border: "1.5px solid #DADADA", borderRadius: 10, padding: "5px 12px", fontWeight: 800, letterSpacing: 1, fontSize: 12 }}>
        WELKE
      </span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <Heart size={15} />
        <Send size={15} />
        <MessageCircle size={15} />
        <Bookmark size={15} />
        <strong style={{ marginLeft: 4, fontWeight: 600, letterSpacing: 0.5 }}>{INSTAGRAM}</strong>
      </span>
    </footer>
  );
}

function Avatar({ p, tamanho }: { p: Participante | undefined; tamanho: number }) {
  const [erro, setErro] = useState(false);
  useEffect(() => setErro(false), [p?.foto]);
  const base: CSSProperties = {
    width: tamanho,
    height: tamanho,
    borderRadius: "50%",
    flexShrink: 0,
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
    color: "#fff",
    fontSize: tamanho * 0.46,
    fontWeight: 500,
    fontFamily: "Roboto, Arial, sans-serif",
    background: p ? corDoAvatar(p.nome) : "#3A3A3A",
  };
  if (p?.foto && !erro) {
    return (
      <div style={base}>
        <img src={p.foto} alt={p.nome} onError={() => setErro(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    );
  }
  return <div style={base}>{p ? (p.nome.match(/\p{L}|\p{N}/u)?.[0] ?? "?").toUpperCase() : "?"}</div>;
}

function Roleta({ itens, posicao }: { itens: Participante[]; posicao: number }) {
  const visiveis = 5;
  const centro = Math.floor(visiveis / 2);
  const atual = Math.round(posicao);
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 430,
        height: ALTURA_ITEM * visiveis,
        overflow: "hidden",
        borderRadius: 26,
        background: "linear-gradient(180deg, #1B1B1B, #2A2A2A 50%, #1B1B1B)",
        border: "2px solid rgba(255,255,255,.18)",
        boxShadow: "0 24px 50px rgba(0,0,0,.55)",
        WebkitMaskImage: "linear-gradient(transparent, #000 28%, #000 72%, transparent)",
        maskImage: "linear-gradient(transparent, #000 28%, #000 72%, transparent)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 10,
          right: 10,
          top: centro * ALTURA_ITEM,
          height: ALTURA_ITEM,
          borderRadius: 16,
          background: "linear-gradient(140deg, #FFFFFF, #DCDCDC)",
          boxShadow: "0 8px 24px rgba(0,0,0,.5)",
        }}
      />
      <div style={{ transform: `translateY(${-(posicao * ALTURA_ITEM) + centro * ALTURA_ITEM}px)`, willChange: "transform" }}>
        {itens.map((p, i) => (
          <div
            key={i}
            style={{
              position: "relative",
              height: ALTURA_ITEM,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 24px",
              fontFamily: TITULO,
              fontSize: i === atual ? 30 : 24,
              letterSpacing: 0.5,
              textTransform: "uppercase",
              color: i === atual ? "#151515" : "rgba(255,255,255,.55)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {p.nome}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Cartão do ganhador no formato de uma avaliação do Google. */
function CartaoAvaliacao({ p }: { p: Participante }) {
  return (
    <div
      className="sx-pop"
      style={{
        width: "100%",
        maxWidth: 470,
        boxSizing: "border-box",
        textAlign: "left",
        background: "#2D2E31",
        color: "#E3E3E3",
        borderRadius: 24,
        padding: "20px 20px 22px",
        fontFamily: "Roboto, Arial, sans-serif",
        boxShadow: "0 0 0 2px rgba(255,255,255,.55), 0 24px 60px rgba(0,0,0,.6)",
        display: "grid",
        gap: 14,
        animationDelay: ".25s",
      }}
    >
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <Avatar p={p} tamanho={56} />
        <div style={{ minWidth: 0, display: "grid", gap: 2 }}>
          <div style={{ fontSize: 20, lineHeight: 1.25, overflowWrap: "anywhere" }}>{p.nome}</div>
          {p.info && <div style={{ fontSize: 15, color: "#9AA0A6" }}>{p.info}</div>}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px" }}>
        <span style={{ color: "#FBBC04", fontSize: 20, letterSpacing: 1, lineHeight: 1 }} aria-label="5 estrelas">
          ★★★★★
        </span>
        {p.quando && <span style={{ color: "#9AA0A6", fontSize: 15 }}>{p.quando}</span>}
        <span style={{ background: "#3C4043", borderRadius: 999, padding: "4px 12px", fontSize: 14, fontWeight: 500 }}>Nova</span>
      </div>
      {p.texto && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{p.texto}</p>}
    </div>
  );
}

function Sorteio() {
  const [fase, setFase] = useState<Fase>("pronto");
  const [roleta, setRoleta] = useState<Participante[]>([]);
  const [posicao, setPosicao] = useState(0);
  const [restante, setRestante] = useState(DURACAO_MS);
  const [ganhador, setGanhador] = useState<Participante | null>(null);
  const [historico, setHistorico] = useState<Sorteado[]>([]);
  const [semRepetir, setSemRepetir] = useState(true);
  const quadro = useRef<number | null>(null);

  useEffect(() => setHistorico(lerHistorico()), []);
  useEffect(
    () => () => {
      if (quadro.current) cancelAnimationFrame(quadro.current);
    },
    [],
  );

  const jaSorteados = new Set(historico.map((h) => h.nome));
  const aptos = semRepetir ? PARTICIPANTES.filter((p) => !jaSorteados.has(p.nome)) : PARTICIPANTES;
  const encerrado = new Date() > PRAZO;

  function girar() {
    if (fase === "girando" || aptos.length === 0) return;
    const vencedor = aptos[indiceAleatorio(aptos.length)]!;

    // Fita da roleta: nomes embaralhados e o ganhador na posição final.
    const fita: Participante[] = [];
    for (let i = 0; i < ITENS_NA_ROLETA - 1; i++) fita.push(PARTICIPANTES[indiceAleatorio(PARTICIPANTES.length)]!);
    fita.push(vencedor);
    for (let i = 0; i < 3; i++) fita.push(PARTICIPANTES[indiceAleatorio(PARTICIPANTES.length)]!);

    const alvo = ITENS_NA_ROLETA - 1;
    setRoleta(fita);
    setGanhador(null);
    setPosicao(0);
    setFase("girando");
    window.scrollTo({ top: 0, behavior: "smooth" });

    const inicio = performance.now();
    let ultimoItem = 0;
    let ultimoTique = 0;
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / DURACAO_MS);
      const p = desacelerar(t) * alvo;
      setPosicao(p);
      setRestante(Math.max(0, DURACAO_MS - (agora - inicio)));
      const item = Math.floor(p + 0.5);
      if (item !== ultimoItem && agora - ultimoTique > 45) {
        somTique();
        ultimoTique = agora;
      }
      ultimoItem = item;
      if (t < 1) {
        quadro.current = requestAnimationFrame(passo);
        return;
      }
      setGanhador(vencedor);
      setFase("resultado");
      const novo = [{ nome: vencedor.nome, quando: new Date().toISOString() }, ...lerHistorico()];
      setHistorico(novo);
      salvarHistorico(novo);
      somDoGanhador();
      chuvaDeConfete();
    };
    quadro.current = requestAnimationFrame(passo);
  }

  function limparHistorico() {
    if (!window.confirm("Apagar o histórico de sorteados?")) return;
    setHistorico([]);
    salvarHistorico([]);
  }

  const segundos = Math.ceil(restante / 1000);
  const atual = roleta[Math.round(posicao)];

  return (
    <main className={`sx-pagina ${fase === "girando" ? "sx-girando" : ""}`}>
      <style>{CSS}</style>
      <div className="sx-luz" />
      <Selo tamanho={190} style={{ top: -40, right: -50 }} />
      <Selo tamanho={150} style={{ bottom: 40, left: -55 }} />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: 560,
          margin: "0 auto",
          padding: "56px 16px 36px",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: 26,
          justifyItems: "center",
          textAlign: "center",
        }}
      >
        <header style={{ display: "grid", gap: 10, justifyItems: "center" }}>
          <h1 className={`sx-titulo ${fase === "resultado" ? "sx-longo" : ""}`}>{fase === "resultado" ? "PARABÉNS" : "SORTEIO"}</h1>
          <p
            style={{
              margin: 0,
              fontWeight: 800,
              fontSize: "clamp(14px, 4.3vw, 21px)",
              letterSpacing: 0.5,
              textTransform: "uppercase",
              textShadow: "0 3px 10px rgba(0,0,0,.5)",
            }}
          >
            {fase === "girando"
              ? `Sorteando… ${segundos}s`
              : fase === "resultado"
                ? "Temos um ganhador!"
                : "Um prêmio incrível esperando por você!"}
          </p>
        </header>

        {fase === "pronto" && (
          <div className="sx-entrar" style={{ width: "100%", display: "grid", justifyItems: "center" }}>
            <div className="sx-voucher" style={{ width: "100%", display: "grid", justifyItems: "center" }}>
              <Voucher />
            </div>
          </div>
        )}

        {fase === "girando" && (
          <div className="sx-entrar" style={{ width: "100%", display: "grid", gap: 18, justifyItems: "center" }}>
            <Avatar p={atual} tamanho={84} />
            <Roleta itens={roleta} posicao={posicao} />
          </div>
        )}

        {fase === "resultado" && ganhador && (
          <div style={{ width: "100%", display: "grid", gap: 20, justifyItems: "center" }}>
            <CartaoAvaliacao p={ganhador} />
            <h2
              className="sx-pop"
              style={{
                margin: 0,
                fontFamily: TITULO,
                fontWeight: 400,
                fontSize: "clamp(30px, 9vw, 46px)",
                lineHeight: 1.05,
                textTransform: "uppercase",
                animationDelay: ".45s",
                overflowWrap: "anywhere",
              }}
            >
              {ganhador.nome}
              <br />
              <span style={{ color: "#BDBDBD" }}>ganhou o sorteio! 🎉</span>
            </h2>
            <div className="sx-pop" style={{ width: "100%", display: "grid", justifyItems: "center", animationDelay: ".65s" }}>
              <Voucher compacto />
            </div>
          </div>
        )}

        <Pilula>
          O sorteio acontecerá <strong>hoje, {diaSorteio}</strong>
          <br />
          Consulte as <strong>regras com os profissionais</strong>
        </Pilula>

        <button
          className={`sx-botao ${fase === "pronto" ? "sx-pulsar" : ""}`}
          onClick={girar}
          disabled={fase === "girando" || aptos.length === 0}
          style={{
            width: "100%",
            maxWidth: 380,
            padding: "18px 24px",
            borderRadius: 999,
            border: "none",
            cursor: fase === "girando" ? "default" : "pointer",
            fontFamily: TITULO,
            fontSize: 24,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "#111",
            background: fase === "girando" || aptos.length === 0 ? "rgba(255,255,255,.35)" : "linear-gradient(180deg, #FFFFFF, #CFCFCF)",
            boxShadow: "0 12px 30px rgba(0,0,0,.5), inset 0 -3px 0 rgba(0,0,0,.15)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
          }}
        >
          {fase === "resultado" && <RotateCcw size={20} />}
          {fase === "girando" ? "Girando…" : fase === "resultado" ? "Sortear de novo" : "Iniciar sorteio"}
        </button>

        <div style={{ display: "grid", gap: 8, justifyItems: "center", fontSize: 13, color: "#A8A8A8" }}>
          <span>
            {PARTICIPANTES.length} participantes · {aptos.length} na disputa
          </span>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={semRepetir}
              onChange={(e) => setSemRepetir(e.target.checked)}
              disabled={fase === "girando"}
              style={{ accentColor: "#EDEDED" }}
            />
            Não repetir quem já foi sorteado
          </label>
          {aptos.length === 0 && <span>Todos já foram sorteados. Desmarque a opção acima ou apague o histórico.</span>}
          {encerrado && <span style={{ color: "#F0A58A" }}>Atenção: o prazo do voucher ({prazoTexto}) já passou.</span>}
        </div>

        {historico.length > 0 && fase !== "girando" && (
          <section
            style={{
              width: "100%",
              maxWidth: 470,
              boxSizing: "border-box",
              background: "rgba(0,0,0,.25)",
              border: "1px solid rgba(255,255,255,.14)",
              borderRadius: 20,
              padding: "14px 18px",
              display: "grid",
              gap: 8,
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}>
                <Trophy size={16} /> Sorteados
              </strong>
              <button
                onClick={limparHistorico}
                style={{
                  background: "none",
                  border: "none",
                  color: "#A8A8A8",
                  fontSize: 12,
                  cursor: "pointer",
                  fontFamily: TEXTO,
                  textDecoration: "underline",
                }}
              >
                Apagar histórico
              </button>
            </div>
            {historico.map((h, i) => (
              <div key={h.quando} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, gap: 12 }}>
                <span>
                  {historico.length - i}º · {h.nome}
                </span>
                <span style={{ color: "#A8A8A8", whiteSpace: "nowrap" }}>
                  {new Date(h.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </section>
        )}

        <Rodape />
      </div>
    </main>
  );
}
