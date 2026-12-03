import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Gift, RotateCcw, Sparkles, Trophy, Users } from "lucide-react";

import {
  PARTICIPANTES,
  PRAZO,
  PREMIO,
  corDoAvatar,
  iniciais,
  indiceAleatorio,
  type Participante,
} from "@/lib/sorteio-participantes";
import { somComemoracao, somTique, soltarConfete } from "@/lib/comemoracao";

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
        href: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  component: Sorteio,
});

const DURACAO_MS = 15_000;
const ALTURA_ITEM = 64;
const ITENS_NA_ROLETA = 160;
const CHAVE_HISTORICO = "welke-sorteio-historico";

const C = {
  fundo: "#0E0C0A",
  cartao: "rgba(255,255,255,.04)",
  borda: "rgba(212,175,95,.22)",
  ouro: "#D4AF5F",
  ouroClaro: "#F1D99A",
  texto: "#F5F1E8",
  suave: "#A79D8A",
};
const FONTE = "'Poppins', ui-sans-serif, system-ui, sans-serif";
const CORES_CONFETE = ["#D4AF5F", "#F1D99A", "#FFFFFF", "#8C6A2A", "#F5F1E8"];

type Sorteado = { nome: string; quando: string };
type Fase = "pronto" | "girando" | "resultado";

const prazoTexto = PRAZO.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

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

