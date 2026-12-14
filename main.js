/**
 * トレジャーハンター猫と魔宮のアルゴリズム
 * 〜 線形探索・二分探索・並べ替えの秘宝 〜
 * ゲームロジック (main.js) - app-doctor 完全修復版
 */

// === 状態管理 ===
let currentQuestions = [];
let currentQuestionIndex = 0;
let currentStage = 'beginner';
let selectedCourseKey = 'beginner';
let treasureWorldMap = null;
let treasureVaultMap = null;
let treasurePartner = null;
let hp = 3;
let maxHp = 3;
let score = 0;
let timeLeft = 30;
let timerInterval = null;
let isAnswered = false;
let isHintMode = false;
let wrongQuestions = []; // { question, userAnswer, correctAnswer }

// 復習モーダル用トレース状態
let activeReviewTraceQuestion = null;
let activeReviewTraceStep = 0;

// === Web Audio API サウンドシステム ===
let audioCtx = null;
let isBgmOn = true;
let currentBgmAudio = null;

function ensureAudioCtx() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, type, dur, vol = 0.15) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (e) {
    console.warn(e);
  }
}

function playClick() { playTone(760, 'triangle', 0.05, 0.08); }
function playTreasureChime() {
  playTone(587.33, 'sine', 0.1, 0.18);
  setTimeout(() => playTone(739.99, 'sine', 0.1, 0.18), 80);
  setTimeout(() => playTone(880.0, 'sine', 0.16, 0.2), 160);
  setTimeout(() => playTone(1174.66, 'triangle', 0.28, 0.22), 240);
}
function playWrong() {
  playTone(210, 'sawtooth', 0.22, 0.22);
  setTimeout(() => playTone(145, 'sawtooth', 0.3, 0.25), 160);
}
function playFanfare() {
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
    setTimeout(() => playTone(f, 'triangle', 0.28, 0.2), i * 120);
  });
}

// === BGM制御 ===
function playBgm(type) {
  if (!isBgmOn) return;
  if (currentBgmAudio) {
    currentBgmAudio.pause();
    currentBgmAudio.currentTime = 0;
  }
  const file = type === 'title' ? './bgm_title.mp3' : './bgm_main.mp3';
  currentBgmAudio = new Audio(file);
  currentBgmAudio.loop = true;
  currentBgmAudio.volume = 0.22;
  currentBgmAudio.play().catch(() => {});
}

function toggleBgm() {
  isBgmOn = !isBgmOn;
  const btn = document.getElementById('btn-bgm');
  if (btn) {
    if (isBgmOn) {
      btn.textContent = '🎵 BGM: ON';
      btn.style.color = 'var(--gold)';
      const activeScreen = document.querySelector('.screen.active');
      playBgm(activeScreen && activeScreen.id === 'screen-title' ? 'title' : 'main');
    } else {
      btn.textContent = '🔇 BGM: OFF';
      btn.style.color = 'var(--text-dim)';
      if (currentBgmAudio) currentBgmAudio.pause();
    }
  }
}

// === スクリーン切り替え ===
function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// === ステージ開始 ===
function startStage(stageKey) {
  playClick();
  currentStage = stageKey;

  if (stageKey === 'all') {
    currentQuestions = [...questionsData];
  } else {
    currentQuestions = questionsData.filter(q => q.stage === stageKey);
  }

  currentQuestionIndex = 0;
  score = 0;
  hp = maxHp;
  wrongQuestions = [];
  isHintMode = false;

  playBgm('main');
  switchScreen('screen-game');
  renderQuestion(currentQuestionIndex);
}

// === 問題描画 ===
function renderQuestion(idx) {
  const q = currentQuestions[idx];
  if (!q) {
    showResult(false);
    return;
  }

  isAnswered = false;
  isHintMode = false;
  timeLeft = 30;
  updateHUD();

  const tagEl = document.getElementById('q-stage-tag');
  const titleEl = document.getElementById('q-title');
  const textEl = document.getElementById('q-text');
  if (tagEl) tagEl.textContent = `📍 ${q.stageName}`;
  if (titleEl) titleEl.textContent = `ROOM ${idx + 1}: ${q.title}`;
  if (textEl) textEl.textContent = q.question;

  // コードモニター表示
  const codeMonitor = document.getElementById('code-monitor-box');
  const codeEl = document.getElementById('code-display');
  if (codeMonitor && codeEl) {
    if (q.code) {
      codeMonitor.style.display = 'block';
      codeEl.innerHTML = highlightDNCL(q.code);
    } else {
      codeMonitor.style.display = 'none';
    }
  }

  // トレース表（ヒントとして問題中表示せず、答えのネタバレを避けて非表示・復習モーダルで活用）
  const traceBox = document.getElementById('trace-panel-box');
  if (traceBox) {
    traceBox.style.display = 'none';
  }

  // 選択肢 or 並び替え
  const choicesArea = document.getElementById('choices-area');
  const sortArea = document.getElementById('sort-area');

  if (q.type === 'sort') {
    if (choicesArea) choicesArea.style.display = 'none';
    if (sortArea) sortArea.style.display = 'flex';
    renderSortQuestion(q);
  } else {
    if (choicesArea) choicesArea.style.display = 'grid';
    if (sortArea) sortArea.style.display = 'none';
    renderChoiceQuestion(q);
  }

  updateTreasureVaultVisual(q, 'idle');
  startTimer();
}

