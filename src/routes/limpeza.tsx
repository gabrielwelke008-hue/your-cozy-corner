import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Package,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { REGRAS_DE_OURO, TAREFAS, type Tarefa } from "@/lib/limpeza-tarefas";
import { somComemoracao, somTarefa, soltarConfete } from "@/lib/comemoracao";

export const Route = createFileRoute("/limpeza")({
  head: () => ({
    meta: [
      { title: "Checklist de Limpeza · Barbearia Welke" },
      { name: "description", content: "Padrão de limpeza diária da Barbearia Welke." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600&display=swap",
      },
    ],
  }),
  component: ChecklistLimpeza,
});

const NOME = "Yasmin";

type Estado = { concluidas: string[]; inicio?: string; fim?: string };

function chaveDoDia() {
  const d = new Date();
  const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return `welke-limpeza-${dia}`;
}

function lerEstado(): Estado {
  try {
    const salvo = localStorage.getItem(chaveDoDia());
    if (salvo) return JSON.parse(salvo) as Estado;
  } catch {
    /* sem armazenamento: começa do zero */
  }
  return { concluidas: [] };
}

function hora(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// Paleta rosé (aplicada via style para não sofrer com o tema global do projeto).
const C = {
  tinta: "#1F1B1C",
  suave: "#7A5F66",
  rosa: "#E06A86",
  rosaEscuro: "#B8445F",
  rosaClaro: "#FBE3E8",
  pilula: "#1F1F1F",
  alertaFundo: "#FFF1F4",
  alertaTexto: "#9C344E",
};

const FONTE = "'Poppins', ui-sans-serif, system-ui, sans-serif";

const vidro: CSSProperties = {
  background: "rgba(255,255,255,.42)",
  backdropFilter: "blur(22px) saturate(140%)",
  WebkitBackdropFilter: "blur(22px) saturate(140%)",
  border: "1px solid rgba(255,255,255,.7)",
  boxShadow: "0 12px 40px rgba(176,64,96,.12)",
};

const solido: CSSProperties = {
  background: "rgba(255,255,255,.88)",
  border: "1px solid rgba(255,255,255,.9)",
  boxShadow: "0 12px 40px rgba(176,64,96,.10)",
};

const esferaRosa =
  "radial-gradient(circle at 32% 28%, #FFE1E7 0%, #F4A7B7 28%, #E06A86 62%, #C24D6B 100%)";

function Fundo({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative min-h-screen overflow-x-clip"
      style={{
        background: "linear-gradient(180deg, #E48C9F 0%, #EFB2BD 30%, #F6D6D7 62%, #F8E7E3 100%)",
        color: C.tinta,
        fontFamily: FONTE,
      }}
    >
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute rounded-full"
          style={{ width: 420, height: 420, right: -170, top: 70, background: esferaRosa, opacity: 0.85 }}
        />
        <div
          className="absolute rounded-full"
          style={{ width: 360, height: 360, left: -160, bottom: 40, background: esferaRosa, filter: "blur(40px)", opacity: 0.55 }}
        />
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}

function Pilula({
  children,
  onClick,
  disabled,
  icone = <ArrowRight size={18} />,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  icone?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group inline-flex h-12 items-center rounded-full pl-6 pr-1.5 text-[15px] font-medium transition-transform active:scale-[.98] disabled:cursor-not-allowed"
      style={{
        background: disabled ? "rgba(31,31,31,.22)" : C.pilula,
        color: disabled ? "rgba(255,255,255,.85)" : "#FFFFFF",
        border: "none",
      }}
    >
      <span className="pr-4">{children}</span>
      <span
        className="flex h-9 w-9 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5"
        style={{ background: disabled ? "rgba(255,255,255,.25)" : "#FFFFFF", color: disabled ? "#FFFFFF" : C.pilula }}
      >
        {icone}
      </span>
    </button>
  );
}

function ChecklistLimpeza() {
  const [estado, setEstado] = useState<Estado>({ concluidas: [] });
  const [carregado, setCarregado] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [verAgradecimento, setVerAgradecimento] = useState(false);
  const [comemorar, setComemorar] = useState(false);

  useEffect(() => {
    const e = lerEstado();
    setEstado(e);
    setVerAgradecimento(Boolean(e.fim));
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    try {
      localStorage.setItem(chaveDoDia(), JSON.stringify(estado));
    } catch {
      /* ignora */
    }
  }, [estado, carregado]);

  const total = TAREFAS.length;
  const feitas = TAREFAS.filter((t) => estado.concluidas.includes(t.id)).length;
  const faltam = total - feitas;
  const tudoPronto = faltam === 0;

  const dataHoje = useMemo(
    () =>
      new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }),
    [],
  );

  function alternar(id: string) {
    if (!estado.concluidas.includes(id)) somTarefa();
    setEstado((e) => {
      const marcada = e.concluidas.includes(id);
      return {
        ...e,
        inicio: e.inicio ?? new Date().toISOString(),
        concluidas: marcada ? e.concluidas.filter((x) => x !== id) : [...e.concluidas, id],
      };
    });
  }

  function concluirTarefa(id: string) {
    if (!estado.concluidas.includes(id)) alternar(id);
    setAberta(null);
  }

  function finalizar() {
    if (!tudoPronto) return;
    setEstado((e) => ({ ...e, fim: new Date().toISOString() }));
    setVerAgradecimento(true);
    window.scrollTo({ top: 0 });
    setComemorar(true);
    somComemoracao();
    soltarConfete();
  }

  function novaLimpeza() {
    setComemorar(false);
    setEstado({ concluidas: [] });
    setAberta(null);
    setVerAgradecimento(false);
    window.scrollTo({ top: 0 });
  }

  if (verAgradecimento && estado.fim) {
    return (
      <Agradecimento
        inicio={estado.inicio}
        fim={estado.fim}
        comemorar={comemorar}
        dataHoje={dataHoje}
        onVoltar={() => setVerAgradecimento(false)}
        onNova={novaLimpeza}
      />
    );
  }

  const pct = Math.round((feitas / total) * 100);

  return (
    <Fundo>
      <div className="mx-auto max-w-2xl px-4 pb-40 pt-6 sm:pt-10">
        {/* Topo */}
        <div className="flex items-center justify-between">
          <span className="rounded-full px-4 py-2 text-[13px] font-medium" style={vidro}>
            Barbearia Welke
          </span>
          <span className="text-[13px]" style={{ color: "rgba(31,27,28,.7)" }}>
            Padrão de limpeza
          </span>
        </div>

        {/* Saudação + progresso */}
        <div className="mt-6 grid gap-3 sm:grid-cols-[1.25fr_1fr]">
          <div className="rounded-[28px] p-6" style={vidro}>
            <p className="text-sm first-letter:uppercase" style={{ color: C.suave }}>
              {dataHoje}
            </p>
            <h1 className="mt-3 text-[44px] font-light leading-[1.02] tracking-[-.03em]">
              Olá,
              <br />
              <span style={{ color: C.rosaEscuro }}>{NOME}</span>
            </h1>
            <p className="mt-3 text-sm" style={{ color: C.suave }}>
              Suas tarefas de hoje, na ordem certa.
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-[28px] p-6" style={solido}>
            <p className="text-sm" style={{ color: C.suave }}>
              Progresso
            </p>
            <p className="mt-2 text-[48px] font-light leading-none tracking-[-.03em] tabular-nums">
              {feitas}
              <span style={{ color: "rgba(31,27,28,.3)" }}>/{total}</span>
            </p>
            <div className="mt-5">
              <div className="h-2.5 overflow-hidden rounded-full" style={{ background: C.rosaClaro }}>
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${pct}%`, background: `linear-gradient(90deg, #F4A7B7, ${C.rosa})` }}
                />
              </div>
              <p className="mt-2 text-xs" style={{ color: C.suave }}>
                {pct}% concluído
              </p>
            </div>
          </div>
        </div>

        {/* Regras de ouro */}
        <div className="mt-3 rounded-[28px] p-6" style={vidro}>
          <div className="flex items-center gap-2">
            <Sparkles size={18} style={{ color: C.rosaEscuro }} />
            <h2 className="text-base font-medium">Regras de ouro</h2>
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {REGRAS_DE_OURO.map((r) => (
              <li key={r.titulo} className="rounded-2xl p-4 text-sm leading-snug" style={{ background: "rgba(255,255,255,.55)" }}>
                <span className="block font-medium">{r.titulo}</span>
                <span className="mt-1 block" style={{ color: C.suave }}>
                  {r.texto}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Lista de tarefas */}
        <div className="mt-8 flex items-end justify-between px-1">
          <h2 className="text-[26px] font-light tracking-[-.02em]">Tarefas do dia</h2>
          <span className="pb-1 text-[13px]" style={{ color: "rgba(31,27,28,.65)" }}>
            siga a ordem
          </span>
        </div>
        <ol className="mt-3 space-y-3">
          {TAREFAS.map((t, i) => (
            <ItemTarefa
              key={t.id}
              tarefa={t}
              numero={i + 1}
              concluida={estado.concluidas.includes(t.id)}
              aberta={aberta === t.id}
              onAlternar={() => alternar(t.id)}
              onAbrir={() => setAberta((a) => (a === t.id ? null : t.id))}
              onConcluir={() => concluirTarefa(t.id)}
            />
          ))}
        </ol>
      </div>

      {/* Barra de finalização */}
      <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-full py-2 pl-5 pr-2" style={vidro}>
          <p className="flex-1 text-sm">
            {tudoPronto ? (
              <span className="font-medium" style={{ color: C.rosaEscuro }}>
                Tudo pronto!
              </span>
            ) : (
              <span style={{ color: C.suave }}>
                Faltam <strong style={{ color: C.tinta }}>{faltam}</strong> {faltam === 1 ? "tarefa" : "tarefas"}
              </span>
            )}
          </p>
          <Pilula onClick={finalizar} disabled={!tudoPronto}>
            Finalizar
          </Pilula>
        </div>
      </div>
    </Fundo>
  );
}

function ItemTarefa({
  tarefa,
  numero,
  concluida,
  aberta,
  onAlternar,
  onAbrir,
  onConcluir,
}: {
  tarefa: Tarefa;
  numero: number;
  concluida: boolean;
  aberta: boolean;
  onAlternar: () => void;
  onAbrir: () => void;
  onConcluir: () => void;
}) {
  const painelId = `painel-${tarefa.id}`;
  return (
    <li
      className="overflow-hidden rounded-[24px] transition-all"
      style={aberta ? solido : { ...vidro, background: concluida ? "rgba(255,255,255,.62)" : vidro.background }}
    >
      <div className="flex items-stretch">
        {/* Caixa de conclusão — área própria, separada da seta */}
        <div className="flex items-center pl-4 pr-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={concluida}
            aria-label={`Marcar "${tarefa.titulo}" como concluída`}
            onClick={onAlternar}
            className="flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-90"
            style={{
              border: concluida ? "2px solid transparent" : `2px solid ${C.rosa}`,
              background: concluida ? `linear-gradient(135deg, #F08AA1, ${C.rosaEscuro})` : "rgba(255,255,255,.85)",
              color: "#FFFFFF",
              boxShadow: concluida ? "0 6px 16px rgba(184,68,95,.35)" : "none",
            }}
          >
            {concluida && <Check size={18} strokeWidth={3} />}
          </button>
        </div>

        <div className="my-4 w-px" style={{ background: "rgba(184,68,95,.18)" }} aria-hidden />

        {/* Nome + seta — abre e recolhe as instruções */}
        <button
          type="button"
          onClick={onAbrir}
          aria-expanded={aberta}
          aria-controls={painelId}
          className="flex min-h-[72px] flex-1 items-center gap-3 py-3 pl-4 pr-3 text-left"
          style={{ background: "transparent", border: "none", color: C.tinta }}
        >
          <span className="flex-1">
            <span
              className="block text-[15px] font-medium leading-snug"
              style={{
                color: concluida ? "rgba(31,27,28,.45)" : C.tinta,
                textDecoration: concluida ? "line-through" : "none",
              }}
            >
              <span className="mr-1.5 tabular-nums" style={{ color: C.rosa }}>
                {String(numero).padStart(2, "0")}
              </span>
              {tarefa.titulo}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: C.suave }}>
              <span>{tarefa.area}</span>
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> ~{tarefa.minutos} min
              </span>
              {concluida && (
                <span
                  className="rounded-full px-2 py-0.5 font-medium"
                  style={{ background: C.rosaClaro, color: C.rosaEscuro }}
                >
                  Concluída
                </span>
              )}
            </span>
          </span>
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors"
            style={{
              background: aberta ? C.pilula : "rgba(255,255,255,.85)",
              color: aberta ? "#FFFFFF" : C.tinta,
            }}
          >
            <ChevronDown
              size={18}
              className="transition-transform duration-300"
              style={{ transform: aberta ? "rotate(180deg)" : "none" }}
            />
          </span>
        </button>
      </div>

      {/* Instruções expansíveis */}
      <div
        id={painelId}
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: aberta ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 pt-2 sm:px-6">
            <div className="h-px" style={{ background: "rgba(184,68,95,.14)" }} />

            <Bloco icone={<Package size={16} />} titulo="Materiais">
              <ul className="flex flex-wrap gap-2">
                {tarefa.materiais.map((m) => (
                  <li
                    key={m}
                    className="rounded-2xl px-3 py-2 text-sm leading-snug"
                    style={{ background: C.rosaClaro, color: "#5B3B44" }}
                  >
                    {m}
                  </li>
                ))}
              </ul>
            </Bloco>

            <div className="mt-5 rounded-[20px] p-4" style={{ background: C.alertaFundo }}>
              <div className="flex items-center gap-2 text-sm font-medium" style={{ color: C.alertaTexto }}>
                <AlertTriangle size={16} /> Cuidados
              </div>
              <ul className="mt-2 space-y-1.5">
                {tarefa.cuidados.map((c) => (
                  <li key={c} className="flex gap-2 text-sm leading-snug" style={{ color: "#6E2A3C" }}>
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.rosa }} />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onAbrir}
                className="h-12 rounded-full px-5 text-sm"
                style={{ background: "transparent", color: C.suave, border: "1px solid rgba(184,68,95,.25)" }}
              >
                Recolher
              </button>
              {!concluida && (
                <Pilula onClick={onConcluir} icone={<Check size={18} strokeWidth={3} />}>
                  Marcar como concluída
                </Pilula>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

function Bloco({ icone, titulo, children }: { icone: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
        <span style={{ color: C.rosa }}>{icone}</span>
        {titulo}
      </div>
      {children}
    </div>
  );
}

function Agradecimento({
  inicio,
  fim,
  comemorar,
  dataHoje,
  onVoltar,
  onNova,
}: {
  inicio: string | undefined;
  fim: string;
  comemorar: boolean;
  dataHoje: string;
  onVoltar: () => void;
  onNova: () => void;
}) {
  return (
    <Fundo>
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div
          className={`w-full max-w-md rounded-[32px] p-8 text-center sm:p-10 ${comemorar ? "welke-sobe" : ""}`}
          style={solido}
        >
          <div
            className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${comemorar ? "welke-pop" : ""}`}
            style={{ background: esferaRosa, color: "#FFFFFF", boxShadow: "0 14px 34px rgba(194,77,107,.35)" }}
          >
            <Check size={36} strokeWidth={2.5} />
          </div>
          <p className="mt-6 text-sm" style={{ color: C.suave }}>
            Barbearia Welke
          </p>
          <h1 className="mt-1 text-[40px] font-light leading-[1.05] tracking-[-.03em]">
            Obrigado,
            <br />
            <span style={{ color: C.rosaEscuro }}>{NOME}!</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed" style={{ color: C.suave }}>
            A barbearia está limpa e pronta para receber os clientes. Seu cuidado faz parte da
            experiência Welke.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-2">
            <Dado rotulo="Tarefas" valor={`${TAREFAS.length}/${TAREFAS.length}`} />
            <Dado rotulo="Início" valor={hora(inicio)} />
            <Dado rotulo="Fim" valor={hora(fim)} />
          </div>
          <p className="mt-4 text-xs first-letter:uppercase" style={{ color: C.suave }}>
            {dataHoje}
          </p>

          <div className="mt-8 flex flex-col items-center gap-3">
            <Pilula onClick={onVoltar}>Ver lista do dia</Pilula>
            <button
              type="button"
              onClick={onNova}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm"
              style={{ background: "transparent", color: C.suave, border: "1px solid rgba(184,68,95,.25)" }}
            >
              <RotateCcw size={14} /> Iniciar nova limpeza
            </button>
          </div>
        </div>
      </div>
    </Fundo>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-2xl py-3" style={{ background: C.rosaClaro }}>
      <p className="text-xs" style={{ color: C.suave }}>
        {rotulo}
      </p>
      <p className="mt-1 text-lg font-medium tabular-nums">{valor}</p>
    </div>
  );
}
