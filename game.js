const canvas = document.getElementById('raceCanvas');
const ctx = canvas.getContext('2d');

// عناصر الواجهة
const btnAr = document.getElementById('btn-ar');
const btnEn = document.getElementById('btn-en');
const difficultySelect = document.getElementById('difficulty');
const quoteDisplay = document.getElementById('quoteDisplay');
const typingInput = document.getElementById('typingInput');
const restartBtn = document.getElementById('restartBtn');
const trackSubtitle = document.getElementById('trackSubtitle');

const wpmDisplay = document.getElementById('wpmDisplay');
const accDisplay = document.getElementById('accDisplay');
const progDisplay = document.getElementById('progDisplay');

const resultModal = document.getElementById('resultModal');
const rankBadge = document.getElementById('rankBadge');
const resultTitle = document.getElementById('resultTitle');
const finalWpm = document.getElementById('finalWpm');
const finalAcc = document.getElementById('finalAcc');
const finalTime = document.getElementById('finalTime');
const nextRaceBtn = document.getElementById('nextRaceBtn');

// مكتبة النصوص العربية والإنجليزية
const TEXTS = {
  ar: [
    "الخيل معقود في نواصيها الخير إلى يوم القيامة والسرعة الحقيقية تبدأ من اتزان الأصابع فوق لوحة المفاتيح دون النظر إليها.",
    "في مضمار السباق الترابي لا ينتصر الأسرع اندفاعاً في البداية بل من يحافظ على إيقاع ثابت ودقة عالية حتى خط النهاية.",
    "إتقان الكتابة السريعة باللغة العربية يمنح المبرمج والكاتب قدرة فائقة على تحويل الأفكار إلى نصوص وأكواد في لحظات خاطفة.",
    "تتسابق الجياد العربية الأصيلة في الصحراء الذهبية تاركة خلفها سحابة من الغبار بينما تتقدم نحو القمة بثبات وعزيمة."
  ],
  en: [
    "Precision and rhythm are the true secrets behind extreme typing speed on any mechanical keyboard.",
    "Under the neon lights of the asphalt circuit, every accurate keystroke pushes your engine closer to the finish line.",
    "Great developers write clean code with effortless speed because their fingers know the layout by pure muscle memory.",
    "Consistency beats raw bursts of speed when navigating sharp corners at over two hundred miles per hour."
  ]
};

// حالة اللعبة
let currentLang = 'ar';
let currentText = '';
let startTime = null;
let raceActive = false;
let raceFinished = false;
let totalTypedChars = 0;
let errorChars = 0;
let worldScroll = 0;

// المتسابقون (اللاعب + 2 منافسين)
let racers = [];
let particles = [];

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);

function getDifficultyWpm() {
  const val = difficultySelect.value;
  if (val === 'easy') return 28;
  if (val === 'hard') return 82;
  return 54;
}

function initRace() {
  resizeCanvas();
  raceActive = false;
  raceFinished = false;
  startTime = null;
  totalTypedChars = 0;
  errorChars = 0;
  particles = [];
  resultModal.classList.add('hidden');

  const pool = TEXTS[currentLang];
  currentText = pool[Math.floor(Math.random() * pool.length)];

  // إعداد اتجاه النص
  const isAr = currentLang === 'ar';
  document.body.classList.toggle('theme-en', !isAr);
  quoteDisplay.dir = isAr ? 'rtl' : 'ltr';
  typingInput.dir = isAr ? 'rtl' : 'ltr';
  typingInput.value = '';
  typingInput.placeholder = isAr
    ? 'ابدأ الكتابة هنا فوراً لبدء سباق الخيل...'
    : 'Start typing here to launch your car...';
  trackSubtitle.textContent = isAr
    ? 'اكتب النص التالي بأقصى سرعة ودقة لقيادة جوادك نحو خط النهاية'
    : 'Type the text below accurately to accelerate your car to the finish line';

  renderQuote('');
  updateHUD(0, 100, 0);

  const baseBotWpm = getDifficultyWpm();
  racers = [
    {
      name: isAr ? 'أنت (الجواد الأصيل)' : 'YOU (APEX GT)',
      isPlayer: true,
      progress: 0,
      targetProgress: 0,
      speed: 0,
      phase: 0,
      color: isAr ? '#d97706' : '#38bdf8',
      accent: isAr ? '#fef3c7' : '#e0f2fe',
      finishedTime: null
    },
    {
      name: isAr ? 'منافس ١' : 'RIVAL 01',
      isPlayer: false,
      progress: 0,
      targetProgress: 0,
      botWpm: baseBotWpm * 0.92,
      phase: 1.7,
      color: isAr ? '#78350f' : '#f43f5e',
      accent: '#fecdd3',
      finishedTime: null
    },
    {
      name: isAr ? 'منافس ٢' : 'RIVAL 02',
      isPlayer: false,
      progress: 0,
      targetProgress: 0,
      botWpm: baseBotWpm * 1.06,
      phase: 3.4,
      color: isAr ? '#334155' : '#a855f7',
      accent: '#e9d5ff',
      finishedTime: null
    }
  ];

  typingInput.focus();
}