// === DNCL シンタックスハイライト ===
function highlightDNCL(code) {
  let processed = escapeHtml(code);
  const regex = /(&quot;.*?&quot;)|(表示する|を|から|まで|ずつ増やしながら繰り返す：|ずつ減らしながら繰り返す：|の間繰り返す：|繰り返しを抜ける|もし|ならば：|そうでなければ：|かつ|または|while)|(\d+)|(&lt;=|&gt;=|==|!=|&lt;&gt;|&lt;|&gt;|[=+\-*/%!]+)/g;

  processed = processed.replace(regex, (match, p1, p2, p3, p4) => {
    if (p1) return `<span class="string">${p1.replace(/&quot;/g, '"')}</span>`;
    if (p2) return `<span class="keyword">${p2}</span>`;
    if (p3) return `<span class="number">${p3}</span>`;
    if (p4) return `<span class="operator">${p4}</span>`;
    return match;
  });

  processed = processed.replace(/【？】/g, '<span class="blank">【？】</span>');
  processed = processed.replace(/【空欄ア】/g, '<span class="blank">【ア】</span>');
  processed = processed.replace(/【空欄イ】/g, '<span class="blank">【イ】</span>');

  const lines = processed.split('\n');
  return lines.map(l => `<span class="code-line">${l || ' '}</span>`).join('');
}

// === 4択問題描画 ===
function renderChoiceQuestion(q) {
  const area = document.getElementById('choices-area');
  if (!area) return;
  area.innerHTML = '';
  const labels = ['A', 'B', 'C', 'D'];

  const shuffledChoices = q.choices.map((text, origIdx) => ({
    text,
    isCorrect: origIdx === q.answer
  }));
  shuffleArray(shuffledChoices);

  shuffledChoices.forEach((c, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.dataset.correct = c.isCorrect ? '1' : '0';
    btn.innerHTML = `<span class="choice-label">${labels[i]}</span><span>${escapeHtml(c.text)}</span>`;
    btn.onclick = () => handleChoiceAnswer(c.isCorrect, btn, c.text, q);
    area.appendChild(btn);
  });
}

// === 4択回答処理 ===
function handleChoiceAnswer(isCorrect, clickedBtn, selectedText, q) {
  if (isAnswered) return;
  isAnswered = true;
  stopTimer();

  const allBtns = document.querySelectorAll('.choice-btn');
  allBtns.forEach(b => b.classList.add('disabled'));

  if (isCorrect) {
    playTreasureChime();
    clickedBtn.classList.add('correct');
    score += Math.max(10, timeLeft * 10);
    updateTreasureVaultVisual(q, 'ok');
    showFeedback(true, q);
  } else {
    playWrong();
    clickedBtn.classList.add('wrong');
    allBtns.forEach(b => {
      if (b.dataset.correct === '1') b.classList.add('correct');
    });
    hp--;
    wrongQuestions.push({
      question: q,
      userAnswer: selectedText,
      correctAnswer: q.choices[q.answer]
    });
    updateTreasureVaultVisual(q, 'ng');
    showFeedback(false, q);
  }
  updateHUD();
}

// === 並び替え問題描画（ドラッグ＆クリック移動対応） ===
function renderSortQuestion(q) {
  const list = document.getElementById('sort-list');
  if (!list) return;
  list.innerHTML = '';
  const order = q.sortLines.map((_, idx) => idx);
  shuffleArray(order);
  // シャッフル結果が完全に正解と一致してしまったら先頭2つを入れ替え
  if (order.length >= 2 && order.every((v, i) => v === q.correctOrder[i])) {
    [order[0], order[1]] = [order[1], order[0]];
  }

  order.forEach(lineIdx => {
    const item = document.createElement('div');
    item.className = 'sort-item';
    item.draggable = true;
    item.dataset.idx = String(lineIdx);
    item.innerHTML = `<span class="sort-grip">⠿</span><span style="flex:1;">${escapeHtml(q.sortLines[lineIdx])}</span>`;
    setupDragEvents(item, list);
    list.appendChild(item);
  });
}