function Foto({ p, tamanho }: { p: Participante | undefined; tamanho: number }) {
  const [erro, setErro] = useState(false);
  useEffect(() => setErro(false), [p?.foto]);
  const estilo: CSSProperties = {
    width: tamanho,
    height: tamanho,
    borderRadius: "50%",
    flexShrink: 0,
    border: `3px solid ${C.ouro}`,
    boxShadow: "0 0 0 6px rgba(212,175,95,.12), 0 18px 50px rgba(0,0,0,.5)",
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
    background: "linear-gradient(145deg, #2A2318, #15110C)",
    color: C.ouroClaro,
    fontWeight: 600,
    fontSize: tamanho * 0.34,
    letterSpacing: 1,
  };
  if (p?.foto && !erro) {
    return (
      <div style={estilo}>
        <img
          src={p.foto}
          alt={p.nome}
          onError={() => setErro(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    );
  }
  return <div style={estilo}>{p ? iniciais(p.nome) : "?"}</div>;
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
  useEffect(() => () => {
    if (quadro.current) cancelAnimationFrame(quadro.current);
  }, []);

  const jaSorteados = new Set(historico.map((h) => h.nome));
  const aptos = semRepetir ? PARTICIPANTES.filter((p) => !jaSorteados.has(p.nome)) : PARTICIPANTES;
  const encerrado = new Date() > PRAZO;

  function girar() {
    if (fase === "girando" || aptos.length === 0) return;
    const vencedor = aptos[indiceAleatorio(aptos.length)]!;

    // Monta a fita da roleta: nomes embaralhados e o ganhador no final.
    const fita: Participante[] = [];
    for (let i = 0; i < ITENS_NA_ROLETA - 1; i++) {
      fita.push(PARTICIPANTES[indiceAleatorio(PARTICIPANTES.length)]!);
    }
    fita.push(vencedor);
    // Alguns nomes depois do ganhador, para a roleta não parecer "vazia" embaixo.
    for (let i = 0; i < 3; i++) fita.push(PARTICIPANTES[indiceAleatorio(PARTICIPANTES.length)]!);

    const alvo = ITENS_NA_ROLETA - 1;
    setRoleta(fita);
    setGanhador(null);
    setPosicao(0);
    setFase("girando");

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
      somComemoracao();
      soltarConfete(4500, CORES_CONFETE);
    };
    quadro.current = requestAnimationFrame(passo);
  }

  function limparHistorico() {
    if (!window.confirm("Apagar o histórico de sorteados?")) return;
    setHistorico([]);
    salvarHistorico([]);
  }

  const atual = roleta[Math.round(posicao)] ?? (ganhador || undefined);
  const segundos = Math.ceil(restante / 1000);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: `radial-gradient(1200px 600px at 50% -10%, rgba(212,175,95,.16), transparent 60%), ${C.fundo}`,
        color: C.texto,
        fontFamily: FONTE,
        padding: "32px 16px 48px",
      }}
    >
      <div style={{ maxWidth: 560, margin: "0 auto", display: "grid", gap: 20 }}>
        <header style={{ textAlign: "center", display: "grid", gap: 8 }}>
          <span style={{ color: C.ouro, fontSize: 12, letterSpacing: 4, textTransform: "uppercase" }}>
            Barbearia Welke
          </span>
          <h1 style={{ fontSize: "clamp(28px, 7vw, 40px)", fontWeight: 700, margin: 0, lineHeight: 1.1 }}>
            Sorteio do <span style={{ color: C.ouro }}>{PREMIO}</span>
          </h1>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              justifyContent: "center",
              fontSize: 13,
              color: C.suave,
              marginTop: 4,
            }}
          >
            <Etiqueta icone={<Users size={14} />} texto={`${PARTICIPANTES.length} participantes`} />
            <Etiqueta icone={<CalendarClock size={14} />} texto={`Agendar e usar até ${prazoTexto}`} />
          </div>
        </header>

        {/* Área principal */}
        <section
          style={{
            background: C.cartao,
            border: `1px solid ${C.borda}`,
            borderRadius: 24,
            padding: "28px 20px",
            display: "grid",
            gap: 22,
            justifyItems: "center",
          }}
        >
          {fase === "resultado" && ganhador ? (
            <Resultado ganhador={ganhador} />
          ) : (
            <>
              <Foto p={fase === "girando" ? atual : undefined} tamanho={120} />
              <Roleta itens={roleta} posicao={posicao} parado={fase === "pronto"} />
              <div style={{ height: 20, color: C.suave, fontSize: 14 }}>
                {fase === "girando" ? `Sorteando… ${segundos}s` : `${aptos.length} na disputa`}
              </div>
            </>
          )}

          <button
            onClick={girar}
            disabled={fase === "girando" || aptos.length === 0}
            style={{
              width: "100%",
              maxWidth: 340,
              padding: "18px 24px",
              borderRadius: 999,
              border: "none",
              cursor: fase === "girando" ? "default" : "pointer",
              fontFamily: FONTE,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: 1,
              textTransform: "uppercase",
              color: "#1A140A",
              background:
                fase === "girando" || aptos.length === 0
                  ? "rgba(212,175,95,.35)"
                  : `linear-gradient(135deg, ${C.ouroClaro}, ${C.ouro})`,
              boxShadow: fase === "girando" ? "none" : "0 12px 36px rgba(212,175,95,.35)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            {fase === "resultado" ? <RotateCcw size={20} /> : <Sparkles size={20} />}
            {fase === "girando" ? "Girando…" : fase === "resultado" ? "Sortear de novo" : "Girar"}
          </button>

          {aptos.length === 0 && (
            <p style={{ margin: 0, color: C.suave, fontSize: 13, textAlign: "center" }}>
              Todos já foram sorteados. Desmarque "não repetir" ou apague o histórico.
            </p>
          )}
          {encerrado && (
            <p style={{ margin: 0, color: "#E8A07A", fontSize: 13, textAlign: "center" }}>
              Atenção: o prazo do voucher ({prazoTexto}) já passou.
            </p>
          )}

          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: C.suave }}>
            <input
              type="checkbox"
              checked={semRepetir}
              onChange={(e) => setSemRepetir(e.target.checked)}
              disabled={fase === "girando"}
              style={{ accentColor: C.ouro }}
            />
            Não repetir quem já foi sorteado
          </label>
        </section>

        {historico.length > 0 && (
          <section
            style={{
              background: C.cartao,
              border: `1px solid ${C.borda}`,
              borderRadius: 20,
              padding: "16px 18px",
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}>
                <Trophy size={16} color={C.ouro} /> Sorteados
              </strong>
              <button
                onClick={limparHistorico}
                style={{
                  background: "none",
                  border: "none",
                  color: C.suave,
                  fontSize: 12,
                  cursor: "pointer",
                  fontFamily: FONTE,
                  textDecoration: "underline",
                }}
              >
                Apagar histórico
              </button>
            </div>
            {historico.map((h, i) => (
              <div
                key={h.quando}
                style={{ display: "flex", justifyContent: "space-between", fontSize: 14, gap: 12 }}
              >
                <span>
                  {historico.length - i}º · {h.nome}
                </span>
                <span style={{ color: C.suave, whiteSpace: "nowrap" }}>
                  {new Date(h.quando).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function Etiqueta({ icone, texto }: { icone: ReactNode; texto: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        borderRadius: 999,
        border: `1px solid ${C.borda}`,
        background: "rgba(212,175,95,.06)",
      }}
    >
      {icone}
      {texto}
    </span>
  );
}

function Roleta({ itens, posicao, parado }: { itens: Participante[]; posicao: number; parado: boolean }) {
  const visiveis = 5;
  const centro = Math.floor(visiveis / 2);
  const lista = parado ? PARTICIPANTES.slice(0, visiveis) : itens;
  const deslocamento = parado ? 0 : -(posicao * ALTURA_ITEM) + centro * ALTURA_ITEM;
  const atual = Math.round(posicao);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: ALTURA_ITEM * visiveis,
        overflow: "hidden",
        borderRadius: 16,
        background: "rgba(0,0,0,.35)",
        WebkitMaskImage: "linear-gradient(transparent, #000 30%, #000 70%, transparent)",
        maskImage: "linear-gradient(transparent, #000 30%, #000 70%, transparent)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 8,
          right: 8,
          top: centro * ALTURA_ITEM,
          height: ALTURA_ITEM,
          borderRadius: 12,
          border: `2px solid ${C.ouro}`,
          background: "rgba(212,175,95,.10)",
        }}
      />
      <div style={{ transform: `translateY(${deslocamento}px)`, willChange: "transform" }}>
        {lista.map((p, i) => (
          <div
            key={i}
            style={{
              height: ALTURA_ITEM,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 20px",
              fontSize: !parado && i === atual ? 22 : 18,
              fontWeight: !parado && i === atual ? 700 : 500,
              color: !parado && i === atual ? C.ouroClaro : C.suave,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              opacity: parado ? 0.55 : 1,
            }}
          >
            {p.nome}
          </div>
        ))}
      </div>
    </div>
  );
}

const G = {
  cartao: "#2D2E31",
  texto: "#E3E3E3",
  suave: "#9AA0A6",
  estrela: "#FBBC04",
  pilula: "#3C4043",
};
const FONTE_GOOGLE = "Roboto, 'Google Sans', Arial, sans-serif";

/** Avatar redondo: foto, se houver; senão a primeira letra num círculo colorido. */
function AvatarCartao({ p }: { p: Participante }) {
  const [erro, setErro] = useState(false);
  const base: CSSProperties = {
    width: 56,
    height: 56,
    borderRadius: "50%",
    flexShrink: 0,
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
    color: "#fff",
    fontSize: 26,
    fontWeight: 500,
    background: corDoAvatar(p.nome),
  };
  if (p.foto && !erro) {
    return (
      <div style={base}>
        <img src={p.foto} alt={p.nome} onError={() => setErro(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    );
  }
  return <div style={base}>{(p.nome.match(/\p{L}|\p{N}/u)?.[0] ?? "?").toUpperCase()}</div>;
}

/** Cartão do ganhador no formato de uma avaliação do Google. */
function CartaoAvaliacao({ p }: { p: Participante }) {
  return (
    <div
      className="sorteio-entrada"
      style={{
        width: "100%",
        boxSizing: "border-box",
        textAlign: "left",
        background: G.cartao,
        color: G.texto,
        borderRadius: 24,
        padding: "20px 20px 22px",
        fontFamily: FONTE_GOOGLE,
        boxShadow: "0 0 0 2px rgba(212,175,95,.55), 0 20px 60px rgba(0,0,0,.55)",
        display: "grid",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <AvatarCartao p={p} />
        <div style={{ minWidth: 0, display: "grid", gap: 2 }}>
          <div style={{ fontSize: 20, lineHeight: 1.25, overflowWrap: "anywhere" }}>{p.nome}</div>
          {p.info && <div style={{ fontSize: 15, color: G.suave }}>{p.info}</div>}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px" }}>
        <span style={{ color: G.estrela, fontSize: 20, letterSpacing: 1, lineHeight: 1 }} aria-label="5 estrelas">
          ★★★★★
        </span>
        {p.quando && <span style={{ color: G.suave, fontSize: 15 }}>{p.quando}</span>}
        <span style={{ background: G.pilula, borderRadius: 999, padding: "4px 12px", fontSize: 14, fontWeight: 500 }}>
          Nova
        </span>
      </div>
      {p.texto && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{p.texto}</p>}
    </div>
  );
}

function Resultado({ ganhador }: { ganhador: Participante }) {
  return (
    <div style={{ width: "100%", display: "grid", gap: 16, justifyItems: "center", textAlign: "center" }}>
      <style>{`
        @keyframes sorteio-entrada { from { opacity: 0; transform: scale(.85) translateY(12px); } to { opacity: 1; transform: none; } }
        .sorteio-entrada { animation: sorteio-entrada .6s cubic-bezier(.2,1.4,.4,1) both; }
      `}</style>
      <span
        style={{
          display: "inline-flex",
          gap: 6,
          alignItems: "center",
          color: C.ouro,
          fontSize: 13,
          letterSpacing: 3,
          textTransform: "uppercase",
        }}
      >
        <Trophy size={16} /> Temos um ganhador
      </span>
      <CartaoAvaliacao p={ganhador} />
      <h2 style={{ margin: "4px 0 0", fontSize: "clamp(24px, 6.5vw, 32px)", lineHeight: 1.2, fontWeight: 700 }}>
        {ganhador.nome} <span style={{ color: C.ouro }}>ganhou o sorteio!</span> 🎉
      </h2>
      <div
        style={{
          padding: "14px 18px",
          borderRadius: 16,
          border: `1px dashed ${C.ouro}`,
          background: "rgba(212,175,95,.08)",
          display: "grid",
          gap: 4,
          fontSize: 14,
        }}
      >
        <strong style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", fontSize: 16 }}>
          <Gift size={18} color={C.ouro} /> {PREMIO} na Barbearia Welke
        </strong>
        <span style={{ color: C.suave }}>Agende e use até {prazoTexto}. Depois dessa data o voucher expira.</span>
      </div>
    </div>
  );
}