function renderQuote(typed) {
  quoteDisplay.innerHTML = '';
  for (let i = 0; i < currentText.length; i++) {
    const span = document.createElement('span');
    span.className = 'char';
    span.textContent = currentText[i];

    if (i < typed.length) {
      if (typed[i] === currentText[i]) {
        span.classList.add('correct');
      } else {
        span.classList.add('incorrect');
      }
    } else if (i === typed.length) {
      span.classList.add('current');
    }
    quoteDisplay.appendChild(span);
  }
}

function updateHUD(wpm, acc, prog) {
  wpmDisplay.textContent = Math.round(wpm);
  accDisplay.textContent = `${Math.round(acc)}%`;
  progDisplay.textContent = `${Math.round(prog * 100)}%`;
}

// استقبال الكتابة
typingInput.addEventListener('input', () => {
  if (raceFinished) return;
  const typed = typingInput.value;

  if (!raceActive && typed.length > 0) {
    raceActive = true;
    startTime = performance.now();
  }

  totalTypedChars++;
  let correctCount = 0;
  let currentErrors = 0;

  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === currentText[i]) {
      correctCount++;
    } else {
      currentErrors++;
    }
  }
  if (typed.length > 0 && typed[typed.length - 1] !== currentText[typed.length - 1]) {
    errorChars++;
  }

  renderQuote(typed);

  const progress = Math.min(1, correctCount / currentText.length);
  racers[0].targetProgress = progress;

  const elapsedMin = Math.max(0.01, (performance.now() - startTime) / 60000);
  const wpm = (correctCount / 5) / elapsedMin;
  const acc = Math.max(0, ((totalTypedChars - errorChars) / Math.max(1, totalTypedChars)) * 100);

  updateHUD(wpm, acc, progress);

  // إنهاء السباق للاعب
  if (typed === currentText) {
    racers[0].progress = 1;
    racers[0].finishedTime = (performance.now() - startTime) / 1000;
    finishRace(wpm, acc, racers[0].finishedTime);
  }
});

function finishRace(wpm, acc, seconds) {
  raceFinished = true;
  raceActive = false;

  // حساب المركز
  let rank = 1;
  if (racers[1].progress >= 1) rank++;
  if (racers[2].progress >= 1) rank++;

  const ranksAr = ['المركز الأول 🏆', 'المركز الثاني 🥈', 'المركز الثالث 🥉'];
  const ranksEn = ['1ST PLACE 🏆', '2ND PLACE 🥈', '3RD PLACE 🥉'];

  rankBadge.textContent = currentLang === 'ar' ? ranksAr[rank - 1] : ranksEn[rank - 1];
  resultTitle.textContent = currentLang === 'ar' ? 'اكتمل السباق!' : 'RACE COMPLETE!';
  finalWpm.textContent = `${Math.round(wpm)} WPM`;
  finalAcc.textContent = `${Math.round(acc)}%`;
  finalTime.textContent = `${seconds.toFixed(1)}s`;

  setTimeout(() => {
    resultModal.classList.remove('hidden');
  }, 450);
}

// ==========================================
// محرك الرسم 60 FPS (خيول ترابية / سيارات أسفلت)
// ==========================================

function spawnParticle(x, y, isDirt) {
  particles.push({
    x,
    y,
    vx: isDirt ? (Math.random() * 2.5 + 1) : -(Math.random() * 4 + 2),
    vy: (Math.random() - 0.7) * 2.2,
    size: isDirt ? (Math.random() * 4 + 2) : (Math.random() * 3 + 1.5),
    alpha: 0.85,
    color: isDirt ? '#b45309' : '#38bdf8'
  });
}