function setupDragEvents(item, container) {
  item.addEventListener('dragstart', () => item.classList.add('dragging'));
  item.addEventListener('dragend', () => item.classList.remove('dragging'));

  if (!container.dataset.dragBound) {
    container.dataset.dragBound = '1';
    container.addEventListener('dragover', e => {
      e.preventDefault();
      const afterElement = getDragAfterElement(container, e.clientY);
      const dragging = container.querySelector('.dragging');
      if (!dragging) return;
      if (afterElement == null) {
        container.appendChild(dragging);
      } else {
        container.insertBefore(dragging, afterElement);
      }
    });
  }
}

function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.sort-item:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset, element: child };
    }
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function submitSortAnswer() {
  if (isAnswered) return;
  isAnswered = true;
  stopTimer();

  const q = currentQuestions[currentQuestionIndex];
  const items = [...document.querySelectorAll('#sort-list .sort-item')];
  const userOrder = items.map(it => parseInt(it.dataset.idx, 10));

  const isCorrect = userOrder.every((val, idx) => val === q.correctOrder[idx]);

  if (isCorrect) {
    playTreasureChime();
    score += Math.max(20, timeLeft * 15);
    updateTreasureVaultVisual(q, 'ok');
    showFeedback(true, q);
  } else {
    playWrong();
    hp--;
    wrongQuestions.push({
      question: q,
      userAnswer: userOrder.map(i => q.sortLines[i]).join('\n'),
      correctAnswer: q.correctOrder.map(i => q.sortLines[i]).join('\n')
    });
    updateTreasureVaultVisual(q, 'ng');
    showFeedback(false, q);
  }
  updateHUD();
}

// === フィードバックモーダル表示 ===
function showFeedback(isCorrect, q) {
  isHintMode = false;
  const overlay = document.getElementById('feedback-overlay');
  const card = document.getElementById('feedback-card');
  const icon = document.getElementById('feedback-icon');
  const title = document.getElementById('feedback-title');
  const body = document.getElementById('feedback-body');
  const nextBtn = overlay ? overlay.querySelector('.btn-next-q') : null;

  if (card) card.className = `feedback-card ${isCorrect ? 'correct' : 'wrong'}`;
  if (icon) icon.textContent = isCorrect ? '💎' : '💥';
  if (title) title.textContent = isCorrect ? '罠解除！秘宝ゲットニャ！' : 'トラップ発動（不正解）ニャ…';
  if (body) {
    body.innerHTML = `<div style="margin-bottom: 6px;"><strong>📜 古代アルゴリズム解説:</strong><br>${escapeHtml(q.explanation).replace(/\n/g, '<br>')}</div>`;
  }
  if (nextBtn) {
    nextBtn.textContent = (hp <= 0 || currentQuestionIndex + 1 >= currentQuestions.length)
      ? '探検結果を見る ➔'
      : '次の石室へ進む ➔';
  }
  if (overlay) overlay.classList.add('active');
}

function closeFeedbackAndNext() {
  const overlay = document.getElementById('feedback-overlay');
  if (overlay) overlay.classList.remove('active');

  // ヒントモーダルを閉じただけの場合は問題を進めずに戻る
  if (isHintMode) {
    isHintMode = false;
    if (!isAnswered && timeLeft > 0) startTimer();
    return;
  }

  if (hp <= 0) {
    showResult(true);
    return;
  }

  currentQuestionIndex++;
  if (currentQuestionIndex >= currentQuestions.length) {
    showResult(false);
  } else {
    renderQuestion(currentQuestionIndex);
  }
}

