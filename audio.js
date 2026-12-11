let audioCtx = null;
let engineOsc1 = null;
let engineOsc2 = null;
let engineFilter = null;
let engineGain = null;
let skidNode = null;
let skidGain = null;
window.soundEnabled = true;

function initAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();

  engineOsc1 = audioCtx.createOscillator();
  engineOsc2 = audioCtx.createOscillator();
  engineFilter = audioCtx.createBiquadFilter();
  engineGain = audioCtx.createGain();

  engineOsc1.type = "sawtooth";
  engineOsc2.type = "triangle";
  engineOsc1.frequency.value = 55;
  engineOsc2.frequency.value = 110;

  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 260;
  engineGain.gain.value = 0;

  engineOsc1.connect(engineFilter);
  engineOsc2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc1.start();
  engineOsc2.start();

  // Tire skid noise buffer
  const bufSize = audioCtx.sampleRate * 1.5;
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

  skidNode = audioCtx.createBufferSource();
  skidNode.buffer = buf;
  skidNode.loop = true;
  const skidFilter = audioCtx.createBiquadFilter();
  skidFilter.type = "bandpass";
  skidFilter.frequency.value = 1200;
  skidFilter.Q.value = 4;
  skidGain = audioCtx.createGain();
  skidGain.gain.value = 0;

  skidNode.connect(skidFilter);
  skidFilter.connect(skidGain);
  skidGain.connect(audioCtx.destination);
  skidNode.start();
}

function updateEngineSound(speedKmh, gasOn, nitroOn) {
  if (!audioCtx || !engineGain) return;
  if (!window.soundEnabled) {
    engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
    return;
  }
  const gearStep = 48;
  const gearRpm = (Math.abs(speedKmh) % gearStep) / gearStep;
  const baseFreq = 48 + gearRpm * 95 + (Math.abs(speedKmh) * 0.25) + (nitroOn ? 45 : 0);
  engineOsc1.frequency.setTargetAtTime(baseFreq, audioCtx.currentTime, 0.06);
  engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, audioCtx.currentTime, 0.06);
  engineFilter.frequency.setTargetAtTime(gasOn || nitroOn ? 650 : 280, audioCtx.currentTime, 0.08);
  engineGain.gain.setTargetAtTime(gasOn ? 0.075 : 0.032, audioCtx.currentTime, 0.08);
}

function stopEngineSound() {
  if (audioCtx && engineGain) engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
  if (audioCtx && skidGain) skidGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
}

function updateSkidSound(active) {
  if (!audioCtx || !skidGain) return;
  const vol = (window.soundEnabled && active) ? 0.06 : 0;
  skidGain.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.04);
}

function playHorn() {
  initAudio();
  if (!audioCtx || !window.soundEnabled) return;
  [340, 425].forEach(freq => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.36);
  });
}

function toggleSound() {
  initAudio();
  window.soundEnabled = !window.soundEnabled;
  const btn = document.getElementById("soundBtn");
  if (btn) btn.textContent = window.soundEnabled ? "ON" : "OFF";
  if (!window.soundEnabled) stopEngineSound();
  }
