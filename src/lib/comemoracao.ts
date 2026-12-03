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

/** "Pá!" — estouro de lança-confete (ruído curto com batida grave). */
export function somEstouro() {
  const ac = audio();
  if (!ac) return;
  const dur = 0.35;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const fonte = ac.createBufferSource();
  fonte.buffer = buf;
  const filtro = ac.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 2600;
  const ganho = ac.createGain();
  ganho.gain.value = 0.7;
  fonte.connect(filtro).connect(ganho).connect(ac.destination);
  fonte.start();
  // batida grave
  const osc = ac.createOscillator();
  const g2 = ac.createGain();
  const t = ac.currentTime;
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);
  g2.gain.setValueAtTime(0.5, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(g2).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.25);
}

/** Assovio de comemoração: sobe, faz um "fiu-fiu" e desce. */
export function somAssovio(atraso = 0) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + atraso;
  const osc = ac.createOscillator();
  const vib = ac.createOscillator();
  const vibGanho = ac.createGain();
  const ganho = ac.createGain();
  osc.type = "sine";
  vib.frequency.value = 7;
  vibGanho.gain.value = 40;
  vib.connect(vibGanho).connect(osc.frequency);
  osc.frequency.setValueAtTime(900, t);
  osc.frequency.exponentialRampToValueAtTime(2300, t + 0.35);
  osc.frequency.setValueAtTime(1500, t + 0.5);
  osc.frequency.exponentialRampToValueAtTime(2600, t + 0.8);
  osc.frequency.exponentialRampToValueAtTime(1700, t + 1.1);
  ganho.gain.setValueAtTime(0, t);
  ganho.gain.linearRampToValueAtTime(0.12, t + 0.05);
  ganho.gain.setValueAtTime(0.12, t + 0.38);
  ganho.gain.linearRampToValueAtTime(0.0, t + 0.45);
  ganho.gain.linearRampToValueAtTime(0.12, t + 0.52);
  ganho.gain.linearRampToValueAtTime(0.0001, t + 1.15);
  osc.connect(ganho).connect(ac.destination);
  osc.start(t);
  vib.start(t);
  osc.stop(t + 1.2);
  vib.stop(t + 1.2);
}

/** Sequência completa: pá! + assovio + plim + fanfarra. */
export function somDoGanhador() {
  somEstouro();
  somAssovio(0.15);
  setTimeout(() => somTarefa(), 1250);
  setTimeout(() => somComemoracao(), 1500);
}

/** Estouro no centro e confete caindo do alto da tela. */
export function chuvaDeConfete(duracaoMs = 6500, cores = ["#FFFFFF", "#D9D9D9", "#A6A6A6", "#F2F2F2", "#7A7A7A"]) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "9999" });
  document.body.appendChild(canvas);
  const c = canvas.getContext("2d");
  if (!c) return canvas.remove();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  c.scale(dpr, dpr);

  type Peca = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; cor: string; fase: number; tipo: number; atraso: number };
  const nova = (estouro: boolean, i: number): Peca => {
    const ang = Math.random() * Math.PI * 2;
    const vel = 6 + Math.random() * 12;
    return {
      x: estouro ? W / 2 : Math.random() * W,
      y: estouro ? H * 0.42 : -20 - Math.random() * H * 0.6,
      vx: estouro ? Math.cos(ang) * vel : (Math.random() - 0.5) * 1.5,
      vy: estouro ? Math.sin(ang) * vel - 4 : 1.5 + Math.random() * 2,
      w: 5 + Math.random() * 6,
      h: 9 + Math.random() * 9,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      cor: cores[i % cores.length]!,
      fase: Math.random() * Math.PI * 2,
      tipo: Math.random() < 0.2 ? 1 : Math.random() < 0.15 ? 2 : 0,
      atraso: estouro ? 0 : Math.random() * 1800,
    };
  };
  const pecas = [
    ...Array.from({ length: 140 }, (_, i) => nova(true, i)),
    ...Array.from({ length: 220 }, (_, i) => nova(false, i)),
  ];
  const inicio = performance.now();
  const passo = (agora: number) => {
    const t = agora - inicio;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = t > duracaoMs - 800 ? Math.max(0, (duracaoMs - t) / 800) : 1;
    for (const p of pecas) {
      if (t < p.atraso) continue;
      p.vy = Math.min(p.vy + 0.18, 3.2 + p.w * 0.15);
      p.vx *= 0.97;
      p.fase += 0.06;
      p.x += p.vx + Math.sin(p.fase) * 0.9;
      p.y += p.vy;
      p.rot += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.cor;
      if (p.tipo === 1) {
        c.beginPath();
        c.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        c.fill();
      } else if (p.tipo === 2) {
        c.fillRect(-1, -p.h, 2, p.h * 2); // serpentina fininha
      } else {
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.fase)) + 1);
      }
      c.restore();
    }
    if (t < duracaoMs) requestAnimationFrame(passo);
    else canvas.remove();
  };
  requestAnimationFrame(passo);
}
