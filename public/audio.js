// ===== AUDIO PROCEDURAL — perfil suave =====
// WebAudio sin archivos. Envelopes largos, senos y triángulos: tacto "Apple".
// Se activa con el primer gesto del usuario.

let ctx = null;
let master = null;
let habilitado = true;

function asegurar() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  return ctx;
}

export function activarAudio() {
  const c = asegurar();
  if (c && c.state === "suspended") c.resume();
}

export function audioOn(v) {
  habilitado = !!v;
  if (master) master.gain.setTargetAtTime(habilitado ? 0.16 : 0, ctx.currentTime, 0.02);
}

export function audioActivo() {
  return habilitado;
}

function parte({ freq = 440, dur = 0.18, tipo = "sine", vol = 0.2, delay = 0, ataque = 0.012, curva = 2 }) {
  const c = asegurar();
  if (!c || !habilitado) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + ataque);
  g.gain.setTargetAtTime(0.0001, t0 + ataque, dur / curva);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.25);
}

function campana(freq, { vol = 0.2, dur = 0.5, delay = 0 } = {}) {
  parte({ freq, dur, tipo: "sine", vol, delay, ataque: 0.008, curva: 3 });
  parte({ freq: freq * 2.01, dur: dur * 0.55, tipo: "sine", vol: vol * 0.32, delay, ataque: 0.006, curva: 3 });
  parte({ freq: freq * 3.02, dur: dur * 0.3, tipo: "sine", vol: vol * 0.12, delay, ataque: 0.005, curva: 3 });
}

function suspiro({ dur = 0.16, vol = 0.08, filtro = 2400, delay = 0, tipo = "lowpass" } = {}) {
  const c = asegurar();
  if (!c || !habilitado) return;
  const t0 = c.currentTime + delay;
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const env = Math.pow(1 - i / n, 1.7);
    d[i] = (Math.random() * 2 - 1) * env;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = tipo;
  f.frequency.value = filtro;
  f.Q.value = 0.6;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0);
}

const penta = [523.25, 587.33, 659.25, 783.99, 880];

// ---------- catálogo ----------
export const SFX = {
  click() {
    parte({ freq: 880, dur: 0.09, vol: 0.13, ataque: 0.004, curva: 4 });
    suspiro({ dur: 0.035, vol: 0.035, filtro: 3200 });
  },
  hover() {
    parte({ freq: 1320, dur: 0.07, vol: 0.045, ataque: 0.004, curva: 4 });
  },
  seleccion() {
    campana(659.25, { vol: 0.15, dur: 0.34 });
    campana(987.77, { vol: 0.1, dur: 0.42, delay: 0.06 });
  },
  alarma() {
    campana(740, { vol: 0.12, dur: 0.32 });
    campana(622, { vol: 0.11, dur: 0.34, delay: 0.22 });
  },
  convocatoria() {
    [523.25, 659.25, 783.99].forEach((f, i) => campana(f, { vol: 0.13, dur: 0.46, delay: i * 0.1 }));
  },
  tecleo() {
    suspiro({ dur: 0.025, vol: 0.05, filtro: 4200, tipo: "bandpass" });
  },
  entregado() {
    campana(783.99, { vol: 0.14, dur: 0.42 });
    campana(1046.5, { vol: 0.08, dur: 0.5, delay: 0.07 });
  },
  traspaso() {
    parte({ freq: 587.33, dur: 0.22, vol: 0.12, tipo: "sine", ataque: 0.01, curva: 3 });
    parte({ freq: 880, dur: 0.3, vol: 0.09, tipo: "sine", delay: 0.08, ataque: 0.01, curva: 3 });
  },
  exito() {
    [0, 1, 2, 4].forEach((i, k) => campana(penta[i], { vol: 0.13 - k * 0.01, dur: 0.7, delay: k * 0.11 }));
    suspiro({ dur: 0.7, vol: 0.035, filtro: 5200, delay: 0.18 });
  },
  fallo() {
    campana(392, { vol: 0.13, dur: 0.5 });
    campana(349.23, { vol: 0.1, dur: 0.62, delay: 0.16 });
  },
  abrir() {
    parte({ freq: 440, dur: 0.16, vol: 0.1, tipo: "sine", ataque: 0.008, curva: 3 });
    parte({ freq: 660, dur: 0.22, vol: 0.07, tipo: "sine", delay: 0.04, ataque: 0.008, curva: 3 });
  },
  cerrar() {
    parte({ freq: 660, dur: 0.16, vol: 0.09, tipo: "sine", ataque: 0.008, curva: 3 });
    parte({ freq: 440, dur: 0.2, vol: 0.06, tipo: "sine", delay: 0.04, ataque: 0.008, curva: 3 });
  },
  escribir() {
    suspiro({ dur: 0.02, vol: 0.03, filtro: 3800, tipo: "bandpass" });
  },
  paso() {
    suspiro({ dur: 0.05, vol: 0.025, filtro: 900 });
  },
  comer() {
    suspiro({ dur: 0.07, vol: 0.05, filtro: 1600 });
    suspiro({ dur: 0.05, vol: 0.035, filtro: 2200, delay: 0.16 });
  },
  dormir() {
    campana(329.63, { vol: 0.07, dur: 0.9 });
    campana(246.94, { vol: 0.05, dur: 1.1, delay: 0.3 });
  },
  fumar() {
    suspiro({ dur: 0.5, vol: 0.03, filtro: 1200 });
    campana(659.25, { vol: 0.045, dur: 0.5, delay: 0.1 });
  },
  evento() {
    campana(880, { vol: 0.11, dur: 0.55 });
    campana(1174.66, { vol: 0.07, dur: 0.7, delay: 0.13 });
  },
  lluvia() {
    suspiro({ dur: 1.2, vol: 0.045, filtro: 1800 });
  },
  contratar() {
    [523.25, 783.99, 1046.5].forEach((f, i) => campana(f, { vol: 0.12, dur: 0.6, delay: i * 0.1 }));
  },
  subir() {
    suspiro({ dur: 0.18, vol: 0.06, filtro: 2600, tipo: "bandpass" });
    campana(987.77, { vol: 0.08, dur: 0.5, delay: 0.08 });
  },
  tarea() {
    parte({ freq: 740, dur: 0.12, vol: 0.1, tipo: "triangle", ataque: 0.006, curva: 3 });
    parte({ freq: 987.77, dur: 0.18, vol: 0.07, tipo: "triangle", delay: 0.08, ataque: 0.006, curva: 3 });
  },
  ayuda() {
    campana(783.99, { vol: 0.09, dur: 0.6 });
    campana(1046.5, { vol: 0.06, dur: 0.7, delay: 0.14 });
  },
};

export function sonar(nombre) {
  const f = SFX[nombre];
  if (f) {
    try {
      f();
    } catch {}
  }
}
