// Web Audio API Synthesizer (Klezmer loop + Bonkers SFX) & Firefox-safe TTS
window.ShabbatAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let musicEnabled = true;
  let ttsEnabled = true;
  let klezmerTimer = null;
  let stepIdx = 0;
  let selectedVoice = null;
  let currentUtter = null;

  // Expressive D Freygish (Ahava Rabbah) Klezmer-style melody
  const MELODY = [
    293.66, 293.66, 369.99, 392.00,
    440.00, 466.16, 440.00, 392.00,
    369.99, 392.00, 440.00, 369.99,
    311.13, 293.66, 293.66, 0,
    440.00, 440.00, 466.16, 523.25,
    587.33, 523.25, 466.16, 440.00,
    392.00, 440.00, 392.00, 369.99,
    311.13, 293.66, 587.33, 0
  ];
  const BASS = [146.83, 220.00, 146.83, 220.00, 155.56, 220.00, 146.83, 220.00];

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx({ latencyHint: 'interactive' });
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Unlock AudioContext on any user gesture (required by Firefox)
  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    }, { passive: true });
  });

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length) {
      selectedVoice =
        voices.find((v) => v.localService && v.lang && v.lang.startsWith('en') && v.default) ||
        voices.find((v) => v.localService && v.lang && v.lang.startsWith('en')) ||
        voices.find((v) => v.lang && v.lang.startsWith('en')) ||
        voices[0];
    }
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function playTone(freq, duration, type = 'triangle', gainVal = 0.08, slideTo = null) {
    if (!freq) return;
    const c = ensureCtx();
    if (c.state === 'suspended') return;

    const now = c.currentTime + 0.015;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function startKlezmer() {
    if (klezmerTimer || !musicEnabled) return;
    ensureCtx();
    klezmerTimer = setInterval(() => {
      if (!musicEnabled) return;
      const mFreq = MELODY[stepIdx % MELODY.length];
      const bFreq = BASS[stepIdx % BASS.length];
      if (mFreq) {
        playTone(mFreq, 0.14, 'sawtooth', 0.095);
        playTone(mFreq * 2, 0.12, 'triangle', 0.04);
      }
      if (stepIdx % 2 === 0) playTone(bFreq, 0.16, 'triangle', 0.11);
      stepIdx++;
    }, 160);
  }

  function stopKlezmer() {
    if (klezmerTimer) {
      clearInterval(klezmerTimer);
      klezmerTimer = null;
    }
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;
    if (musicEnabled) startKlezmer();
    else stopKlezmer();
    return musicEnabled;
  }

  function toggleTTS() {
    ttsEnabled = !ttsEnabled;
    if (!ttsEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return ttsEnabled;
  }

  function playHit() {
    ensureCtx();
    playTone(520, 0.09, 'square', 0.11, 190);
    playTone(880, 0.06, 'sine', 0.08, 1240);
  }

  function playWall() {
    ensureCtx();
    playTone(340, 0.06, 'triangle', 0.08, 220);
  }

  function playScore() {
    ensureCtx();
    [293.66, 369.99, 440.00, 587.33].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.22, 'sawtooth', 0.07), i * 90);
    });
  }

  function playReject() {
    ensureCtx();
    playTone(300, 0.45, 'sawtooth', 0.12, 95);
    setTimeout(() => playTone(160, 0.5, 'square', 0.1, 70), 200);
  }

  function speak(text, onStart, onEnd) {
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      if (onEnd) onEnd();
    };

    if (!ttsEnabled || !('speechSynthesis' in window)) {
      if (onStart) onStart();
      setTimeout(finish, Math.min(3200, Math.max(1400, text.length * 45)));
      return;
    }

    const synth = window.speechSynthesis;
    const doSpeak = () => {
      if (!selectedVoice) loadVoices();
      if (synth.paused) synth.resume();
      const utter = new SpeechSynthesisUtterance(text);
      currentUtter = utter; // Prevent Firefox GC from collecting utterance mid-speech
      utter.lang = 'en-US';
      if (selectedVoice) utter.voice = selectedVoice;
      utter.volume = 1.0;
      utter.rate = 1.05;
      utter.pitch = 1.0;
      utter.onstart = () => { if (onStart) onStart(); };
      utter.onend = () => { currentUtter = null; finish(); };
      utter.onerror = () => { currentUtter = null; finish(); };
      if (onStart) onStart();
      synth.speak(utter);
      setTimeout(finish, Math.min(8000, Math.max(2200, text.length * 75)));
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      setTimeout(doSpeak, 150);
    } else {
      doSpeak();
    }
  }

  return {
    ensureCtx,
    startKlezmer,
    stopKlezmer,
    toggleMusic,
    toggleTTS,
    playHit,
    playWall,
    playScore,
    playReject,
    speak
  };
})();
