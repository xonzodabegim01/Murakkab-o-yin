/* =========================================================
   NUMPUZ PRO — COMPLETE GAME ENGINE & LOGIC (BALANCED EXTENDED TIME)
   - 100% Solvable Board Generator (Legal Reverse-Shuffle)
   - 100 Progressive Levels + 5 Classic Quick Modes (3x3..7x7)
   - Real Timer with Pause / Resume / Lose State
   - Coin Economy, Shop, Daily Rewards, Hint (Manhattan AI), Undo
   - Full localStorage Persistence + Web Audio Synthesizer
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'numpuz_pro_save_v1';

  // ==================== 100 LEVELS CONFIGURATION (TO'G'RILANGAN VAQTLAR) ====================
  function buildLevels() {
    const levels = [];
    for (let id = 1; id <= 100; id++) {
      let tier = 'Beginner';
      let size = 3;
      let timeLimit = 180;
      let coins = 15;
      let shuffleMoves = 25;

      if (id <= 10) {
        tier = 'Beginner';
        size = 3;
        timeLimit = 200 - (id - 1) * 2; // 3x3 (Easy): ~3-3.3 daqiqa
        coins = 15;
        shuffleMoves = 18 + id * 3;
      } else if (id <= 20) {
        tier = 'Easy';
        size = 3;
        timeLimit = 220 - (id - 11) * 2; // 3x3: ~3.5 daqiqa
        coins = 20;
        shuffleMoves = 45 + (id - 10) * 4;
      } else if (id <= 35) {
        tier = 'Normal';
        size = 4;
        timeLimit = 260 - Math.floor((id - 21) * 1.5); // 4x4: ~4 daqiqa
        coins = 35;
        shuffleMoves = 60 + (id - 20) * 4;
      } else if (id <= 50) {
        tier = 'Medium';
        size = 4;
        timeLimit = 300 - Math.floor((id - 36) * 1.5); // 4x4: ~5 daqiqa
        coins = 50;
        shuffleMoves = 100 + (id - 35) * 5;
      } else if (id <= 65) {
        tier = 'Hard';
        size = 5;
        timeLimit = 360 - Math.floor((id - 51) * 2); // 5x5: ~6 daqiqa
        coins = 75;
        shuffleMoves = 130 + (id - 50) * 5;
      } else if (id <= 80) {
        tier = 'Expert';
        size = 5;
        timeLimit = 420 - Math.floor((id - 66) * 2); // 5x5: ~7 daqiqa
        coins = 100;
        shuffleMoves = 180 + (id - 65) * 6;
      } else if (id <= 90) {
        tier = 'Master';
        size = 6;
        timeLimit = 480 - (id - 81) * 3; // 6x6: ~8 daqiqa
        coins = 150;
        shuffleMoves = 220 + (id - 80) * 8;
      } else {
        tier = 'Legendary';
        size = 7;
        timeLimit = 540 - (id - 91) * 3; // 7x7 (Master): ~9 daqiqa
        coins = 250;
        shuffleMoves = 280 + (id - 90) * 10;
      }

      levels.push({
        id,
        tier,
        size,
        timeLimit: Math.max(120, Math.round(timeLimit)),
        coins,
        shuffleMoves
      });
    }
    return levels;
  }

  const LEVELS = buildLevels();

  const CLASSIC_MODES = {
    3: { tier: 'Easy', size: 3, timeLimit: 180, coins: 20, shuffleMoves: 55 },   // 3 daqiqa
    4: { tier: 'Normal', size: 4, timeLimit: 240, coins: 35, shuffleMoves: 110 }, // 4 daqiqa
    5: { tier: 'Hard', size: 5, timeLimit: 360, coins: 75, shuffleMoves: 170 },   // 6 daqiqa
    6: { tier: 'Expert', size: 6, timeLimit: 480, coins: 100, shuffleMoves: 240 },// 8 daqiqa
    7: { tier: 'Master', size: 7, timeLimit: 600, coins: 150, shuffleMoves: 320 } // 10 daqiqa
  };

  const SHOP_ITEMS = [
    {
      id: 'theme-purple',
      name: 'Purple Theme',
      desc: 'Klassik Royal Purple & Deep Pink neon uslubi',
      price: 0,
      type: 'theme',
      previewBg: 'linear-gradient(135deg, #8000FF, #FF1493)'
    },
    {
      id: 'theme-pink',
      name: 'Pink Theme',
      desc: 'Yorqin Deep Pink & Light Pink glamor dizayn',
      price: 120,
      type: 'theme',
      previewBg: 'linear-gradient(135deg, #FF1493, #FF69B4)'
    },
    {
      id: 'theme-neon',
      name: 'Neon Cyber Theme',
      desc: 'Kiber-neon elektr ranglar va yorqin kontur',
      price: 250,
      type: 'theme',
      previewBg: 'linear-gradient(135deg, #7b2cbf, #00f5d4)'
    },
    {
      id: 'theme-gold',
      name: 'Gold Champion Theme',
      desc: 'Qirollik oltin plitkalar va premium jilo',
      price: 400,
      type: 'theme',
      previewBg: 'linear-gradient(135deg, #ffd166, #fb8500)'
    },
    {
      id: 'special-crystal',
      name: 'Special Tile Design',
      desc: 'Kristall shisha qirrali maxsus plitka effekti',
      price: 300,
      type: 'tile',
      previewBg: 'linear-gradient(135deg, #FF69B4, #8000FF)'
    }
  ];

  const DAILY_REWARDS = [20, 30, 50, 70, 100, 150, 300];

  // ==================== DEFAULT SAVE STATE ====================
  function getDefaultState() {
    return {
      coins: 100,
      highScore: 0,
      unlockedLevel: 1,
      completedLevels: {}, 
      quickRecords: {},    
      ownedItems: ['theme-purple'],
      activeTheme: 'theme-purple',
      specialTileActive: false,
      daily: {
        dayIndex: 0,      
        lastClaimDate: '' 
      },
      settings: {
        sound: true,
        music: false,
        vibration: true,
        lightMode: false
      }
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const def = getDefaultState();
      return {
        ...def,
        ...parsed,
        daily: { ...def.daily, ...(parsed.daily || {}) },
        settings: { ...def.settings, ...(parsed.settings || {}) }
      };
    } catch {
      return getDefaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // ==================== SOUND ENGINE (WEB AUDIO API) ====================
  let audioCtx = null;
  let musicInterval = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTone(freq, type = 'sine', duration = 0.12, gainVal = 0.14) {
    if (!state.settings.sound) return;
    ensureAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function playSlideSound() {
    playTone(340, 'triangle', 0.09, 0.15);
    vibrate(15);
  }

  function playButtonSound() {
    playTone(520, 'sine', 0.07, 0.1);
  }

  function playWinSound() {
    if (!state.settings.sound) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => playTone(n, 'triangle', 0.28, 0.18), idx * 110);
    });
    vibrate([40, 40, 80]);
  }

  function playLoseSound() {
    if (!state.settings.sound) return;
    [320, 260, 190].forEach((n, idx) => {
      setTimeout(() => playTone(n, 'sawtooth', 0.25, 0.12), idx * 140);
    });
    vibrate([100, 50, 100]);
  }

  function updateBackgroundMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
    if (!state.settings.music) return;

    const scale = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0];
    let step = 0;
    musicInterval = setInterval(() => {
      if (!state.settings.music) return;
      ensureAudio();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = scale[step % scale.length];
      gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.58);
      step++;
    }, 650);
  }

  function vibrate(pattern) {
    if (state.settings.vibration && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  // ==================== ACTIVE GAME SESSION STATE ====================
  let selectedQuickSize = 4;
  let currentSession = {
    mode: 'classic', 
    levelId: null,
    size: 4,
    tier: 'Normal',
    timeLimit: 240,
    timeLeft: 240,
    coinReward: 35,
    shuffleMoves: 110,
    board: [],       
    history: [],     
    moves: 0,
    status: 'idle',  
    timerId: null,
    countdownId: null,
    hintTileVal: null
  };

  // ==================== DOM REFERENCES ====================
  const screens = {
    home: document.getElementById('homeScreen'),
    levels: document.getElementById('levelsScreen'),
    game: document.getElementById('gameScreen'),
    shop: document.getElementById('shopScreen')
  };

  const puzzleBoardEl = document.getElementById('puzzleBoard');
  const timerDisplay = document.getElementById('timerDisplay');
  const timerCard = document.getElementById('timerCard');
  const movesDisplay = document.getElementById('movesDisplay');
  const levelBestDisplay = document.getElementById('levelBestDisplay');
  const countdownOverlay = document.getElementById('countdownOverlay');
  const countdownNumber = document.getElementById('countdownNumber');
  const pauseOverlay = document.getElementById('pauseOverlay');

  // ==================== UI & THEME SYNC ====================
  function applyVisualTheme() {
    document.body.classList.remove('theme-purple', 'theme-pink', 'theme-neon', 'theme-gold');
    document.body.classList.add(state.activeTheme || 'theme-purple');
    document.body.classList.toggle('special-crystal', Boolean(state.specialTileActive));
    document.body.classList.toggle('light-mode', Boolean(state.settings.lightMode));
  }

  function updateGlobalHeader() {
    document.getElementById('coinBalanceDisplay').textContent = state.coins;
    document.getElementById('highScoreDisplay').textContent = state.highScore;

    const lvl = state.unlockedLevel;
    document.getElementById('playerRankBadge').textContent = `LVL ${lvl}`;
    const lvlInfo = LEVELS[Math.min(lvl - 1, 99)];
    document.getElementById('playerTierText').textContent = lvlInfo.tier;

    const soundBtn = document.getElementById('gameSoundBtn');
    if (soundBtn) soundBtn.textContent = state.settings.sound ? '🔊' : '🔇';

    const canClaim = canClaimDailyToday();
    document.getElementById('dailyDot').classList.toggle('hidden', !canClaim);
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.add('hidden'), 2400);
  }

  function switchScreen(name) {
    stopAllTimers();
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
    updateGlobalHeader();
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  // ==================== 100% SOLVABLE PUZZLE GENERATOR ====================
  function generateSolvableBoard(size, shuffleSteps) {
    const total = size * size;
    const board = [];
    for (let i = 1; i < total; i++) board.push(i);
    board.push(0); 

    let emptyIdx = total - 1;
    let prevEmptyIdx = -1;

    for (let step = 0; step < shuffleSteps; step++) {
      const neighbors = getNeighborIndices(emptyIdx, size).filter(idx => idx !== prevEmptyIdx);
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      board[emptyIdx] = board[pick];
      board[pick] = 0;
      prevEmptyIdx = emptyIdx;
      emptyIdx = pick;
    }

    if (isBoardSolved(board)) {
      const neighbors = getNeighborIndices(emptyIdx, size);
      const pick = neighbors[0];
      board[emptyIdx] = board[pick];
      board[pick] = 0;
    }

    return board;
  }

  function getNeighborIndices(idx, size) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    const list = [];
    if (r > 0) list.push((r - 1) * size + c);
    if (r < size - 1) list.push((r + 1) * size + c);
    if (c > 0) list.push(r * size + (c - 1));
    if (c < size - 1) list.push(r * size + (c + 1));
    return list;
  }

  function isBoardSolved(board) {
    for (let i = 0; i < board.length - 1; i++) {
      if (board[i] !== i + 1) return false;
    }
    return board[board.length - 1] === 0;
  }

  // ==================== GAME START & LIFECYCLE ====================
  function startClassicGame(size) {
    const cfg = CLASSIC_MODES[size];
    currentSession = {
      mode: 'classic',
      levelId: null,
      size: cfg.size,
      tier: cfg.tier,
      timeLimit: cfg.timeLimit,
      timeLeft: cfg.timeLimit,
      coinReward: cfg.coins,
      shuffleMoves: cfg.shuffleMoves,
      board: generateSolvableBoard(cfg.size, cfg.shuffleMoves),
      history: [],
      moves: 0,
      status: 'countdown',
      timerId: null,
      countdownId: null,
      hintTileVal: null
    };

    const rec = state.quickRecords[size];
    levelBestDisplay.textContent = rec ? `${rec.bestMoves} yurish` : '--';
    document.getElementById('gameModeBadge').textContent = `CLASSIC ${size}×${size}`;
    document.getElementById('gameTierTitle').textContent = `${cfg.tier} Mode`;

    prepareBoardScreen();
  }

  function startCampaignLevel(levelId) {
    const cfg = LEVELS[levelId - 1];
    currentSession = {
      mode: 'level',
      levelId: cfg.id,
      size: cfg.size,
      tier: cfg.tier,
      timeLimit: cfg.timeLimit,
      timeLeft: cfg.timeLimit,
      coinReward: cfg.coins,
      shuffleMoves: cfg.shuffleMoves,
      board: generateSolvableBoard(cfg.size, cfg.shuffleMoves),
      history: [],
      moves: 0,
      status: 'countdown',
      timerId: null,
      countdownId: null,
      hintTileVal: null
    };

    const rec = state.completedLevels[levelId];
    levelBestDisplay.textContent = rec ? `${rec.bestMoves} yurish` : '--';
    document.getElementById('gameModeBadge').textContent = `LEVEL ${cfg.id}`;
    document.getElementById('gameTierTitle').textContent = `${cfg.tier} • ${cfg.size}×${cfg.size}`;

    prepareBoardScreen();
  }

  function prepareBoardScreen() {
    switchScreen('game');
    pauseOverlay.classList.add('hidden');
    timerCard.classList.remove('danger-time');
    timerDisplay.textContent = formatTime(currentSession.timeLeft);
    movesDisplay.textContent = '0';

    renderBoard(true);
    runCountdown();
  }

  function runCountdown() {
    stopAllTimers();
    currentSession.status = 'countdown';
    let count = 3;
    countdownOverlay.classList.remove('hidden');
    countdownNumber.textContent = count;
    playTone(440, 'sine', 0.1, 0.12);

    currentSession.countdownId = setInterval(() => {
      count--;
      if (count > 0) {
        countdownNumber.textContent = count;
        countdownNumber.style.animation = 'none';
        void countdownNumber.offsetWidth;
        countdownNumber.style.animation = 'popScale 0.6s ease';
        playTone(440, 'sine', 0.1, 0.12);
      } else {
        clearInterval(currentSession.countdownId);
        currentSession.countdownId = null;
        countdownOverlay.classList.add('hidden');
        playTone(660, 'triangle', 0.16, 0.16);
        beginGameplayTimer();
      }
    }, 650);
  }

  function beginGameplayTimer() {
    currentSession.status = 'playing';
    currentSession.timerId = setInterval(() => {
      if (currentSession.status !== 'playing') return;
      currentSession.timeLeft -= 1;
      timerDisplay.textContent = formatTime(currentSession.timeLeft);

      if (currentSession.timeLeft <= 10 && currentSession.timeLeft > 0) {
        timerCard.classList.add('danger-time');
        playTone(880, 'sine', 0.05, 0.08);
      }

      if (currentSession.timeLeft <= 0) {
        handleLose();
      }
    }, 1000);
  }

  function stopAllTimers() {
    if (currentSession.timerId) {
      clearInterval(currentSession.timerId);
      currentSession.timerId = null;
    }
    if (currentSession.countdownId) {
      clearInterval(currentSession.countdownId);
      currentSession.countdownId = null;
    }
  }

  // ==================== BOARD RENDERING & TILE MOVEMENT ====================
  let tileDomMap = new Map();

  function renderBoard(rebuild = false) {
    const size = currentSession.size;
    const gap = size >= 6 ? 5 : 8;
    const boardRect = puzzleBoardEl.getBoundingClientRect();
    const boardSize = boardRect.width || 320;
    const tileSize = (boardSize - gap * (size + 1)) / size;
    const fontSize = Math.max(13, Math.floor(tileSize * (size >= 6 ? 0.38 : 0.44)));

    if (rebuild) {
      puzzleBoardEl.innerHTML = '';
      tileDomMap.clear();
      for (let val = 1; val < size * size; val++) {
        const el = document.createElement('div');
        el.className = 'tile';
        el.textContent = val;
        el.dataset.val = val;
        el.addEventListener('click', () => handleTileClick(val));
        puzzleBoardEl.appendChild(el);
        tileDomMap.set(val, el);
      }
    }

    currentSession.board.forEach((val, idx) => {
      if (val === 0) return;
      const el = tileDomMap.get(val);
      if (!el) return;

      const r = Math.floor(idx / size);
      const c = idx % size;
      const x = gap + c * (tileSize + gap);
      const y = gap + r * (tileSize + gap);

      el.style.width = `${tileSize}px`;
      el.style.height = `${tileSize}px`;
      el.style.fontSize = `${fontSize}px`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      el.classList.toggle('in-place', val === idx + 1);
      el.classList.toggle('hint-highlight', currentSession.hintTileVal === val);
    });
  }

  window.addEventListener('resize', () => {
    if (screens.game.classList.contains('active')) {
      renderBoard(false);
    }
  });

  function handleTileClick(val) {
    if (currentSession.status !== 'playing') return;
    const idx = currentSession.board.indexOf(val);
    const emptyIdx = currentSession.board.indexOf(0);
    const neighbors = getNeighborIndices(emptyIdx, currentSession.size);

    if (!neighbors.includes(idx)) return;

    currentSession.history.push([...currentSession.board]);
    if (currentSession.history.length > 40) currentSession.history.shift();

    currentSession.board[emptyIdx] = val;
    currentSession.board[idx] = 0;
    currentSession.moves++;
    currentSession.hintTileVal = null;

    movesDisplay.textContent = currentSession.moves;
    playSlideSound();
    renderBoard(false);

    if (isBoardSolved(currentSession.board)) {
      handleWin();
    }
  }

  // ==================== KEYBOARD & TOUCH SWIPE CONTROLS ====================
  document.addEventListener('keydown', (e) => {
    if (currentSession.status !== 'playing') return;
    const size = currentSession.size;
    const emptyIdx = currentSession.board.indexOf(0);
    const r = Math.floor(emptyIdx / size);
    const c = emptyIdx % size;
    let targetIdx = -1;

    if (e.key === 'ArrowUp' && r < size - 1) targetIdx = (r + 1) * size + c;
    if (e.key === 'ArrowDown' && r > 0) targetIdx = (r - 1) * size + c;
    if (e.key === 'ArrowLeft' && c < size - 1) targetIdx = r * size + (c + 1);
    if (e.key === 'ArrowRight' && c > 0) targetIdx = r * size + (c - 1);

    if (targetIdx !== -1) {
      e.preventDefault();
      handleTileClick(currentSession.board[targetIdx]);
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;
  const boardContainer = document.getElementById('boardContainer');

  boardContainer.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  boardContainer.addEventListener('touchend', (e) => {
    if (currentSession.status !== 'playing' || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;

    const size = currentSession.size;
    const emptyIdx = currentSession.board.indexOf(0);
    const r = Math.floor(emptyIdx / size);
    const c = emptyIdx % size;
    let targetIdx = -1;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0 && c < size - 1) targetIdx = r * size + (c + 1);
      if (dx > 0 && c > 0) targetIdx = r * size + (c - 1);
    } else {
      if (dy < 0 && r < size - 1) targetIdx = (r + 1) * size + c;
      if (dy > 0 && r > 0) targetIdx = (r - 1) * size + c;
    }

    if (targetIdx !== -1) {
      handleTileClick(currentSession.board[targetIdx]);
    }
  }, { passive: true });

  // ==================== IN-GAME CONTROLS ====================
  document.getElementById('pauseBtn').addEventListener('click', () => {
    if (currentSession.status !== 'playing') return;
    currentSession.status = 'paused';
    pauseOverlay.classList.remove('hidden');
    playButtonSound();
  });

  document.getElementById('resumeBtn').addEventListener('click', () => {
    if (currentSession.status !== 'paused') return;
    pauseOverlay.classList.add('hidden');
    currentSession.status = 'playing';
    playButtonSound();
  });

  function restartCurrentSession() {
    playButtonSound();
    if (currentSession.mode === 'level') {
      startCampaignLevel(currentSession.levelId);
    } else {
      startClassicGame(currentSession.size);
    }
  }

  document.getElementById('restartBtn').addEventListener('click', restartCurrentSession);
  document.getElementById('pauseRestartBtn').addEventListener('click', restartCurrentSession);

  document.getElementById('undoBtn').addEventListener('click', () => {
    if (currentSession.status !== 'playing') return;
    if (currentSession.history.length === 0) {
      showToast('Bekor qilinadigan yurish yo‘q');
      return;
    }
    currentSession.board = currentSession.history.pop();
    currentSession.moves = Math.max(0, currentSession.moves - 1);
    currentSession.hintTileVal = null;
    movesDisplay.textContent = currentSession.moves;
    playSlideSound();
    renderBoard(false);
  });

  document.getElementById('hintBtn').addEventListener('click', () => {
    if (currentSession.status !== 'playing') return;
    if (state.coins < 10) {
      showToast('❌ Hint uchun kamida 10 ta tanga kerak!');
      return;
    }

    const size = currentSession.size;
    const emptyIdx = currentSession.board.indexOf(0);
    const neighbors = getNeighborIndices(emptyIdx, size);
    const prevBoard = currentSession.history[currentSession.history.length - 1];

    let bestTileVal = null;
    let bestScore = Infinity;

    neighbors.forEach(idx => {
      const val = currentSession.board[idx];
      const testBoard = [...currentSession.board];
      testBoard[emptyIdx] = val;
      testBoard[idx] = 0;

      let dist = 0;
      for (let i = 0; i < testBoard.length; i++) {
        const v = testBoard[i];
        if (v === 0) continue;
        const goalIdx = v - 1;
        dist += Math.abs(Math.floor(i / size) - Math.floor(goalIdx / size)) +
                Math.abs((i % size) - (goalIdx % size));
      }

      if (prevBoard && prevBoard.join(',') === testBoard.join(',')) {
        dist += 6;
      }

      if (dist < bestScore) {
        bestScore = dist;
        bestTileVal = val;
      }
    });

    if (bestTileVal !== null) {
      state.coins -= 10;
      saveState();
      updateGlobalHeader();
      currentSession.hintTileVal = bestTileVal;
      renderBoard(false);
      playTone(740, 'sine', 0.16, 0.16);
      showToast(`💡 ${bestTileVal}-raqamli plitkani suring (-10 🪙)`);
    }
  });

  // ==================== WIN & LOSE HANDLERS ====================
  function handleWin() {
    currentSession.status = 'won';
    stopAllTimers();
    playWinSound();
    launchConfetti();

    const spentTime = currentSession.timeLimit - currentSession.timeLeft;
    const ratioLeft = currentSession.timeLeft / currentSession.timeLimit;
    let stars = 1;
    if (ratioLeft >= 0.45) stars = 3;
    else if (ratioLeft >= 0.2) stars = 2;

    const earnedCoins = currentSession.coinReward;
    state.coins += earnedCoins;

    const scoreEarned = Math.max(100, currentSession.timeLeft * 15 + stars * 120 - currentSession.moves * 2);
    let isNewRecord = false;
    if (scoreEarned > state.highScore) {
      state.highScore = scoreEarned;
      isNewRecord = true;
    }

    if (currentSession.mode === 'level') {
      const id = currentSession.levelId;
      const prev = state.completedLevels[id];
      if (!prev || currentSession.moves < prev.bestMoves || spentTime < prev.bestTime) {
        isNewRecord = true;
      }
      state.completedLevels[id] = {
        stars: prev ? Math.max(prev.stars, stars) : stars,
        bestTime: prev ? Math.min(prev.bestTime, spentTime) : spentTime,
        bestMoves: prev ? Math.min(prev.bestMoves, currentSession.moves) : currentSession.moves
      };
      if (id === state.unlockedLevel && state.unlockedLevel < 100) {
        state.unlockedLevel++;
      }
    } else {
      const sz = currentSession.size;
      const prev = state.quickRecords[sz];
      if (!prev || currentSession.moves < prev.bestMoves) {
        isNewRecord = true;
        state.quickRecords[sz] = {
          bestTime: spentTime,
          bestMoves: currentSession.moves
        };
      }
    }

    saveState();
    updateGlobalHeader();

    document.getElementById('newRecordBadge').classList.toggle('hidden', !isNewRecord);
    document.getElementById('winSubtitle').textContent =
      currentSession.mode === 'level'
        ? `Level ${currentSession.levelId} (${currentSession.tier}) yakunlandi!`
        : `Classic ${currentSession.size}×${currentSession.size} yakunlandi!`;

    document.getElementById('winTimeStat').textContent = formatTime(spentTime);
    document.getElementById('winMovesStat').textContent = currentSession.moves;
    document.getElementById('winCoinsStat').textContent = `+${earnedCoins}`;

    const starEls = document.querySelectorAll('#winStarsRow .star');
    starEls.forEach((el, idx) => {
      el.classList.toggle('earned', idx < stars);
    });

    const nextBtn = document.getElementById('nextLevelBtn');
    nextBtn.textContent = currentSession.mode === 'level' && currentSession.levelId < 100
      ? `NEXT LEVEL (${currentSession.levelId + 1}) ➔`
      : 'PLAY AGAIN ➔';

    document.getElementById('winModal').classList.remove('hidden');
  }

  function handleLose() {
    currentSession.status = 'lost';
    currentSession.timeLeft = 0;
    timerDisplay.textContent = '00:00';
    stopAllTimers();
    playLoseSound();
    document.getElementById('loseModal').classList.remove('hidden');
  }

  // ==================== LEVELS GRID RENDERING ====================
  let currentTierFilter = 'all';

  function renderLevelsGrid() {
    const grid = document.getElementById('levelsGrid');
    grid.innerHTML = '';

    const totalStars = Object.values(state.completedLevels).reduce((acc, item) => acc + (item.stars || 0), 0);
    document.getElementById('levelsProgressText').textContent =
      `Ochilgan: ${state.unlockedLevel} / 100 • Yulduzlar: ${totalStars} / 300`;

    const filtered = currentTierFilter === 'all'
      ? LEVELS
      : LEVELS.filter(l => l.tier === currentTierFilter);

    filtered.forEach(lvl => {
      const unlocked = lvl.id <= state.unlockedLevel;
      const comp = state.completedLevels[lvl.id];

      const cell = document.createElement('button');
      cell.className = `level-cell ${unlocked ? 'unlocked' : 'locked'} ${comp ? 'completed' : ''}`;

      if (!unlocked) {
        cell.innerHTML = `
          <span style="font-size:1.1rem">🔒</span>
          <span class="level-num">${lvl.id}</span>
        `;
      } else {
        const starsCount = comp ? comp.stars : 0;
        const starStr = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);
        cell.innerHTML = `
          <span class="level-num">${lvl.id}</span>
          <span class="level-tier-mini">${lvl.size}×${lvl.size}</span>
          <span class="level-stars-mini">${starStr}</span>
        `;
        cell.addEventListener('click', () => {
          playButtonSound();
          startCampaignLevel(lvl.id);
        });
      }
      grid.appendChild(cell);
    });
  }

  document.getElementById('tierFilterTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-chip');
    if (!btn) return;
    document.querySelectorAll('.tab-chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    currentTierFilter = btn.dataset.tier;
    playButtonSound();
    renderLevelsGrid();
  });

  // ==================== SHOP SYSTEM ====================
  function renderShop() {
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = '';

    SHOP_ITEMS.forEach(item => {
      const owned = state.ownedItems.includes(item.id);
      const isEquipped = item.type === 'theme'
        ? state.activeTheme === item.id
        : state.specialTileActive;

      const card = document.createElement('div');
      card.className = 'shop-item glass';

      let btnLabel = `🪙 ${item.price}`;
      let btnClass = 'btn btn-primary shop-action-btn';

      if (owned) {
        if (isEquipped) {
          btnLabel = '✓ TANLANGAN';
          btnClass = 'btn btn-glass shop-action-btn';
        } else {
          btnLabel = 'QO‘LLASH';
          btnClass = 'btn btn-secondary shop-action-btn';
        }
      }

      card.innerHTML = `
        <div class="shop-preview" style="background:${item.previewBg}">15</div>
        <div class="shop-info">
          <h4>${item.name}</h4>
          <p>${item.desc}</p>
        </div>
        <button class="${btnClass}">${btnLabel}</button>
      `;

      card.querySelector('button').addEventListener('click', () => {
        if (!owned) {
          if (state.coins < item.price) {
            showToast('❌ Tangachalar yetarli emas!');
            playLoseSound();
            return;
          }
          state.coins -= item.price;
          state.ownedItems.push(item.id);
          showToast(`🎉 ${item.name} sotib olindi!`);
          playWinSound();
        } else {
          playButtonSound();
        }

        if (item.type === 'theme') {
          state.activeTheme = item.id;
        } else if (item.type === 'tile') {
          state.specialTileActive = !state.specialTileActive || !owned;
        }

        saveState();
        applyVisualTheme();
        updateGlobalHeader();
        renderShop();
      });

      grid.appendChild(card);
    });
  }

  // ==================== DAILY REWARD SYSTEM ====================
  function getTodayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function canClaimDailyToday() {
    return state.daily.lastClaimDate !== getTodayStr();
  }

  function renderDailyModal() {
    const grid = document.getElementById('dailyGrid');
    grid.innerHTML = '';
    const canClaim = canClaimDailyToday();
    const currentIdx = state.daily.dayIndex % 7;

    DAILY_REWARDS.forEach((amount, idx) => {
      const card = document.createElement('div');
      let cls = 'daily-day-card';
      if (idx < currentIdx) cls += ' claimed';
      if (idx === currentIdx && canClaim) cls += ' today';

      card.className = cls;
      card.innerHTML = `
        <small>${idx + 1}-KUN</small>
        <span style="font-size:1.3rem">🪙</span>
        <strong>+${amount}</strong>
      `;
      grid.appendChild(card);
    });

    const claimBtn = document.getElementById('claimDailyBtn');
    if (canClaim) {
      claimBtn.disabled = false;
      claimBtn.textContent = `MUKOFOTNI OLISH (+${DAILY_REWARDS[currentIdx]} 🪙)`;
    } else {
      claimBtn.disabled = true;
      claimBtn.textContent = '✓ BUGUNGI MUKOFOT OLINGAN';
    }
  }

  document.getElementById('claimDailyBtn').addEventListener('click', () => {
    if (!canClaimDailyToday()) return;
    const idx = state.daily.dayIndex % 7;
    const reward = DAILY_REWARDS[idx];
    state.coins += reward;
    state.daily.lastClaimDate = getTodayStr();
    state.daily.dayIndex = (idx + 1) % 7;
    saveState();
    updateGlobalHeader();
    renderDailyModal();
    playWinSound();
    launchConfetti();
    showToast(`🎁 +${reward} coins qo‘shildi!`);
  });

  // ==================== SETTINGS & RESET ====================
  function syncSettingsUI() {
    document.getElementById('soundToggle').checked = state.settings.sound;
    document.getElementById('musicToggle').checked = state.settings.music;
    document.getElementById('vibrationToggle').checked = state.settings.vibration;
    document.getElementById('lightModeToggle').checked = state.settings.lightMode;
  }

  document.getElementById('soundToggle').addEventListener('change', (e) => {
    state.settings.sound = e.target.checked;
    saveState();
    updateGlobalHeader();
    if (state.settings.sound) playButtonSound();
  });

  document.getElementById('musicToggle').addEventListener('change', (e) => {
    state.settings.music = e.target.checked;
    saveState();
    updateBackgroundMusic();
  });

  document.getElementById('vibrationToggle').addEventListener('change', (e) => {
    state.settings.vibration = e.target.checked;
    saveState();
    vibrate(30);
  });

  document.getElementById('lightModeToggle').addEventListener('change', (e) => {
    state.settings.lightMode = e.target.checked;
    saveState();
    applyVisualTheme();
  });

  document.getElementById('resetProgressBtn').addEventListener('click', () => {
    document.getElementById('resetConfirmBox').classList.remove('hidden');
  });

  document.getElementById('confirmResetNo').addEventListener('click', () => {
    document.getElementById('resetConfirmBox').classList.add('hidden');
  });

  document.getElementById('confirmResetYes').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    state = getDefaultState();
    saveState();
    applyVisualTheme();
    syncSettingsUI();
    updateGlobalHeader();
    document.getElementById('resetConfirmBox').classList.add('hidden');
    document.getElementById('settingsModal').classList.add('hidden');
    showToast('🔄 Barcha progress tozalandi');
  });

  // ==================== CONFETTI CELEBRATION ====================
  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#8000FF', '#FF1493', '#FF69B4', '#FFD6EC', '#FFD166', '#00F5D4'];
    const pieces = Array.from({ length: 95 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      vy: Math.random() * 3.5 + 2.2,
      vx: (Math.random() - 0.5) * 2.5,
      rot: Math.random() * 360
    }));

    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 5;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame++;
      if (frame < 130) {
        requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    draw();
  }

  // ==================== NAVIGATION & MODAL EVENT WIRING ====================
  document.getElementById('quickSizeGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.size-btn');
    if (!btn) return;
    document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedQuickSize = Number(btn.dataset.size);
    playButtonSound();
  });

  document.getElementById('playQuickBtn').addEventListener('click', () => {
    playButtonSound();
    startClassicGame(selectedQuickSize);
  });

  document.getElementById('openLevelsBtn').addEventListener('click', () => {
    playButtonSound();
    renderLevelsGrid();
    switchScreen('levels');
  });

  document.getElementById('openShopBtn').addEventListener('click', () => {
    playButtonSound();
    renderShop();
    switchScreen('shop');
  });

  document.getElementById('openDailyBtn').addEventListener('click', () => {
    playButtonSound();
    renderDailyModal();
    document.getElementById('dailyModal').classList.remove('hidden');
  });

  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    playButtonSound();
    syncSettingsUI();
    document.getElementById('resetConfirmBox').classList.add('hidden');
    document.getElementById('settingsModal').classList.remove('hidden');
  });

  document.querySelectorAll('.back-home-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      playButtonSound();
      switchScreen('home');
    });
  });

  document.getElementById('gameBackBtn').addEventListener('click', () => {
    playButtonSound();
    if (currentSession.mode === 'level') {
      renderLevelsGrid();
      switchScreen('levels');
    } else {
      switchScreen('home');
    }
  });

  document.getElementById('pauseHomeBtn').addEventListener('click', () => {
    playButtonSound();
    switchScreen('home');
  });

  document.getElementById('gameSoundBtn').addEventListener('click', () => {
    state.settings.sound = !state.settings.sound;
    saveState();
    updateGlobalHeader();
    if (state.settings.sound) playButtonSound();
  });

  document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      playButtonSound();
      document.getElementById(btn.dataset.close).classList.add('hidden');
    });
  });

  document.getElementById('nextLevelBtn').addEventListener('click', () => {
    document.getElementById('winModal').classList.add('hidden');
    playButtonSound();
    if (currentSession.mode === 'level' && currentSession.levelId < 100) {
      startCampaignLevel(currentSession.levelId + 1);
    } else if (currentSession.mode === 'level') {
      renderLevelsGrid();
      switchScreen('levels');
    } else {
      startClassicGame(currentSession.size);
    }
  });

  document.getElementById('winHomeBtn').addEventListener('click', () => {
    document.getElementById('winModal').classList.add('hidden');
    playButtonSound();
    switchScreen('home');
  });

  document.getElementById('loseRetryBtn').addEventListener('click', () => {
    document.getElementById('loseModal').classList.add('hidden');
    restartCurrentSession();
  });

  document.getElementById('loseHomeBtn').addEventListener('click', () => {
    document.getElementById('loseModal').classList.add('hidden');
    playButtonSound();
    switchScreen('home');
  });

  // ==================== INITIAL BOOT ====================
  applyVisualTheme();
  syncSettingsUI();
  updateGlobalHeader();
  updateBackgroundMusic();
})();