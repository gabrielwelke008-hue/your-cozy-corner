// Sons e confete da comemoração — gerados no navegador, sem arquivos externos.

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function nota(ac: AudioContext, freq: number, inicio: number, duracao: number, volume = 0.18, tipo: OscillatorType = "sine") {
  const osc = ac.createOscillator();
  const ganho = ac.createGain();
  osc.type = tipo;
  osc.frequency.value = freq;
  const t = ac.currentTime + inicio;
  ganho.gain.setValueAtTime(0, t);
  ganho.gain.linearRampToValueAtTime(volume, t + 0.015);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  osc.connect(ganho).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duracao + 0.05);
}

/** "Plim" curto ao marcar uma tarefa. */
export function somTarefa() {
  const ac = audio();
  if (!ac) return;
  nota(ac, 880, 0, 0.18, 0.12);
  nota(ac, 1320, 0.07, 0.25, 0.1);
}

/** Fanfarra alegre ao finalizar a limpeza. */
export function somComemoracao() {
  const ac = audio();
  if (!ac) return;
  const melodia: [number, number, number][] = [
    [523.25, 0, 0.18], // dó
    [659.25, 0.12, 0.18], // mi
    [783.99, 0.24, 0.18], // sol
    [1046.5, 0.38, 0.7], // dó agudo
  ];
  for (const [f, t, d] of melodia) {
    nota(ac, f, t, d, 0.16, "triangle");
    nota(ac, f * 2, t, d * 0.6, 0.04, "sine");
  }
  // acorde final
  for (const f of [523.25, 659.25, 783.99]) nota(ac, f, 0.38, 0.9, 0.06, "sine");
}

/** Chuva de confete em tela cheia. */
export function soltarConfete(
  duracaoMs = 3200,
  cores = ["#E06A86", "#F4A7B7", "#FFFFFF", "#B8445F", "#FBD3DC", "#1F1F1F"],
) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9999",
  });
  document.body.appendChild(canvas);
  const c = canvas.getContext("2d");
  if (!c) return canvas.remove();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  c.scale(dpr, dpr);

  const pecas = Array.from({ length: 160 }, (_, i) => {
    const doLado = i % 2 === 0;
    return {
      x: doLado ? -10 : W + 10,
      y: H * (0.55 + Math.random() * 0.25),
      vx: (doLado ? 1 : -1) * (4 + Math.random() * 7),
      vy: -(9 + Math.random() * 9),
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      cor: cores[i % cores.length]!,
      redondo: Math.random() < 0.25,
    };
  });

  const inicio = performance.now();
  const passo = (agora: number) => {
    const t = agora - inicio;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = t > duracaoMs - 600 ? Math.max(0, (duracaoMs - t) / 600) : 1;
    for (const p of pecas) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.cor;
      if (p.redondo) {
        c.beginPath();
        c.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 2);
      }
      c.restore();
    }
    if (t < duracaoMs) requestAnimationFrame(passo);
    else canvas.remove();
  };
  requestAnimationFrame(passo);
}

/** "Tique" curtinho de roleta, a cada nome que passa no sorteio. */
export function somTique() {
  const ac = audio();
  if (!ac) return;
  nota(ac, 1800, 0, 0.035, 0.05, "square");
}