function drawDirtTrack(w, h) {
  // سماء الغروب الصحراوي
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.36);
  skyGrad.addColorStop(0, '#1e1b4b');
  skyGrad.addColorStop(0.55, '#7c2d12');
  skyGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h * 0.36);

  // شمس دافئة في الأفق
  ctx.beginPath();
  ctx.arc(w * 0.18, h * 0.28, 36, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.35)';
  ctx.fill();

  // كثبان رملية بعيدة
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.36);
  for (let x = 0; x <= w; x += 60) {
    const wave = Math.sin((x + worldScroll * 0.25) * 0.008) * 14;
    ctx.lineTo(x, h * 0.34 + wave);
  }
  ctx.lineTo(w, h * 0.38);
  ctx.lineTo(0, h * 0.38);
  ctx.fill();

  // الأرضية الترابية للمضمار
  const dirtGrad = ctx.createLinearGradient(0, h * 0.36, 0, h);
  dirtGrad.addColorStop(0, '#78350f');
  dirtGrad.addColorStop(0.5, '#5c280b');
  dirtGrad.addColorStop(1, '#3b1806');
  ctx.fillStyle = dirtGrad;
  ctx.fillRect(0, h * 0.36, w, h * 0.64);

  // مسارات وحبيبات تراب متحركة
  const laneTop = h * 0.42;
  const laneHeight = (h * 0.54) / 3;

  for (let i = 0; i < 3; i++) {
    const y = laneTop + i * laneHeight;
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.14)';
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = worldScroll * 1.4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + laneHeight - 6);
    ctx.lineTo(w, y + laneHeight - 6);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // خط النهاية على اليسار (لأن العربية من اليمين لليسار)
  const finishX = 85;
  ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.fillRect(finishX, laneTop - 10, 6, h * 0.56);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 12px Segoe UI';
  ctx.fillText('النهاية', finishX - 14, laneTop - 16);
}

// رسم حصان بحركة مفاصل دقيقة (60 FPS)
function drawHorse(x, y, phase, speed, color, accent, label, isPlayer) {
  ctx.save();
  ctx.translate(x, y);

  // اتجاه الحصان نحو اليسار
  const gallop = Math.sin(phase);
  const gallop2 = Math.cos(phase);
  const bodyBob = Math.abs(gallop) * (speed > 0.2 ? 5 : 1.5);

  // ظل الحصان على التراب
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 34 - bodyBob * 0.8, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bodyBob);

  // الذيل المتطاير
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, -4);
  ctx.quadraticCurveTo(42, -8 + gallop * 8, 48, 6 + gallop2 * 6);
  ctx.stroke();

  // القوائم الخلفية والأمامية بحركة فيزيائية متناغمة
  const drawLeg = (hipX, hipY, angle1, angle2) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(angle1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();

    ctx.translate(0, 14);
    ctx.rotate(angle2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 13);
    ctx.stroke();
    ctx.restore();
  };

  const amp = speed > 0.15 ? 0.75 : 0.12;
  // قوائم خلفية
  drawLeg(18, 6, -gallop * amp, Math.max(0, gallop2 * amp));
  drawLeg(22, 6, gallop * amp, Math.max(0, -gallop2 * amp));
  // قوائم أمامية
  drawLeg(-18, 6, gallop2 * amp, Math.max(0, gallop * amp));
  drawLeg(-14, 6, -gallop2 * amp, Math.max(0, -gallop * amp));

  // الجذع
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(2, 0, 26, 11, gallop * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // الرقبة والرأس
  ctx.save();
  ctx.translate(-20, -4);
  ctx.rotate(-0.35 + gallop2 * 0.12);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-7, -22, 13, 24, 6);
  ctx.fill();

  // رأس الحصان
  ctx.translate(-2, -22);
  ctx.rotate(-0.45);
  ctx.beginPath();
  ctx.roundRect(-14, -5, 18, 9, 4);
  ctx.fill();

  // الأذن والعين
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-6, -1, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // شارة اللاعب فوق الحصان
  if (isPlayer) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-6, -42);
    ctx.lineTo(6, -42);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#fef3c7';
  ctx.font = isPlayer ? 'bold 12px Segoe UI' : '11px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, -46);

  ctx.restore();
}

function drawAsphaltTrack(w, h) {
  // سماء ليلية حديثة وأفق مدينة مضيء
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.36);
  skyGrad.addColorStop(0, '#020617');
  skyGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h * 0.36);

  // أضواء أفقية خافتة
  ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
  for (let x = 0; x < w; x += 90) {
    const bh = 25 + ((x * 13) % 45);
    ctx.fillRect((x - (worldScroll * 0.3) % 90), h * 0.36 - bh, 55, bh);
  }

  // طريق الأسفلت
  const roadGrad = ctx.createLinearGradient(0, h * 0.36, 0, h);
  roadGrad.addColorStop(0, '#1e293b');
  roadGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, h * 0.36, w, h * 0.64);

  // حواجز نيون علوية وسفلية
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, h * 0.36, w, 3);
  ctx.fillRect(0, h - 4, w, 4);

  const laneTop = h * 0.42;
  const laneHeight = (h * 0.54) / 3;

  for (let i = 0; i < 3; i++) {
    const y = laneTop + i * laneHeight;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.setLineDash([28, 28]);
    ctx.lineDashOffset = worldScroll * 2.2;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y + laneHeight - 6);
    ctx.lineTo(w, y + laneHeight - 6);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // خط النهاية على اليمين (لأن الإنجليزية من اليسار لليمين)
  const finishX = w - 85;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(finishX, laneTop - 10, 6, h * 0.56);
  ctx.font = 'bold 12px Segoe UI';
  ctx.fillText('FINISH', finishX - 18, laneTop - 16);
}

