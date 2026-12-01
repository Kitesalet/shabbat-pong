(() => {
  // DOM Elements
  const gateModal = document.getElementById('gate-modal');
  const gateForm = document.getElementById('gate-form');
  const nameInput = document.getElementById('player-name-input');
  const gateBibiWrap = document.getElementById('gate-bibi-wrap');
  const gateBibiCanvas = document.getElementById('gate-bibi-canvas');
  const gateSpeech = document.getElementById('gate-speech');
  const gateAttempts = document.getElementById('gate-attempts');
  const appEl = document.getElementById('app');

  const lobbyScreen = document.getElementById('lobby-screen');
  const lobbyBibiCanvas = document.getElementById('lobby-bibi-canvas');
  const lobbyBibiSpeech = document.getElementById('lobby-bibi-speech');
  const lobbyModeStep = document.getElementById('lobby-mode-step');
  const lobbyOnlineStep = document.getElementById('lobby-online-step');
  const lobbyBtnAI = document.getElementById('lobby-btn-ai');
  const lobbyBtnLocal = document.getElementById('lobby-btn-local');
  const lobbyBtnOnline = document.getElementById('lobby-btn-online');
  const lobbyOnlineBack = document.getElementById('lobby-online-back');
  const btnBackLobby = document.getElementById('btn-back-lobby');

  const welcomeUserEl = document.getElementById('welcome-user');
  const musicToggleBtn = document.getElementById('music-toggle');
  const ttsToggleBtn = document.getElementById('tts-toggle');

  const btnHost = document.getElementById('btn-host');
  const hostCodeBox = document.getElementById('host-code-box');
  const roomCodeDisplay = document.getElementById('room-code-display');
  const btnCopyCode = document.getElementById('btn-copy-code');
  const joinCodeInput = document.getElementById('join-code-input');
  const btnJoin = document.getElementById('btn-join');
  const netStatusEl = document.getElementById('net-status');

  const p1LabelEl = document.getElementById('p1-label');
  const p2LabelEl = document.getElementById('p2-label');
  const p1ScoreEl = document.getElementById('p1-score');
  const p2ScoreEl = document.getElementById('p2-score');
  const rallyCountEl = document.getElementById('rally-count');
  const bestRallyEl = document.getElementById('best-rally');
  const leaderboardList = document.getElementById('leaderboard-list');

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const sermonOverlay = document.getElementById('sermon-overlay');
  const sermonTextEl = document.getElementById('sermon-text');
  const joinPopup = document.getElementById('join-popup');
  const joinPopupTitle = document.getElementById('join-popup-title');
  const joinPopupText = document.getElementById('join-popup-text');
  const btnStart = document.getElementById('btn-start');
  const btnGuestReady = document.getElementById('btn-guest-ready');
  const btnReset = document.getElementById('btn-reset');
  const arenaSyncStatus = document.getElementById('arena-sync-status');

  // Gate state
  let wrongAttempts = 0;
  let gateBibiState = { isSpeaking: false, faceMode: 'normal', mouthOpen: 0 };
  let playerName = 'Martin Hoxter';

  // Game state
  let mode = 'ai'; // 'ai' | 'local' | 'online'
  let running = false;
  let sermonPaused = false;
  let guestReady = false;
  let rally = 0;
  let bestRally = Number(localStorage.getItem('shabbat_best_rally') || 0);
  bestRallyEl.textContent = bestRally;

  const W = canvas.width;
  const H = canvas.height;
  const PADDLE_W = 16;
  const PADDLE_H = 104;

  const state = {
    p1Y: H / 2 - PADDLE_H / 2,
    p2Y: H / 2 - PADDLE_H / 2,
    p1Score: 0,
    p2Score: 0,
    ballX: W / 2,
    ballY: H / 2,
    ballVX: 6.5,
    ballVY: 4.2,
    ballR: 11,
    trail: [],
    particles: [],
    shake: 0
  };

  const bibiState = {
    isSpeaking: false,
    faceMode: 'normal',
    modeTimer: 0,
    mouthOpen: 0,
    quip: '',
    quipTimer: 0
  };

  const keys = {};
  window.addEventListener('keydown', (e) => { keys[e.key] = true; });
  window.addEventListener('keyup', (e) => { keys[e.key] = false; });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleY = H / rect.height;
    const my = (e.clientY - rect.top) * scaleY;
    if (mode === 'online' && ShabbatNet.getRole() === 'guest') {
      state.p2Y = Math.max(10, Math.min(H - PADDLE_H - 10, my - PADDLE_H / 2));
    } else {
      state.p1Y = Math.max(10, Math.min(H - PADDLE_H - 10, my - PADDLE_H / 2));
    }
  });

  // Gate animation loop
  function renderGateBibi() {
    if (!gateModal.classList.contains('hidden')) {
      const gctx = gateBibiCanvas.getContext('2d');
      gctx.clearRect(0, 0, gateBibiCanvas.width, gateBibiCanvas.height);
      BibiRenderer.drawSouthParkBibi(gctx, 100, 130, 105, gateBibiState);
    }
    if (!lobbyScreen.classList.contains('hidden')) {
      const lctx = lobbyBibiCanvas.getContext('2d');
      lctx.clearRect(0, 0, lobbyBibiCanvas.width, lobbyBibiCanvas.height);
      BibiRenderer.drawSouthParkBibi(lctx, 130, 165, 135, bibiState);
    }
    requestAnimationFrame(renderGateBibi);
  }
  renderGateBibi();

  function openLobby(speakGreeting = true) {
    appEl.classList.add('hidden');
    lobbyScreen.classList.remove('hidden');
    lobbyModeStep.classList.remove('hidden');
    lobbyOnlineStep.classList.add('hidden');
    running = false;

    const lower = playerName.toLowerCase();
    const isGoyimanol = lower === 'goyimanol' || lower === 'goymanol';
    const greet = isGoyimanol
      ? `Ah, ${playerName}! Special Shabbat exception granted! Let's see if you can even survive one rally against a trained Hoxter!`
      : `Shabbat Shalom, ${playerName}! Welcome to the Shabbat Pong Arena! Prepare yourself — you will be facing your ultimate rival, Goymanol! Choose your battle mode!`;

    lobbyBibiSpeech.textContent = greet;
    if (speakGreeting) {
      bibiState.faceMode = 'disco';
      ShabbatAudio.speak(
        greet,
        () => { bibiState.isSpeaking = true; },
        () => { bibiState.isSpeaking = false; bibiState.faceMode = 'normal'; }
      );
    }
  }

  function updateOnlineControls() {
    if (mode !== 'online') {
      btnStart.classList.remove('hidden');
      btnStart.disabled = false;
      btnStart.textContent = '▶ Start / Serve';
      btnReset.classList.remove('hidden');
      btnGuestReady.classList.add('hidden');
      arenaSyncStatus.innerHTML = 'Controls: <strong>W / S</strong> or <strong>Mouse</strong> (P1) | <strong>↑ / ↓</strong> (P2 Local)';
      return;
    }

    const isHost = ShabbatNet.getRole() === 'host';
    if (isHost) {
      btnGuestReady.classList.add('hidden');
      btnStart.classList.remove('hidden');
      btnReset.classList.remove('hidden');
      btnStart.disabled = !guestReady;
      btnStart.textContent = guestReady ? '▶ Start / Serve' : '⏳ Waiting for Opponent to Accept...';
      arenaSyncStatus.textContent = guestReady
        ? 'Opponent accepted! Press Start / Serve to begin.'
        : 'Waiting for opponent to click "Accept & Ready Up"...';
    } else {
      btnStart.classList.add('hidden');
      btnReset.classList.add('hidden');
      btnGuestReady.classList.remove('hidden');
      btnGuestReady.disabled = guestReady;
      btnGuestReady.textContent = guestReady ? '✓ Accepted — Waiting for Host...' : '✡ Accept & Ready Up';
      arenaSyncStatus.textContent = guestReady
        ? 'Ready! Waiting for Host to start the match...'
        : 'Click "Accept & Ready Up" so Host can start!';
    }
  }

  function enterGame(selectedMode) {
    mode = selectedMode;
    guestReady = false;
    lobbyScreen.classList.add('hidden');
    appEl.classList.remove('hidden');
    if (mode === 'ai') p2LabelEl.textContent = 'Bibi Bot';
    else if (mode === 'local') p2LabelEl.textContent = 'Player 2';
    resetMatch();
    updateOnlineControls();
  }

  // Name Gate Submit
  gateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    ShabbatAudio.ensureCtx();
    const val = nameInput.value.trim();
    if (!val) return;

    const lower = val.toLowerCase();
    const isHoxter = lower.includes('hoxter');
    const isGoyimanol = lower === 'goyimanol' || lower === 'goymanol';

    if (isHoxter || isGoyimanol) {
      playerName = val;
      gateModal.classList.add('hidden');
      welcomeUserEl.textContent = `✡ ${playerName}`;
      p1LabelEl.textContent = playerName;
      ShabbatAudio.startKlezmer();
      renderLeaderboard();
      openLobby(true);
    } else {
      wrongAttempts++;
      gateBibiWrap.classList.remove('hidden');
      ShabbatAudio.playReject();

      let msg = '';
      if (wrongAttempts >= 3) {
        gateBibiState.faceMode = 'spin';
        msg = `Three strikes, ${val}! You are out of the coalition! Security is escorting you straight to the falafel stand!`;
        gateAttempts.textContent = `Attempts: ${wrongAttempts} — Coalition Access Denied!`;
      } else {
        gateBibiState.faceMode = BibiRenderer.randomMode();
        msg = `I cannot validate "${val}"! Only a Hoxter may enter this VIP Shabbat game!`;
        gateAttempts.textContent = `Strike ${wrongAttempts} of 3 — Must contain "Hoxter"`;
      }
      gateSpeech.textContent = msg;
      ShabbatAudio.speak(
        msg,
        () => { gateBibiState.isSpeaking = true; },
        () => { gateBibiState.isSpeaking = false; gateBibiState.faceMode = 'normal'; }
      );
    }
  });

  // Audio toggles
  musicToggleBtn.addEventListener('click', () => {
    const on = ShabbatAudio.toggleMusic();
    musicToggleBtn.textContent = `🎵 Klezmer: ${on ? 'ON' : 'OFF'}`;
  });
  ttsToggleBtn.addEventListener('click', () => {
    const on = ShabbatAudio.toggleTTS();
    ttsToggleBtn.textContent = `🗣️ Bibi TTS: ${on ? 'ON' : 'OFF'}`;
  });

  // Lobby Mode selection
  lobbyBtnAI.addEventListener('click', () => {
    ShabbatNet.disconnect();
    enterGame('ai');
  });
  lobbyBtnLocal.addEventListener('click', () => {
    ShabbatNet.disconnect();
    enterGame('local');
  });
  lobbyBtnOnline.addEventListener('click', () => {
    lobbyModeStep.classList.add('hidden');
    lobbyOnlineStep.classList.remove('hidden');
    lobbyBibiSpeech.textContent = 'Host a game to get a Room Code, or join your friend!';
  });
  lobbyOnlineBack.addEventListener('click', () => {
    ShabbatNet.disconnect();
    lobbyOnlineStep.classList.add('hidden');
    lobbyModeStep.classList.remove('hidden');
  });
  btnBackLobby.addEventListener('click', () => {
    ShabbatNet.disconnect();
    openLobby(false);
  });

  function showJoinPopup(opponentName) {
    const isMeHoxter = playerName.toLowerCase().includes('hoxter');
    const isOppGoyimanol = opponentName.toLowerCase().includes('goyimanol') || opponentName.toLowerCase().includes('goymanol');

    let speech = '';
    if (isMeHoxter && isOppGoyimanol) {
      speech = `Shabbat Shalom, ${playerName}! ${opponentName} is waiting in the arena — go crush them in Shabbat Pong!`;
    } else if (isMeHoxter) {
      speech = `Shabbat Shalom, ${playerName}! You are connected with ${opponentName}! Show off your Israeli Force Pong skills!`;
    } else {
      speech = `Alert! ${opponentName} has joined the Shabbat Pong Arena! Prepare your paddle!`;
    }

    joinPopupTitle.textContent = `✡ ${opponentName} JOINED! ✡`;
    joinPopupText.textContent = speech;
    joinPopup.classList.remove('hidden');
    ShabbatAudio.playScore();

    bibiState.faceMode = 'disco';
    bibiState.quip = `${opponentName} connected!`;
    bibiState.quipTimer = 3.5;

    ShabbatAudio.speak(
      speech,
      () => { bibiState.isSpeaking = true; },
      () => {
        bibiState.isSpeaking = false;
        bibiState.faceMode = 'normal';
      }
    );

    setTimeout(() => {
      joinPopup.classList.add('hidden');
    }, 4200);
  }

  // Online Networking
  ShabbatNet.init({
    onStatus: (msg) => {
      netStatusEl.textContent = msg;
      netStatusEl.classList.toggle('connected', msg.startsWith('Connected'));
    },
    onConnected: (role) => {
      if (role === 'host') {
        p1LabelEl.textContent = playerName;
      } else {
        p2LabelEl.textContent = playerName;
      }
    },
    onData: (data) => {
      if (data.type === 'hello') {
        if (appEl.classList.contains('hidden')) {
          enterGame('online');
          showJoinPopup(data.name);
        }
        if (ShabbatNet.getRole() === 'host') p2LabelEl.textContent = data.name;
        else p1LabelEl.textContent = data.name;
        netStatusEl.textContent = `Connected to ${data.name}!`;
        netStatusEl.classList.add('connected');
      } else if (data.type === 'guest_ready' && ShabbatNet.getRole() === 'host') {
        if (!guestReady) {
          guestReady = true;
          updateOnlineControls();
        }
      } else if (data.type === 'start' && ShabbatNet.getRole() === 'guest') {
        running = true;
      } else if (data.type === 'reset' && ShabbatNet.getRole() === 'guest') {
        resetMatch();
      } else if (data.type === 'paddle' && ShabbatNet.getRole() === 'host') {
        state.p2Y = data.y;
        if (data.ready && !guestReady) {
          guestReady = true;
          updateOnlineControls();
        }
      } else if (data.type === 'state' && ShabbatNet.getRole() === 'guest') {
        state.p1Y = state.p1Y + (data.p1Y - state.p1Y) * 0.5;
        const dx = data.ballX - state.ballX;
        const dy = data.ballY - state.ballY;
        if (Math.hypot(dx, dy) > 60) {
          state.ballX = data.ballX;
          state.ballY = data.ballY;
        } else {
          state.ballX += dx * 0.4;
          state.ballY += dy * 0.4;
        }
        state.ballVX = data.ballVX;
        state.ballVY = data.ballVY;
        state.p1Score = data.p1Score;
        state.p2Score = data.p2Score;
        running = data.running;
        sermonPaused = data.sermonPaused;
        if (!sermonPaused) sermonOverlay.classList.add('hidden');
        rally = data.rally;
        updateScoreUI();
      } else if (data.type === 'hit') {
        triggerHitEffects(data.x, data.y);
      } else if (data.type === 'sermon') {
        showSermon(data.text);
      } else if (data.type === 'sermon_resume') {
        resumeFromSermon();
      }
    }
  });

  btnHost.addEventListener('click', () => {
    ShabbatNet.hostRoom(playerName, (code) => {
      hostCodeBox.classList.remove('hidden');
      roomCodeDisplay.textContent = code;
    });
  });

  btnCopyCode.addEventListener('click', () => {
    navigator.clipboard?.writeText(roomCodeDisplay.textContent);
    btnCopyCode.textContent = 'Copied!';
    setTimeout(() => { btnCopyCode.textContent = 'Copy'; }, 1500);
  });

  btnJoin.addEventListener('click', () => {
    const code = joinCodeInput.value.trim();
    if (code) ShabbatNet.joinRoom(code, playerName);
  });

  // Leaderboard
  function saveLeaderboard(winnerName, score) {
    const list = JSON.parse(localStorage.getItem('shabbat_leaderboard') || '[]');
    list.push({ name: winnerName, score, date: new Date().toLocaleDateString() });
    list.sort((a, b) => b.score - a.score);
    localStorage.setItem('shabbat_leaderboard', JSON.stringify(list.slice(0, 8)));
    renderLeaderboard();
  }

  function renderLeaderboard() {
    const list = JSON.parse(localStorage.getItem('shabbat_leaderboard') || '[]');
    if (list.length === 0) {
      leaderboardList.innerHTML = '<li><span>No matches yet</span><span>Play!</span></li>';
      return;
    }
    leaderboardList.innerHTML = list
      .map((item, idx) => `<li><span>#${idx + 1} ${item.name}</span><strong>${item.score} pts</strong></li>`)
      .join('');
  }

  function updateScoreUI() {
    p1ScoreEl.textContent = state.p1Score;
    p2ScoreEl.textContent = state.p2Score;
    rallyCountEl.textContent = rally;
    if (rally > bestRally) {
      bestRally = rally;
      bestRallyEl.textContent = bestRally;
      localStorage.setItem('shabbat_best_rally', String(bestRally));
    }
  }

  function spawnParticles(x, y, color, count = 22) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 7;
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        color,
        size: 3 + Math.random() * 4
      });
    }
  }

  function triggerHitEffects(x, y) {
    ShabbatAudio.playHit();
    state.shake = 7;
    spawnParticles(x, y, '#ffd700', 12);
    spawnParticles(x, y, '#3b82f6', 12);
    bibiState.faceMode = BibiRenderer.randomMode();
    bibiState.modeTimer = 0;
    bibiState.mouthOpen = 1;
    bibiState.quip = BibiRenderer.randomQuip();
    bibiState.quipTimer = 1.8;

    if (rally > 0 && rally % 5 === 0 && !bibiState.isSpeaking) {
      ShabbatAudio.speak(
        BibiRenderer.randomRallyTTS(),
        () => { bibiState.isSpeaking = true; },
        () => { bibiState.isSpeaking = false; }
      );
    }
  }

  let sermonTimer = null;
  function resumeFromSermon() {
    if (sermonTimer) { clearTimeout(sermonTimer); sermonTimer = null; }
    sermonOverlay.classList.add('hidden');
    sermonPaused = false;
    bibiState.isSpeaking = false;
  }

  function showSermon(text) {
    if (sermonTimer) { clearTimeout(sermonTimer); sermonTimer = null; }
    sermonPaused = true;
    sermonOverlay.classList.remove('hidden');
    sermonTextEl.textContent = text;
    bibiState.faceMode = 'normal';

    const finishSermon = () => {
      if (mode === 'online' && ShabbatNet.getRole() === 'guest') return; // Host controls resume in online mode
      if (mode === 'online' && ShabbatNet.getRole() === 'host') {
        ShabbatNet.send({ type: 'sermon_resume' });
      }
      resumeFromSermon();
    };

    ShabbatAudio.speak(
      text,
      () => { bibiState.isSpeaking = true; },
      () => {
        bibiState.isSpeaking = false;
        finishSermon();
      }
    );
    // Auto-accept fallback after 4.5s
    sermonTimer = setTimeout(finishSermon, 4500);
  }

  function resetBall(dir = 1) {
    state.ballX = W / 2;
    state.ballY = H / 2;
    state.ballVX = dir * 2.6;
    state.ballVY = (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.0);
    state.trail = [];
    rally = 0;
    updateScoreUI();
  }

  function resetMatch() {
    running = false;
    sermonPaused = false;
    sermonOverlay.classList.add('hidden');
    state.p1Score = 0;
    state.p2Score = 0;
    resetBall(1);
    updateScoreUI();
  }

  btnStart.addEventListener('click', () => {
    if (mode === 'online' && (ShabbatNet.getRole() !== 'host' || !guestReady)) return;
    ShabbatAudio.ensureCtx();
    running = true;
    if (mode === 'online') ShabbatNet.send({ type: 'start' }, true);
  });

  btnGuestReady.addEventListener('click', () => {
    if (mode !== 'online' || ShabbatNet.getRole() !== 'guest' || guestReady) return;
    ShabbatAudio.ensureCtx();
    guestReady = true;
    updateOnlineControls();
    ShabbatNet.send({ type: 'guest_ready' }, true);
  });

  btnReset.addEventListener('click', () => {
    if (mode === 'online' && ShabbatNet.getRole() !== 'host') return;
    resetMatch();
    if (mode === 'online') ShabbatNet.send({ type: 'reset' }, true);
  });

  // Draw Menorah decoration on canvas
  function drawMenorah(x, y, scale, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;

    // Base & stem
    ctx.beginPath();
    ctx.moveTo(-18, 30);
    ctx.lineTo(18, 30);
    ctx.moveTo(0, 30);
    ctx.lineTo(0, -18);
    ctx.stroke();

    // 6 curved branches + center
    [-24, -16, -8, 8, 16, 24].forEach((bx) => {
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(bx, 12, bx, -12);
      ctx.stroke();
    });

    // Flickering flames
    [-24, -16, -8, 0, 8, 16, 24].forEach((bx, i) => {
      const fy = bx === 0 ? -22 : -16;
      const flicker = Math.sin(t * 0.012 + i) * 2;
      ctx.fillStyle = '#ff9800';
      ctx.beginPath();
      ctx.ellipse(bx + flicker * 0.3, fy, 3, 6 + flicker * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(bx, fy + 1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // Main Update & Render Loop
  let lastTime = performance.now();
  let lastNetSend = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Timers
    if (bibiState.quipTimer > 0) bibiState.quipTimer -= dt;
    if (bibiState.mouthOpen > 0) bibiState.mouthOpen = Math.max(0, bibiState.mouthOpen - dt * 3.5);
    bibiState.modeTimer += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

    // Controls
    const pSpeed = 9;
    if (mode === 'online' && ShabbatNet.getRole() === 'guest') {
      if (keys['w'] || keys['W'] || keys['ArrowUp']) state.p2Y -= pSpeed;
      if (keys['s'] || keys['S'] || keys['ArrowDown']) state.p2Y += pSpeed;
      state.p2Y = Math.max(10, Math.min(H - PADDLE_H - 10, state.p2Y));
      if (ShabbatNet.isConnected() && now - lastNetSend > 66) {
        lastNetSend = now;
        ShabbatNet.send({ type: 'paddle', y: state.p2Y, ready: guestReady });
      }
      // Smooth local ball prediction between Host updates
      if (running && !sermonPaused) {
        state.ballX += state.ballVX;
        state.ballY += state.ballVY;
        if (state.ballY - state.ballR < 8 || state.ballY + state.ballR > H - 8) {
          state.ballVY *= -1;
        }
      }
    } else {
      if (keys['w'] || keys['W']) state.p1Y -= pSpeed;
      if (keys['s'] || keys['S']) state.p1Y += pSpeed;
      state.p1Y = Math.max(10, Math.min(H - PADDLE_H - 10, state.p1Y));

      if (mode === 'local') {
        if (keys['ArrowUp']) state.p2Y -= pSpeed;
        if (keys['ArrowDown']) state.p2Y += pSpeed;
        state.p2Y = Math.max(10, Math.min(H - PADDLE_H - 10, state.p2Y));
      } else if (mode === 'ai' && running && !sermonPaused) {
        const targetY = state.ballY - PADDLE_H / 2;
        const diff = targetY - state.p2Y;
        state.p2Y += Math.sign(diff) * Math.min(Math.abs(diff), 6.2);
        state.p2Y = Math.max(10, Math.min(H - PADDLE_H - 10, state.p2Y));
      }
    }

    // Physics (Host or Local/AI)
    const isAuthoritative = mode !== 'online' || ShabbatNet.getRole() !== 'guest';
    if (running && !sermonPaused && isAuthoritative) {
      state.ballX += state.ballVX;
      state.ballY += state.ballVY;

      state.trail.push({ x: state.ballX, y: state.ballY });
      if (state.trail.length > 14) state.trail.shift();

      // Top / bottom bounce
      if (state.ballY - state.ballR < 8) {
        state.ballY = 8 + state.ballR;
        state.ballVY *= -1;
        ShabbatAudio.playWall();
      } else if (state.ballY + state.ballR > H - 8) {
        state.ballY = H - 8 - state.ballR;
        state.ballVY *= -1;
        ShabbatAudio.playWall();
      }

      // Left paddle
      if (
        state.ballVX < 0 &&
        state.ballX - state.ballR <= 34 + PADDLE_W &&
        state.ballX + state.ballR >= 34 &&
        state.ballY >= state.p1Y - 6 &&
        state.ballY <= state.p1Y + PADDLE_H + 6
      ) {
        const rel = (state.ballY - (state.p1Y + PADDLE_H / 2)) / (PADDLE_H / 2);
        state.ballVX = Math.min(5.2, Math.abs(state.ballVX) * 1.015);
        state.ballVY = rel * 3.0 + (Math.random() - 0.5) * 0.5;
        state.ballX = 34 + PADDLE_W + state.ballR;
        rally++;
        updateScoreUI();
        triggerHitEffects(state.ballX, state.ballY);
        if (mode === 'online') ShabbatNet.send({ type: 'hit', x: state.ballX, y: state.ballY });
      }

      // Right paddle
      if (
        state.ballVX > 0 &&
        state.ballX + state.ballR >= W - 34 - PADDLE_W &&
        state.ballX - state.ballR <= W - 34 &&
        state.ballY >= state.p2Y - 6 &&
        state.ballY <= state.p2Y + PADDLE_H + 6
      ) {
        const rel = (state.ballY - (state.p2Y + PADDLE_H / 2)) / (PADDLE_H / 2);
        state.ballVX = -Math.min(5.2, Math.abs(state.ballVX) * 1.015);
        state.ballVY = rel * 3.0 + (Math.random() - 0.5) * 0.5;
        state.ballX = W - 34 - PADDLE_W - state.ballR;
        rally++;
        updateScoreUI();
        triggerHitEffects(state.ballX, state.ballY);
        if (mode === 'online') ShabbatNet.send({ type: 'hit', x: state.ballX, y: state.ballY });
      }

      // Scoring
      if (state.ballX < 0 || state.ballX > W) {
        const p2Scored = state.ballX < 0;
        if (p2Scored) state.p2Score++;
        else state.p1Score++;
        ShabbatAudio.playScore();
        updateScoreUI();

        if (state.p1Score >= 7 || state.p2Score >= 7) {
          const winner = state.p1Score >= 7 ? p1LabelEl.textContent : p2LabelEl.textContent;
          saveLeaderboard(winner, Math.max(state.p1Score, state.p2Score));
        }

        const scorerName = (p2Scored ? p2LabelEl.textContent : p1LabelEl.textContent).toLowerCase();
        const defenderName = (p2Scored ? p1LabelEl.textContent : p2LabelEl.textContent).toLowerCase();
        const goyimanolScoredOnHoxter =
          (scorerName.includes('goyimanol') || scorerName.includes('goymanol')) &&
          defenderName.includes('hoxter');

        const sermon = goyimanolScoredOnHoxter
          ? BibiRenderer.randomGoyimanolRoast()
          : BibiRenderer.randomSermon();
        showSermon(sermon);
        if (mode === 'online') ShabbatNet.send({ type: 'sermon', text: sermon });
        resetBall(p2Scored ? 1 : -1);
      }
    }

    // Host always syncs authoritative state to Guest (15Hz to avoid broker throttling)
    if (mode === 'online' && ShabbatNet.getRole() === 'host' && ShabbatNet.isConnected() && now - lastNetSend > 66) {
      lastNetSend = now;
      ShabbatNet.send({
        type: 'state',
        p1Y: state.p1Y,
        ballX: state.ballX,
        ballY: state.ballY,
        ballVX: state.ballVX,
        ballVY: state.ballVY,
        p1Score: state.p1Score,
        p2Score: state.p2Score,
        running,
        sermonPaused,
        rally
      });
    }

    // Update particles
    state.particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt * 1.8;
    });
    state.particles = state.particles.filter((p) => p.life > 0);

    // Draw Arena
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // Israeli Blue & White Court Stripes
    ctx.fillStyle = '#061330';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0038b8';
    ctx.fillRect(0, 14, W, 22);
    ctx.fillRect(0, H - 36, W, 22);

    // Center Star of David watermark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.font = '180px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✡', W / 2, H / 2);

    // Center dashed line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2, 42);
    ctx.lineTo(W / 2, H - 42);
    ctx.stroke();
    ctx.setLineDash([]);

    // Decorative Menorahs
    drawMenorah(115, 76, 0.85, now);
    drawMenorah(W - 115, 76, 0.85, now);
    drawMenorah(115, H - 80, 0.85, now);
    drawMenorah(W - 115, H - 80, 0.85, now);

    // South Park Bibi in the center-top commentator booth
    BibiRenderer.drawSouthParkBibi(ctx, W / 2, 110, 74, bibiState);

    // Ball trail
    state.trail.forEach((pt, idx) => {
      const alpha = (idx + 1) / state.trail.length * 0.45;
      ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, state.ballR * (0.4 + 0.6 * (idx / state.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    });

    // Ball (avoid shadowBlur for 60fps in Firefox)
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(state.ballX, state.ballY, state.ballR + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(state.ballX, state.ballY, state.ballR, 0, Math.PI * 2);
    ctx.fill();

    // Paddles
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(34, state.p1Y, PADDLE_W, PADDLE_H, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(W - 34 - PADDLE_W, state.p2Y, PADDLE_W, PADDLE_H, 6);
    ctx.fill();
    ctx.stroke();

    // Particles
    state.particles.forEach((p) => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (!running) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 28px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press "Start / Serve" to Begin Shabbat Pong!', W / 2, H / 2 + 65);
    }

    ctx.restore();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