// === タイマー制御 ===
function startTimer() {
  stopTimer();
  const display = document.getElementById('timer-display');
  if (display) {
    display.textContent = String(timeLeft);
    display.classList.toggle('urgent', timeLeft <= 5);
  }

  timerInterval = setInterval(() => {
    timeLeft--;
    if (display) {
      display.textContent = String(timeLeft);
      if (timeLeft <= 5) display.classList.add('urgent');
    }

    if (timeLeft <= 0) {
      stopTimer();
      handleTimeUp();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function handleTimeUp() {
  if (isAnswered) return;
  isAnswered = true;
  playWrong();
  hp--;
  updateHUD();

  const q = currentQuestions[currentQuestionIndex];
  if (!q) return;
  wrongQuestions.push({
    question: q,
    userAnswer: '⏳ 時間切れ（石室閉鎖）',
    correctAnswer: q.type === 'sort' ? q.correctOrder.map(i => q.sortLines[i]).join('\n') : q.choices[q.answer]
  });
  showFeedback(false, q);
}

// === HUD更新 ===
function updateHUD() {
  const hpFill = document.getElementById('hp-bar');
  const hpPercent = Math.max(0, (hp / maxHp) * 100);
  if (hpFill) hpFill.style.width = `${hpPercent}%`;

  const scoreEl = document.getElementById('hud-score');
  const setEl = document.getElementById('hud-set');
  if (scoreEl) scoreEl.textContent = String(score);
  if (setEl) setEl.textContent = `${Math.min(currentQuestionIndex + 1, currentQuestions.length)} / ${currentQuestions.length}`;
}

// === 助言モーダル ===
function openHintModal() {
  playClick();
  const q = currentQuestions[currentQuestionIndex];
  if (!q) return;

  stopTimer();
  isHintMode = true;

  const overlay = document.getElementById('feedback-overlay');
  const card = document.getElementById('feedback-card');
  const icon = document.getElementById('feedback-icon');
  const title = document.getElementById('feedback-title');
  const body = document.getElementById('feedback-body');
  const nextBtn = overlay ? overlay.querySelector('.btn-next-q') : null;

  if (card) card.className = 'feedback-card';
  if (icon) icon.textContent = '💡';
  if (title) title.textContent = 'ハンター猫の脱力メモ';
  if (body) body.innerHTML = `<div>${escapeHtml(q.hint)}</div>`;
  if (nextBtn) nextBtn.textContent = '閉じる（石室へ戻る）';
  if (overlay) overlay.classList.add('active');
}

// === リザルト画面表示 ===
function showResult(isGameOver = false) {
  stopTimer();
  playBgm('title');
  switchScreen('screen-result');
  if (!isGameOver && wrongQuestions.length === 0) {
    saveTreasureProgress(currentStage, score);
  } else {
    saveTreasureProgress(null, score);
  }

  const clearedCount = Math.max(0, currentQuestions.length - wrongQuestions.length);
  const accuracy = currentQuestions.length > 0
    ? Math.round((clearedCount / currentQuestions.length) * 100)
    : 0;

  const rScore = document.getElementById('result-score');
  const rAcc = document.getElementById('result-accuracy');
  const rRooms = document.getElementById('result-rooms');
  if (rScore) rScore.textContent = String(score);
  if (rAcc) rAcc.textContent = `${accuracy}%`;
  if (rRooms) rRooms.textContent = `${clearedCount} / ${currentQuestions.length}`;

  const titleEl = document.getElementById('result-rank-title');
  const subEl = document.getElementById('result-rank-sub');

  if (titleEl && subEl) {
    if (isGameOver) {
      titleEl.textContent = '💀 体力切れ…魔宮からの脱出失敗！';
      subEl.textContent = 'トラップをトレース表で復習して、もう一回挑むニャ…早く帰って寝たいニャ…';
    } else if (accuracy === 100) {
      playFanfare();
      titleEl.textContent = '👑 伝説のアルゴリズム・トレジャーマスター！';
      subEl.textContent = 'すべての魔宮の謎をノーミスで解き明かし、古代の秘宝を手に入れたニャ！';
    } else if (accuracy >= 70) {
      titleEl.textContent = '💎 一流トレジャーハンター猫！';
      subEl.textContent = 'かなりの腕前ニャ！あと一歩で完全踏破ニャ！';
    } else {
      titleEl.textContent = '🐱 見習い探検猫！さらなる解読を！';
      subEl.textContent = '間違えた石室をトレース表で検証して再特訓するニャ！';
    }
  }

  // 不正解復習セクション描画
  const reviewSec = document.getElementById('review-section');
  const list = document.getElementById('review-cards-list');
  if (!reviewSec || !list) return;
  list.innerHTML = '';

  if (wrongQuestions.length > 0) {
    reviewSec.style.display = 'flex';

    wrongQuestions.forEach((w, idx) => {
      const q = w.question;
      const card = document.createElement('div');
      card.className = 'review-card';

      let codeHtml = '';
      if (q.code) {
        codeHtml = `<div class="review-code-box">${highlightDNCL(q.code)}</div>`;
      } else if (q.sortLines) {
        codeHtml = `<div class="review-code-box">${highlightDNCL(q.correctOrder.map(i => q.sortLines[i]).join('\n'))}</div>`;
      }

      card.innerHTML = `
        <div class="review-card-header">
          <div class="review-card-title">📌 ROOM ${idx + 1}: ${escapeHtml(q.title)}</div>
          <div class="review-card-badge">❌ トラップ被弾</div>
        </div>
        <div class="review-q-text">${escapeHtml(q.question)}</div>
        ${codeHtml}
        <div class="review-ans-grid">
          <div class="ans-box ans-user">
            <div class="ans-label">あなたの回答</div>
            <div>${escapeHtml(w.userAnswer || '未回答').replace(/\n/g, '<br>')}</div>
          </div>
          <div class="ans-box ans-correct">
            <div class="ans-label">正解</div>
            <div>${escapeHtml(w.correctAnswer).replace(/\n/g, '<br>')}</div>
          </div>
        </div>
        <div class="review-explanation">
          💡 <strong>古代アルゴリズム解説:</strong> ${escapeHtml(q.explanation).replace(/\n/g, '<br>')}
        </div>
        ${q.traceSteps && q.traceSteps.length > 0
          ? `<button type="button" class="btn-review-trace" onclick="openReviewTraceModalByQuestionId(${q.id})">🔍 トレース表で動きを復習する</button>`
          : ''}
      `;
      list.appendChild(card);
    });
  } else {
    reviewSec.style.display = 'none';
  }
}

// === 復習用トレースモーダル ===
function openReviewTraceModalByQuestionId(qid) {
  const q = questionsData.find(item => item.id === qid);
  if (!q) return;
  openReviewTraceModal(q);
}

function openReviewTraceModal(q) {
  playClick();
  activeReviewTraceQuestion = q;
  activeReviewTraceStep = 0;

  const overlay = document.getElementById('review-trace-overlay');
  const titleEl = document.getElementById('review-trace-title');
  if (titleEl) titleEl.textContent = `🔍 ${q.title}（トレース検証）`;

  const codeEl = document.getElementById('review-trace-code');
  if (codeEl) {
    if (q.code) codeEl.innerHTML = highlightDNCL(q.code);
    else if (q.sortLines) codeEl.innerHTML = highlightDNCL(q.correctOrder.map(i => q.sortLines[i]).join('\n'));
  }

  setupReviewTraceTable(q.traceSteps);
  renderReviewTraceStep();

  if (overlay) overlay.classList.add('active');
}

function closeReviewTraceModal() {
  playClick();
  const overlay = document.getElementById('review-trace-overlay');
  if (overlay) overlay.classList.remove('active');
}

function setupReviewTraceTable(steps) {
  const thead = document.getElementById('review-trace-thead');
  const tbody = document.getElementById('review-trace-tbody');
  if (!thead || !tbody) return;
  thead.innerHTML = '';
  tbody.innerHTML = '';

  if (!steps || steps.length === 0) return;

  const allKeys = new Set(['Step']);
  steps.forEach(s => {
    if (s.vars) Object.keys(s.vars).forEach(k => allKeys.add(k));
  });
  if (steps.some(s => s.desc)) allKeys.add('メモ');

  const headers = Array.from(allKeys);
  const trHead = document.createElement('tr');
  headers.forEach(h => {
    const th = document.createElement('th');
    th.textContent = h;
    trHead.appendChild(th);
  });
  thead.appendChild(trHead);

  steps.forEach((s, idx) => {
    const tr = document.createElement('tr');
    tr.id = `review-trace-row-${idx}`;
    headers.forEach(h => {
      const td = document.createElement('td');
      if (h === 'Step') td.textContent = String(idx + 1);
      else if (h === 'メモ') td.textContent = s.desc || '-';
      else td.textContent = (s.vars && s.vars[h] !== undefined && s.vars[h] !== null) ? String(s.vars[h]) : '-';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

function renderReviewTraceStep() {
  const q = activeReviewTraceQuestion;
  if (!q || !q.traceSteps || q.traceSteps.length === 0) return;

  const step = q.traceSteps[activeReviewTraceStep];
  const total = q.traceSteps.length;

  const stepTxt = document.getElementById('review-trace-step-text');
  const prevBtn = document.getElementById('btn-trace-prev');
  const nextBtn = document.getElementById('btn-trace-next');
  if (stepTxt) stepTxt.textContent = `Step: ${activeReviewTraceStep + 1} / ${total}`;
  if (prevBtn) prevBtn.disabled = activeReviewTraceStep === 0;
  if (nextBtn) nextBtn.disabled = activeReviewTraceStep === total - 1;

  const codeLines = document.querySelectorAll('#review-trace-code .code-line');
  codeLines.forEach(l => l.classList.remove('active-trace'));
  if (step && step.line !== undefined && codeLines[step.line]) {
    codeLines[step.line].classList.add('active-trace');
  }

  for (let i = 0; i < total; i++) {
    const row = document.getElementById(`review-trace-row-${i}`);
    if (row) {
      row.classList.toggle('active-step', i === activeReviewTraceStep);
    }
  }
}

function stepReviewTrace(dir) {
  playClick();
  const q = activeReviewTraceQuestion;
  if (!q || !q.traceSteps) return;

  activeReviewTraceStep = Math.max(0, Math.min(q.traceSteps.length - 1, activeReviewTraceStep + dir));
  renderReviewTraceStep();
}

// === 間違えた問題だけ再特訓 ===
function retryWrongQuestionsOnly() {
  playClick();
  if (wrongQuestions.length === 0) return;

  currentQuestions = wrongQuestions.map(w => w.question);
  currentQuestionIndex = 0;
  score = 0;
  hp = maxHp;
  wrongQuestions = [];
  isHintMode = false;

  playBgm('main');
  switchScreen('screen-game');
  renderQuestion(0);
}

// === ナビゲーション ===
function returnToTitle() {
  playClick();
  stopTimer();
  isHintMode = false;
  playBgm('title');
  switchScreen('screen-title');
}

function replayCurrentStage() {
  startStage(currentStage);
}

// === あいことばコピー ===
function copyPassword() {
  playClick();
  const el = document.getElementById('password-display');
  const text = el ? el.textContent.trim() : '';
  const btn = document.querySelector('.btn-copy');
  const notifyOk = () => {
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = '✅ コピー完了ニャ！';
      setTimeout(() => { btn.textContent = orig; }, 1800);
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(notifyOk).catch(() => {
      window.prompt('以下のあいことばをコピーしてください：', text);
    });
  } else {
    window.prompt('以下のあいことばをコピーしてください：', text);
  }
}

// === ユーティリティ ===
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// === 16-bit 魔宮ワールドマップ＆宝箱石室ビジュアライザ ===
const TREASURE_COURSES = {
  beginner: {
    num: 1, col: 3, row: 7,
    wname: 'WORLD 1 // 線形探索', set: 'SET 01〜04 (全4問)',
    tag: '線形探索', title: '地下迷宮：線形探索編', diff: '◆◇◇◇ LEVEL 1',
    desc: '先頭から1つずつ宝箱を調べる基本探索・発見フラグ・番兵法をDNCLで攻略するニャ！',
    msg: 'まずは地下迷宮！添字 0 から順番に Data[i] と sagasu を比べるニャ！'
  },
  intermediate: {
    num: 2, col: 7, row: 4,
    wname: 'WORLD 2 // 二分探索', set: 'SET 05〜09 (全5問)',
    tag: '二分探索', title: '王家の石室：二分探索編', diff: '◆◆◇◇ LEVEL 2',
    desc: '整列済みデータ限定！中央 mid を求めて探索範囲を半分ずつ一気に封印するニャ！',
    msg: '王家の石室！mid の計算と left = mid + 1 / right = mid - 1 の更新に注意ニャ！'
  },
  advanced: {
    num: 3, col: 12, row: 5,
    wname: 'WORLD 3 // 整列ソート', set: 'SET 10〜14 (全5問)',
    tag: 'バブル・選択整列', title: '最深部の宝物庫：整列編', diff: '◆◆◆◇ LEVEL 3',
    desc: '一時変数 temp を使った2要素の交換・バブルソート・選択ソートの仕組みをマスターするニャ！',
    msg: '宝物庫では一時変数 temp が命！値を上書きする前に必ず退避するニャ！'
  },
  all: {
    num: 4, col: 13, row: 1,
    wname: 'WORLD 4 // 完全踏破', set: 'ALL SET (全14問)',
    tag: '全問フルコース', title: '魔宮完全踏破（全14問）', diff: '◆◆◆◆ MASTER',
    desc: '線形探索・二分探索・ソートの全14石室を一気に踏破して伝説の秘宝を掴み取るニャ！',
    msg: '真のトレジャーハンターへの試練！全14問ぶっ通しで挑むニャ！'
  }
};

function loadTreasureProgress() {
  try {
    const raw = localStorage.getItem('joho1_treasure_world_v1');
    return raw ? JSON.parse(raw) : { cleared: {}, best: 0 };
  } catch (_) {
    return { cleared: {}, best: 0 };
  }
}

function saveTreasureProgress(clearedKey, runScore) {
  const st = loadTreasureProgress();
  if (clearedKey) st.cleared[clearedKey] = true;
  if (Number(runScore) > Number(st.best || 0)) st.best = Number(runScore);
  try { localStorage.setItem('joho1_treasure_world_v1', JSON.stringify(st)); } catch (_) {}
  syncTreasureTitleWorld();
}

function selectTreasureCourse(key) {
  playClick();
  selectedCourseKey = TREASURE_COURSES[key] ? key : 'beginner';
  syncTreasureTitleWorld();
}

function launchSelectedTreasureCourse() {
  startStage(selectedCourseKey);
}

function syncTreasureTitleWorld() {
  const meta = TREASURE_COURSES[selectedCourseKey] || TREASURE_COURSES.beginner;
  const prog = loadTreasureProgress();
  const clearKeys = ['beginner', 'intermediate', 'advanced'].filter(k => prog.cleared[k]);

  document.querySelectorAll('#treasure-world-tabs .lpw-wtab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.course === selectedCourseKey);
  });

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('tr-hud-wname', meta.wname);
  setTxt('tr-hud-clear', `★ ${clearKeys.length} / 3 魔宮踏破`);
  setTxt('tr-hud-diff', meta.diff);
  setTxt('tr-hud-set', meta.set);
  setTxt('tr-hud-best', `BEST ${String(prog.best || 0).padStart(4, '0')}`);
  setTxt('tr-q-head', `🗺️ WORLD ${meta.num} QUEST`);
  setTxt('tr-q-reward', `🪙 ${meta.set}`);
  setTxt('tr-q-tag', meta.tag);
  setTxt('tr-q-title', meta.title);
  setTxt('tr-q-desc', meta.desc);
  if (treasurePartner) treasurePartner.setSpeech(meta.msg);

  const slot1 = document.getElementById('tr-slot-1');
  const slot2 = document.getElementById('tr-slot-2');
  const slot3 = document.getElementById('tr-slot-3');
  if (slot1) slot1.classList.toggle('lit', Boolean(prog.cleared.beginner));
  if (slot2) slot2.classList.toggle('lit', Boolean(prog.cleared.intermediate));
  if (slot3) slot3.classList.toggle('lit', Boolean(prog.cleared.advanced));

  if (!treasureWorldMap) return;
  const keys = ['beginner', 'intermediate', 'advanced', 'all'];
  const nodes = keys.map((k) => {
    const c = TREASURE_COURSES[k];
    let status = 'open';
    if (prog.cleared[k]) status = 'clear';
    else if (k === selectedCourseKey) status = 'next';
    return {
      id: k,
      num: c.num,
      col: c.col,
      row: c.row,
      status,
      selected: k === selectedCourseKey,
      label: c.tag
    };
  });

  treasureWorldMap.setConfig({
    nodes,
    preserveActors: true,
    bannerText: `${meta.wname} — ノードをタップして魔宮選択`
  });
  treasureWorldMap.setActorTarget('hero', meta.col, meta.row - 1);
  treasureWorldMap.setActorTarget('aide', Math.max(1, meta.col - 1), meta.row);
}

function updateTreasureVaultVisual(q, state = 'idle') {
  if (!treasureVaultMap || !q) return;
  const stage = q.stage || 'beginner';
  const seedVals = [12, 24, 38, 45, 57, 63, 81];
  const targetIdx = stage === 'beginner' ? (currentQuestionIndex % 5) + 1 : (stage === 'intermediate' ? 3 : 2);
  const cells = [];

  for (let i = 0; i < 7; i++) {
    const col = i * 2;
    let sprite = 'chest_closed';
    let badge = `[${i}]`;
    let borderColor = 'rgba(250, 204, 21, 0.38)';
    let bgTint = 'rgba(15, 23, 42, 0.28)';

    if (stage === 'beginner') {
      if (i < targetIdx) sprite = 'chest_open';
      else if (i === targetIdx && state === 'ok') sprite = 'chest_gold';
    } else if (stage === 'intermediate') {
      if (i > 3) {
        sprite = 'stone_seal';
        borderColor = 'rgba(244, 63, 94, 0.6)';
        bgTint = 'rgba(127, 29, 29, 0.25)';
      } else if (i === 3) {
        sprite = state === 'ok' ? 'chest_gold' : 'chest_closed';
        badge = 'mid';
        borderColor = '#22D3EE';
      }
    } else {
      if (i === 2 || i === 3) {
        sprite = state === 'ok' ? 'chest_gold' : 'chest_closed';
        badge = i === 2 ? 'A[j]' : 'A[j+1]';
        borderColor = '#FACC15';
        bgTint = 'rgba(250, 204, 21, 0.16)';
      }
    }

    cells.push({
      col,
      row: 2,
      colSpan: 2,
      rowSpan: 2,
      scale: 3,
      sprite,
      badge,
      label: String(seedVals[i]),
      borderColor,
      bgTint,
      highlight: i === targetIdx
    });
  }

  treasureVaultMap.setConfig({
    cells,
    actors: [
      { id: 'vcat', sprite: 'cat', col: targetIdx * 2, row: 1, targetCol: targetIdx * 2, targetRow: 1, scale: 2, bubble: state === 'ok' ? 'GET!' : (state === 'ng' ? '罠!' : '探索') }
    ],
    bannerText: ''
  });
  if (state === 'ok') treasureVaultMap.triggerEffect(targetIdx * 2, 2, '#FACC15', '💎 GET!');
  else if (state === 'ng') treasureVaultMap.triggerEffect(targetIdx * 2, 2, '#FB7185', '💥 TRAP!');
}

function initTreasureWorldUI() {
  if (!window.LegoPixelWorld) return;
  const DESERT_GRID = [
    '~~~............~',
    '~~..-+++--+...-~',
    '~...|.....|--+-~',
    '~...+--+..|....~',
    '~......+--+-+..~',
    '~..+---+....|..~',
    '~..|........+-.~',
    '~.-+-+.........~',
    '~~~............~'
  ];
  const DECOS = [
    { col: 1, row: 2, sprite: 'palm' },
    { col: 5, row: 1, sprite: 'kyomuhill' },
    { col: 10, row: 2, sprite: 'castle', label: '王家ピラミッド' },
    { col: 2, row: 5, sprite: 'rock' },
    { col: 9, row: 7, sprite: 'palm' },
    { col: 13, row: 6, sprite: 'chest_gold' }
  ];

  if (!treasureWorldMap) {
    treasureWorldMap = LegoPixelWorld.createWorldCanvas('treasure-world-canvas', {
      biome: 'pyramid',
      cols: 16,
      rows: 9,
      tile: 40,
      frame: 14,
      grid: DESERT_GRID,
      decorations: DECOS,
      actors: [
        { id: 'hero', sprite: 'cat', col: 3, row: 6, targetCol: 3, targetRow: 6, scale: 2, bubble: '猫' },
        { id: 'aide', sprite: 'banana', col: 2, row: 7, targetCol: 2, targetRow: 7, scale: 2 }
      ],
      onNodeClick: (node) => {
        if (node && node.id) selectTreasureCourse(node.id);
      }
    });
  }

  if (!treasureVaultMap) {
    treasureVaultMap = LegoPixelWorld.createWorldCanvas('treasure-vault-canvas', {
      biome: 'pyramid',
      cols: 14,
      rows: 4,
      tile: 40,
      frame: 12,
      grid: [
        '..............',
        '..............',
        '--------------',
        '..............'
      ],
      actors: [
        { id: 'vcat', sprite: 'cat', col: 2, row: 1, targetCol: 2, targetRow: 1, scale: 2 }
      ],
      bannerText: ''
    });
  }

  if (!treasurePartner) {
    treasurePartner = LegoPixelWorld.bindInlinePartner({
      canvasId: 'tr-partner-cv',
      petBtnId: 'tr-partner-pet',
      msgElId: 'tr-partner-msg',
      subElId: 'tr-partner-sub',
      charKey: 'cat',
      storageKey: 'joho1_treasure_partner_hearts',
      quotes: [
        '秘宝見つけたら時給1,100円にボーナス乗るニャ…',
        'なでなで助かるニャ！二分探索は整列済みが大前提ニャ！',
        'バブルソートは隣り合う要素を比べて交換するニャ〜'
      ],
      soundGetter: () => ({ playSuccess: playTreasureChime, playClick })
    });
  }

  syncTreasureTitleWorld();
}

// 初期化
window.addEventListener('DOMContentLoaded', () => {
  initTreasureWorldUI();
  playBgm('title');
});

