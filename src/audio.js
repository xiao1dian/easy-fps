function noiseBuffer(ctx) {
  const length = ctx.sampleRate * 0.4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.28;
  master.connect(ctx.destination);
  const noise = noiseBuffer(ctx);

  function burst(freq, duration, type, gainValue, filterFreq) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    if (filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = filterFreq;
      gain.connect(filter);
      filter.connect(master);
    } else {
      gain.connect(master);
    }
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseHit(duration, gainValue, filterFreq) {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(now);
    src.stop(now + duration);
  }

  return {
    resume() {
      if (ctx.state !== "running") ctx.resume();
    },
    shoot(kind) {
      if (kind === "knife") {
        noiseHit(0.12, 0.2, 1800);
        return;
      }
      if (kind === "pistol") {
        burst(210, 0.07, "square", 0.18, 1400);
        noiseHit(0.05, 0.22, 900);
      } else if (kind === "smg") {
        burst(180, 0.045, "square", 0.12, 1600);
        noiseHit(0.04, 0.14, 1000);
      } else if (kind === "shotgun") {
        burst(90, 0.18, "sawtooth", 0.28, 700);
        noiseHit(0.16, 0.4, 500);
      } else if (kind === "sniper") {
        burst(70, 0.28, "sawtooth", 0.34, 500);
        noiseHit(0.2, 0.28, 320);
      } else {
        burst(130, 0.08, "square", 0.2, 1100);
        noiseHit(0.06, 0.22, 800);
      }
    },
    hit(headshot) {
      burst(headshot ? 1480 : 760, 0.07, "triangle", headshot ? 0.16 : 0.08);
    },
    hurt() {
      burst(90, 0.16, "sawtooth", 0.18, 400);
    },
    reload() {
      noiseHit(0.08, 0.12, 600);
      setTimeout(() => noiseHit(0.09, 0.14, 420), 160);
    },
    step() {
      noiseHit(0.04, 0.05, 180);
    },
    kill() {
      burst(520, 0.09, "square", 0.08);
    },
    boom() {
      burst(48, 0.34, "sawtooth", 0.42, 160);
      noiseHit(0.3, 0.5, 200);
    },
    pop() {
      burst(1600, 0.04, "square", 0.14, 2200);
      noiseHit(0.07, 0.14, 1500);
    },
  };
}
