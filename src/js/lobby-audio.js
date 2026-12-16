(() => {
  const defaults = { music: true, effects: true, volume: 0.24 };
  let prefs;
  try { prefs = Object.assign({}, defaults, JSON.parse(localStorage.getItem('vn_lobby_audio') || '{}')); }
  catch { prefs = { ...defaults }; }
  let context = null;
  let loop = null;
  let noteIndex = 0;
  let lastHoverAt = 0;
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33];
  function save() {
    try { localStorage.setItem('vn_lobby_audio', JSON.stringify(prefs)); } catch { /* storage may be unavailable */ }
  }
  function getContext() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) context = new Audio();
    }
    if (context?.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  function tone(frequency, duration, wave, volume, delay = 0) {
    const audio = getContext();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
  function tick() {
    if (!prefs.music || !context || context.state !== 'running') return;
    const n = noteIndex++ % melody.length;
    const master = prefs.volume * 0.12;
    tone(melody[n], 0.75, 'sine', master);
    if (n % 4 === 0) tone(melody[n] / 2, 1.65, 'triangle', master * 0.36);
  }
  function start() {
    getContext();
    if (prefs.music && !loop) {
      tick();
      loop = window.setInterval(tick, 610);
    }
  }
  function playClick() {
    if (!prefs.effects) return;
    tone(740, 0.075, 'sine', 0.025);
  }
  function playUiClick() {
    if (!prefs.effects) return;
    tone(660, 0.055, 'sine', 0.018);
    tone(880, 0.07, 'sine', 0.012, 0.045);
  }
  function playHover() {
    const now = performance.now();
    if (!prefs.effects || now - lastHoverAt < 120) return;
    lastHoverAt = now;
    tone(950, 0.04, 'sine', 0.009);
  }
  function setEnabled(enabled) {
    prefs.music = Boolean(enabled);
    save();
    if (prefs.music) start();
    else if (loop) { clearInterval(loop); loop = null; }
  }
  function bind() {
    document.addEventListener('pointerdown', start, { once: true });
    document.addEventListener('click', event => {
      if (event.target.closest('button, a, [role="button"]')) playUiClick();
    });
    document.addEventListener('pointerover', event => {
      if (event.pointerType === 'mouse' && event.target.closest('button, a, [role="button"]')) playHover();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && loop) { clearInterval(loop); loop = null; }
      else if (!document.hidden && prefs.music && context?.state === 'running') start();
    });
  }
  window.VNLobbyAudio = {
    bind,
    isEnabled: () => prefs.music,
    areEffectsEnabled: () => prefs.effects,
    getVolume: () => prefs.volume,
    setEnabled,
    setEffectsEnabled(enabled) { prefs.effects = Boolean(enabled); save(); },
    setVolume(value) { prefs.volume = Math.max(0, Math.min(1, Number(value) || 0)); save(); }
  };
  bind();
})();
