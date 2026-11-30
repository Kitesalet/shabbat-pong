// South Park-style Split-Head Bibi Renderer & Quips
window.BibiRenderer = (() => {
  const img = new Image();
  let loaded = false;
  img.onload = () => { loaded = true; };
  img.src = 'assets/bibi_face.jpg';

  const FACE_MODES = ['squish', 'stretch', 'crosseyed', 'spin', 'giant', 'upsidedown', 'disco'];

  const HIT_QUIPS = [
    'Faster than Tel Aviv traffic!',
    'Extra tahini on that serve!',
    'Is that a coalition or a rally?!',
    '10 out of 10 on the falafel scale!',
    'Shabbat Shalom, watch the spin!',
    'That backhand is pure hummus power!',
    'Even the Knesset cannot block that!',
    'Ballistic Pong tactics activated!',
    'Iron Dome Paddle Defense: ENGAGED!',
    'Unit 8200 calculated that angle!',
    'Cholent-fueled Shabbat reflexes!',
    'IDF Tactical Forehand — approved!'
  ];

  const TTS_RALLY_LINES = [
    'Look at that Iron Dome defense on the paddle!',
    'Unit 8200 could not predict that bounce!',
    'Shabbat Shalom! Keep the rally kosher and fast!',
    'That spin has more power than Friday night cholent!',
    'Israeli Defense Forces Pong Division, hold the line!',
    'Is this Pong or a Knesset budget debate?!'
  ];

  const SERMONS = [
    'Hoxter Family! Observe the tactical backhand! This is how we train for the Shabbat championship!',
    'Attention Hoxter Family! Precision, speed, and extra pita! Israeli Defense Forces Pong tactics at their finest!',
    'What a point! We are training the Hoxter Family with elite Israeli Force Pong skills and reflexes!',
    'Magnificent! The Hoxter Family coalition grows stronger with every single rally!',
    'IDF Shabbat Command announces: more wrist snap, less hesitating! Keep those candles lit!',
    'By order of Shabbat Pong HQ: hydrate with kiddush wine and execute the tactical cross-court smash!'
  ];

  const GOYIMANOL_ROASTS = [
    'Alert! Did Goyimanol just score against a trained Hoxter Family Israeli Force Pong individual?! Impossible! Check the replay!',
    'Whoa, Goyimanol! How did you sneak a point past an elite Hoxter Family Israeli Defense Forces Pong trainee?! Back to Shabbat bootcamp!',
    'Emergency Knesset session! Goyimanol is not supposed to score against a Hoxter Family Israeli Force tactical specialist!',
    'Unbelievable! A non-Hoxter just scored on a certified Hoxter Family IDF Pong warrior! Tighten the Iron Dome immediately!'
  ];

  function randomMode() {
    return FACE_MODES[Math.floor(Math.random() * FACE_MODES.length)];
  }

  function randomQuip() {
    return HIT_QUIPS[Math.floor(Math.random() * HIT_QUIPS.length)];
  }

  function randomRallyTTS() {
    return TTS_RALLY_LINES[Math.floor(Math.random() * TTS_RALLY_LINES.length)];
  }

  function randomSermon() {
    return SERMONS[Math.floor(Math.random() * SERMONS.length)];
  }

  function randomGoyimanolRoast() {
    return GOYIMANOL_ROASTS[Math.floor(Math.random() * GOYIMANOL_ROASTS.length)];
  }

  function drawSouthParkBibi(ctx, cx, cy, baseSize, state) {
    ctx.save();
    ctx.translate(cx, cy);

    const t = performance.now() * 0.015;
    let sx = 1;
    let sy = 1;
    let rot = 0;

    switch (state.faceMode) {
      case 'squish': sx = 1.35; sy = 0.72; break;
      case 'stretch': sx = 0.72; sy = 1.35; break;
      case 'spin': rot = (state.modeTimer || 0) * 10; break;
      case 'giant': sx = 1.28; sy = 1.28; break;
      case 'upsidedown': rot = Math.PI; break;
      case 'disco':
        rot = Math.sin(t) * 0.25;
        sx = 1 + Math.sin(t * 1.5) * 0.15;
        break;
      default: break;
    }

    if (state.isSpeaking) {
      rot += Math.sin(t * 1.4) * 0.08;
    }

    ctx.rotate(rot);
    ctx.scale(sx, sy);

    const w = baseSize;
    const h = baseSize * 1.32;
    const splitRatio = 0.62;
    const mouthGap = state.isSpeaking
      ? (Math.abs(Math.sin(t * 1.8)) * 22 + 4)
      : (state.mouthOpen || 0) * 20;

    if (loaded) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const srcSplit = Math.floor(ih * splitRatio);
      const topH = h * splitRatio;
      const botH = h * (1 - splitRatio);

      // Black South Park inner mouth behind the split
      if (mouthGap > 1) {
        ctx.fillStyle = '#090909';
        ctx.fillRect(-w / 2 + 4, -h / 2 + topH - mouthGap - 4, w - 8, mouthGap + 12);
      }

      // Top half of head (flaps upward)
      ctx.save();
      ctx.translate(0, -mouthGap);
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, topH, [16, 16, 0, 0]);
      ctx.clip();
      ctx.drawImage(img, 0, 0, iw, srcSplit, -w / 2, -h / 2, w, topH);
      ctx.restore();

      // Bottom jaw
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2 + topH, w, botH, [0, 0, 16, 16]);
      ctx.clip();
      ctx.drawImage(img, 0, srcSplit, iw, ih - srcSplit, -w / 2, -h / 2 + topH, w, botH);
      ctx.restore();

      // Cartoon cutout border
      ctx.strokeStyle = state.faceMode === 'disco' ? `hsl(${(t * 40) % 360}, 90%, 60%)` : '#ffd700';
      ctx.lineWidth = 3;
      ctx.strokeRect(-w / 2, -h / 2 - mouthGap, w, topH);
      ctx.strokeRect(-w / 2, -h / 2 + topH, w, botH);

      // Silly googly eyes overlay when crosseyed
      if (state.faceMode === 'crosseyed') {
        const eyeY = -h / 2 + topH * 0.58 - mouthGap;
        [-w * 0.18, w * 0.18].forEach((ex, idx) => {
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(ex, eyeY, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#111';
          ctx.beginPath();
          ctx.arc(ex + (idx === 0 ? 4 : -4), eyeY + 1, 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else {
      ctx.fillStyle = '#f3c6a5';
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }

    ctx.restore();

    // Floating quip bubble above Bibi inside arena
    if (state.quip && state.quipTimer > 0) {
      ctx.save();
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      const pad = 10;
      const tw = ctx.measureText(state.quip).width;
      const bw = tw + pad * 2;
      const bx = cx - bw / 2;
      const by = cy - baseSize * 0.9 - 34;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 28, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#111111';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.quip, cx, by + 14);
      ctx.restore();
    }
  }

  return {
    drawSouthParkBibi,
    randomMode,
    randomQuip,
    randomRallyTTS,
    randomSermon,
    randomGoyimanolRoast
  };
})();
