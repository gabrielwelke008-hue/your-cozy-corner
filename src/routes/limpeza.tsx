import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock,
  ListOrdered,
  Package,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import { CORES_DE_PANO, REGRAS_DE_OURO, TAREFAS, type Tarefa } from "@/lib/limpeza-tarefas";

export const Route = createFileRoute("/limpeza")({
  head: () => ({
    meta: [
      { title: "Checklist de Limpeza · Barbearia Welke" },
      { name: "description", content: "Padrão de limpeza diária da Barbearia Welke." },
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

// Cores do padrão visual Welke (usadas via style para não sofrer com o tema global).
const C = {
  fundo: "#F4F2ED",
  cartao: "#FFFFFF",
  tinta: "#1D1C1A",
  suave: "#6B675F",
  linha: "#E4E0D7",
  ouro: "#9C7A3C",
  ok: "#2E7D4F",
  okFundo: "#EEF6F1",
  alerta: "#9A5B13",
  alertaFundo: "#FBF4E8",
};

function ChecklistLimpeza() {
  const [estado, setEstado] = useState<Estado>({ concluidas: [] });
  const [carregado, setCarregado] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [verAgradecimento, setVerAgradecimento] = useState(false);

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
  const feitas = estado.concluidas.length;
  const faltam = total - feitas;
  const tudoPronto = faltam === 0;

  const dataHoje = useMemo(
    () =>
      new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }),
    [],
  );

  function alternar(id: string) {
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
  }

  function novaLimpeza() {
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
        dataHoje={dataHoje}
        onVoltar={() => setVerAgradecimento(false)}
        onNova={novaLimpeza}
      />
    );
  }

  return (
    <div className="min-h-screen" style={{ background: C.fundo, color: C.tinta }}>
      <div className="mx-auto max-w-2xl px-4 pb-40 pt-8 sm:pt-12">
        {/* Cabeçalho */}
        <header>
          <div className="flex items-center gap-3">
            <Monograma />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[.22em]" style={{ color: C.ouro }}>
                Barbearia Welke
              </p>
              <p className="text-sm" style={{ color: C.suave }}>
                Padrão de Limpeza
              </p>
            </div>
          </div>

          <h1 className="mt-8 text-[28px] font-semibold leading-tight tracking-tight sm:text-3xl">
            Olá, {NOME}
          </h1>
          <p className="mt-1 text-[15px] first-letter:uppercase" style={{ color: C.suave }}>
            {dataHoje} · tarefas do dia
          </p>

          <Progresso feitas={feitas} total={total} />
        </header>

        {/* Regras de ouro */}
        <div
          className="mt-6 rounded-xl border p-5"
          style={{ background: C.cartao, borderColor: C.linha }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} style={{ color: C.ouro }} />
            <h2 className="text-[15px] font-semibold">Regras de ouro</h2>
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {REGRAS_DE_OURO.map((r) => (
              <li key={r.titulo} className="text-sm leading-snug">
                <span className="font-semibold">{r.titulo}.</span>{" "}
                <span style={{ color: C.suave }}>{r.texto}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t pt-4" style={{ borderColor: C.linha }}>
            <p className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: C.suave }}>
              Cores dos panos
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CORES_DE_PANO.map((p) => (
                <li key={p.cor} className="flex items-center gap-2 text-sm">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.hex }} />
                  <span className="font-medium">{p.cor}</span>
                  <span style={{ color: C.suave }}>— {p.uso}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Lista de tarefas */}
        <h2 className="mt-8 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: C.suave }}>
          Lista de tarefas · siga a ordem
        </h2>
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
      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t"
        style={{ background: "rgba(244,242,237,.96)", borderColor: C.linha, backdropFilter: "blur(8px)" }}
      >
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-4">
          <p className="flex-1 text-sm" style={{ color: C.suave }}>
            {tudoPronto ? (
              <span className="font-medium" style={{ color: C.ok }}>
                Todas as tarefas concluídas.
              </span>
            ) : (
              <>
                Faltam <strong style={{ color: C.tinta }}>{faltam}</strong>{" "}
                {faltam === 1 ? "tarefa" : "tarefas"}
              </>
            )}
          </p>
          <button
            type="button"
            onClick={finalizar}
            disabled={!tudoPronto}
            className="h-12 rounded-lg px-6 text-[15px] font-semibold transition-opacity disabled:cursor-not-allowed"
            style={{
              background: tudoPronto ? C.tinta : "#D6D2C9",
              color: tudoPronto ? "#FFFFFF" : "#8C877D",
              border: "none",
            }}
          >
            Finalizar limpeza
          </button>
        </div>
      </div>
    </div>
  );
}

function Monograma() {
  return (
    <div
      className="flex h-11 w-11 items-center justify-center rounded-full font-serif text-xl font-semibold"
      style={{ background: C.tinta, color: "#F4E9D2" }}
      aria-hidden
    >
      W
    </div>
  );
}

function Progresso({ feitas, total }: { feitas: number; total: number }) {
  const pct = Math.round((feitas / total) * 100);
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">
          {feitas} de {total} concluídas
        </span>
        <span style={{ color: C.suave }}>{pct}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: C.linha }}>
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${pct}%`, background: pct === 100 ? C.ok : C.ouro }}
        />
      </div>
    </div>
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
      className="overflow-hidden rounded-xl border transition-colors"
      style={{
        background: concluida ? C.okFundo : C.cartao,
        borderColor: concluida ? "#C9E2D3" : aberta ? "#CFC8B8" : C.linha,
      }}
    >
      <div className="flex items-stretch">
        {/* Caixa de conclusão — área própria, separada da seta */}
        <div className="flex items-center pl-3 pr-3 sm:pl-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={concluida}
            aria-label={`Marcar "${tarefa.titulo}" como concluída`}
            onClick={onAlternar}
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors"
            style={{
              border: `2px solid ${concluida ? C.ok : "#BDB6A6"}`,
              background: concluida ? C.ok : "#FFFFFF",
              color: "#FFFFFF",
            }}
          >
            {concluida && <Check size={18} strokeWidth={3} />}
          </button>
        </div>

        <div className="my-3 w-px" style={{ background: C.linha }} aria-hidden />

        {/* Nome + seta — abre e recolhe as instruções */}
        <button
          type="button"
          onClick={onAbrir}
          aria-expanded={aberta}
          aria-controls={painelId}
          className="flex min-h-[68px] flex-1 items-center gap-3 py-3 pl-4 pr-3 text-left sm:pr-4"
          style={{ background: "transparent", border: "none" }}
        >
          <span className="flex-1">
            <span
              className="block text-[15px] font-semibold leading-snug sm:text-base"
              style={{
                color: concluida ? C.suave : C.tinta,
                textDecoration: concluida ? "line-through" : "none",
              }}
            >
              <span style={{ color: C.ouro }} className="mr-1.5 tabular-nums">
                {String(numero).padStart(2, "0")}
              </span>
              {tarefa.titulo}
            </span>
            <span className="mt-1 flex items-center gap-3 text-xs" style={{ color: C.suave }}>
              <span>{tarefa.area}</span>
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> ~{tarefa.minutos} min
              </span>
              {concluida && (
                <span className="font-semibold" style={{ color: C.ok }}>
                  Concluída
                </span>
              )}
            </span>
          </span>
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors"
            style={{ background: aberta ? C.tinta : C.fundo, color: aberta ? "#FFFFFF" : C.tinta }}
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
          <div className="border-t px-4 pb-5 pt-5 sm:px-6" style={{ borderColor: C.linha, background: C.cartao }}>
            <Bloco icone={<Package size={16} />} titulo="Materiais">
              <ul className="space-y-1.5">
                {tarefa.materiais.map((m) => (
                  <li key={m} className="flex gap-2 text-sm leading-snug">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.ouro }} />
                    {m}
                  </li>
                ))}
              </ul>
            </Bloco>

            <Bloco icone={<ListOrdered size={16} />} titulo="Passo a passo">
              <ol className="space-y-2.5">
                {tarefa.passos.map((p, i) => (
                  <li key={p} className="flex gap-3 text-sm leading-snug">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
                      style={{ background: C.fundo, color: C.tinta }}
                    >
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{p}</span>
                  </li>
                ))}
              </ol>
            </Bloco>

            <div className="mt-5 rounded-lg p-4" style={{ background: C.alertaFundo }}>
              <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: C.alerta }}>
                <AlertTriangle size={16} /> Cuidados
              </div>
              <ul className="mt-2 space-y-1.5">
                {tarefa.cuidados.map((c) => (
                  <li key={c} className="flex gap-2 text-sm leading-snug" style={{ color: "#5C3D12" }}>
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.alerta }} />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onAbrir}
                className="h-11 rounded-lg px-4 text-sm font-medium"
                style={{ background: "transparent", color: C.suave, border: `1px solid ${C.linha}` }}
              >
                Recolher instruções
              </button>
              {!concluida && (
                <button
                  type="button"
                  onClick={onConcluir}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold"
                  style={{ background: C.ok, color: "#FFFFFF", border: "none" }}
                >
                  <Check size={16} strokeWidth={3} /> Marcar como concluída
                </button>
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
    <div className="mt-5 first:mt-0">
      <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: C.suave }}>
        <span style={{ color: C.ouro }}>{icone}</span>
        {titulo}
      </div>
      {children}
    </div>
  );
}

function Agradecimento({
  inicio,
  fim,
  dataHoje,
  onVoltar,
  onNova,
}: {
  inicio: string | undefined;
  fim: string;
  dataHoje: string;
  onVoltar: () => void;
  onNova: () => void;
}) {
  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-12"
      style={{ background: C.fundo, color: C.tinta }}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-8 text-center sm:p-10"
        style={{ background: C.cartao, borderColor: C.linha }}
      >
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
          style={{ background: C.okFundo, color: C.ok }}
        >
          <Check size={32} strokeWidth={2.5} />
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[.22em]" style={{ color: C.ouro }}>
          Barbearia Welke
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Obrigado, {NOME}!</h1>
        <p className="mt-3 text-[15px] leading-relaxed" style={{ color: C.suave }}>
          A barbearia está limpa e pronta para receber os clientes. Seu cuidado faz parte da
          experiência Welke.
        </p>

        <div className="mt-8 grid grid-cols-3 border-y py-4" style={{ borderColor: C.linha }}>
          <Dado rotulo="Tarefas" valor={`${TAREFAS.length}/${TAREFAS.length}`} />
          <Dado rotulo="Início" valor={hora(inicio)} />
          <Dado rotulo="Fim" valor={hora(fim)} />
        </div>
        <p className="mt-4 text-xs first-letter:uppercase" style={{ color: C.suave }}>
          {dataHoje}
        </p>

        <div className="mt-8 flex flex-col gap-2">
          <button
            type="button"
            onClick={onVoltar}
            className="h-12 rounded-lg text-[15px] font-semibold"
            style={{ background: C.tinta, color: "#FFFFFF", border: "none" }}
          >
            Ver lista do dia
          </button>
          <button
            type="button"
            onClick={onNova}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium"
            style={{ background: "transparent", color: C.suave, border: `1px solid ${C.linha}` }}
          >
            <RotateCcw size={14} /> Iniciar nova limpeza
          </button>
        </div>
      </div>
    </div>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[.14em]" style={{ color: C.suave }}>
        {rotulo}
      </p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{valor}</p>
    </div>
  );
}