// رسم سيارة رياضية على الأسفلت
function drawCar(x, y, phase, speed, color, accent, label, isPlayer) {
  ctx.save();
  ctx.translate(x, y);

  const vib = speed > 0.2 ? Math.sin(phase * 2) * 0.8 : 0;
  ctx.translate(0, vib);

  // شعاع المصابيح الأمامية
  const beam = ctx.createLinearGradient(35, 0, 125, 0);
  beam.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
  beam.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(36, -2);
  ctx.lineTo(125, -18);
  ctx.lineTo(125, 16);
  ctx.lineTo(36, 8);
  ctx.closePath();
  ctx.fill();

  // ظل السيارة
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 44, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // هيكل السيارة الرياضي
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, 10);
  ctx.lineTo(-40, -2);
  ctx.lineTo(-22, -13);
  ctx.lineTo(14, -13);
  ctx.lineTo(38, -2);
  ctx.lineTo(42, 10);
  ctx.closePath();
  ctx.fill();

  // زجاج المقصورة
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(-16, -11);
  ctx.lineTo(10, -11);
  ctx.lineTo(24, -2);
  ctx.lineTo(-20, -2);
  ctx.closePath();
  ctx.fill();

  // إضاءة خلفية حمراء
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-42, -1, 4, 6);

  // العجلات مع دوران الإطارات
  const drawWheel = (wx) => {
    ctx.save();
    ctx.translate(wx, 11);
    ctx.rotate(phase * 1.6);
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();
  };

  drawWheel(-23);
  drawWheel(23);

  ctx.fillStyle = '#f8fafc';
  ctx.font = isPlayer ? 'bold 12px Segoe UI' : '11px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, -24);

  ctx.restore();
}

// حلقة التحديث الرئيسية 60 FPS
let lastFrameTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  const rect = canvas.parentElement.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  const isAr = currentLang === 'ar';

  // تحديث حركة المنافسين واللاعب بسلاسة فيزيائية
  const charsPerSecFactor = currentText.length || 120;

  racers.forEach((r) => {
    if (!r.isPlayer && raceActive && !raceFinished) {
      const charsPerSec = (r.botWpm * 5) / 60;
      r.targetProgress = Math.min(1, r.targetProgress + (charsPerSec / charsPerSecFactor) * dt);
      if (r.targetProgress >= 1 && !r.finishedTime) {
        r.finishedTime = (now - startTime) / 1000;
      }
    }

    const prev = r.progress;
    r.progress += (r.targetProgress - r.progress) * Math.min(1, dt * 8);
    r.speed = Math.abs(r.progress - prev) / Math.max(0.001, dt);
    r.phase += dt * (4 + r.speed * 95);
  });

  worldScroll += dt * (raceActive ? 140 : 25);

  // رسم الخلفية والمضمار
  ctx.clearRect(0, 0, w, h);
  if (isAr) {
    drawDirtTrack(w, h);
  } else {
    drawAsphaltTrack(w, h);
  }

  // رسم المتسابقين
  const laneTop = h * 0.42;
  const laneHeight = (h * 0.54) / 3;
  const startX = isAr ? w - 95 : 95;
  const endX = isAr ? 95 : w - 95;

  racers.forEach((r, idx) => {
    const laneY = laneTop + idx * laneHeight + laneHeight * 0.56;
    const x = startX + (endX - startX) * r.progress;

    if (r.speed > 0.04 && Math.random() < 0.45) {
      spawnParticle(isAr ? x + 20 : x - 36, laneY + 18, isAr);
    }

    if (isAr) {
      drawHorse(x, laneY, r.phase, r.speed, r.color, r.accent, r.name, r.isPlayer);
    } else {
      drawCar(x, laneY, r.phase, r.speed, r.color, r.accent, r.name, r.isPlayer);
    }
  });

  // تحديث ورسم جزيئات الغبار أو الطاقة
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= dt * 1.6;
    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  requestAnimationFrame(loop);
}

// تبديل اللغة
btnAr.addEventListener('click', () => {
  if (currentLang === 'ar') return;
  currentLang = 'ar';
  btnAr.classList.add('active');
  btnEn.classList.remove('active');
  initRace();
});

btnEn.addEventListener('click', () => {
  if (currentLang === 'en') return;
  currentLang = 'en';
  btnEn.classList.add('active');
  btnAr.classList.remove('active');
  initRace();
});

difficultySelect.addEventListener('change', initRace);
restartBtn.addEventListener('click', initRace);
nextRaceBtn.addEventListener('click', initRace);

// التشغيل الأولي
initRace();
requestAnimationFrame(loop);
