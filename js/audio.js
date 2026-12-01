// Web Audio API Synthesizer (Klezmer loop + Bonkers SFX) & TTS
window.ShabbatAudio = (() => {
  let ctx = null;
  let musicEnabled = true;
  let ttsEnabled = true;
  let klezmerTimer = null;
  let stepIdx = 0;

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
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playTone(freq, duration, type = 'triangle', gainVal = 0.08, slideTo = null) {
    if (!freq) return;
    const c = ensureCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainVal, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  }

  function startKlezmer() {
    if (klezmerTimer || !musicEnabled) return;
    ensureCtx();
    klezmerTimer = setInterval(() => {
      if (!musicEnabled) return;
      const mFreq = MELODY[stepIdx % MELODY.length];
      const bFreq = BASS[stepIdx % BASS.length];
      if (mFreq) {
        playTone(mFreq, 0.14, 'sawtooth', 0.1);
        playTone(mFreq * 2, 0.12, 'triangle', 0.045);
      }
      if (stepIdx % 2 === 0) playTone(bFreq, 0.16, 'triangle', 0.12);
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
    // Shofar-like celebratory fanfare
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

    window.speechSynthesis.cancel();
    // Small delay after cancel() fixes Firefox silently dropping speechSynthesis.speak()
    setTimeout(() => {
      const utter = new SpeechSynthesisUtterance(text);
      utter.volume = 1.0;
      utter.rate = 1.08;
      utter.pitch = 0.95;
      utter.onstart = () => { if (onStart) onStart(); };
      utter.onend = finish;
      utter.onerror = finish;
      if (onStart) onStart();
      window.speechSynthesis.speak(utter);
      // Fallback in case Firefox does not fire onend
      setTimeout(finish, Math.min(8000, Math.max(2200, text.length * 75)));
    }, 50);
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
