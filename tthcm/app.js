const chapterList = document.querySelector('#chapter-list');
const overview = document.querySelector('#overview');
const quiz = document.querySelector('#quiz');
const title = document.querySelector('#page-title');
const letters = ['A', 'B', 'C', 'D'];

let chapters = [];
let activeChapter = -1;
let questionIndex = 0;
let selectedOption = null;
let checked = false;
let answers = {};

chapters = window.QUIZ_DATA || [];
if (chapters.length) {
  renderChapterList();
  document.querySelector('#chapter-total').textContent = String(chapters.length).padStart(2, '0');
  document.querySelector('#footer-count').textContent = `${chapters.reduce((sum, c) => sum + c.questions.length, 0)} CÂU HỎI`;
} else {
  overview.innerHTML = '<div class="empty-state"><strong>Chưa tải được bộ câu hỏi</strong>Hãy kiểm tra tệp questions.js có trong cùng thư mục với trang web.</div>';
}

function renderChapterList() {
  chapterList.innerHTML = chapters.map((chapter, i) => `
    <button class="chapter-button ${i === activeChapter ? 'active' : ''}" data-chapter="${i}">
      <span class="chapter-index">${String(i + 1).padStart(2, '0')}</span>
      <span class="chapter-name">${escapeHtml(chapter.title.replace(/^CHƯƠNG\s+\d+\.\s*/i, ''))}<br><span style="font-weight:400;color:#89938b">${chapter.questions.length} câu hỏi</span></span>
      <span class="chapter-arrow">›</span>
    </button>`).join('');
  chapterList.querySelectorAll('[data-chapter]').forEach(button => button.addEventListener('click', () => selectChapter(Number(button.dataset.chapter))));
}

function selectChapter(index) {
  activeChapter = index;
  questionIndex = 0;
  answers = {};
  title.textContent = `Chương ${index + 1}`;
  renderChapterList();
  renderOverview();
  renderQuestion();
}

function renderOverview() {
  const chapter = chapters[activeChapter];
  overview.innerHTML = `
    <div class="hero-card"><span class="hero-kicker">${escapeHtml(chapter.title.split('.')[0])} · ÔN TẬP THEO CHỦ ĐỀ</span><h3>Sẵn sàng bắt đầu?</h3><p>Chọn đáp án phù hợp nhất cho từng câu hỏi.</p></div>
    <div class="stat-card"><div><div class="stat-caption">CÂU HỎI TRONG CHƯƠNG</div><div class="stat-number">${chapter.questions.length}<span class="stat-unit"> câu</span></div></div><div class="stat-symbol">✎</div></div>`;
  quiz.hidden = false;
}

function makeOptions(question, chapter) {
  const pool = chapter.questions.filter(item => item.id !== question.id).map(item => item.answer).filter(answer => answer !== question.answer);
  const uniquePool = [...new Set(pool)];
  const seed = question.id * 7919;
  const distractors = [];
  for (let n = 0; n < uniquePool.length && distractors.length < 3; n++) {
    const candidate = uniquePool[(seed + n * 17) % uniquePool.length];
    if (!distractors.includes(candidate)) distractors.push(candidate);
  }
  const options = [{ text: question.answer, correct: true }, ...distractors.map(text => ({ text, correct: false }))];
  let state = seed >>> 0;
  for (let i = options.length - 1; i > 0; i--) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const j = state % (i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

function renderQuestion() {
  const chapter = chapters[activeChapter];
  const question = chapter.questions[questionIndex];
  const key = `${activeChapter}-${question.id}`;
  const saved = answers[key];
  selectedOption = saved?.selected ?? null;
  checked = Boolean(saved?.checked);
  document.querySelector('#question-number').textContent = `CÂU ${question.id}`;
  document.querySelector('#progress-label').textContent = `${questionIndex + 1} / ${chapter.questions.length}`;
  document.querySelector('#progress-fill').style.width = `${((questionIndex + 1) / chapter.questions.length) * 100}%`;
  document.querySelector('#question-text').textContent = question.question;
  const options = makeOptions(question, chapter);
  document.querySelector('#options').innerHTML = options.map((option, i) => {
    const stateClass = checked && option.correct ? 'correct' : checked && selectedOption === i ? 'incorrect' : selectedOption === i ? 'selected' : '';
    return `<button class="option ${stateClass}" data-option="${i}" role="radio" aria-checked="${selectedOption === i}" ${checked ? 'disabled' : ''}><span class="option-letter">${letters[i]}</span><span>${escapeHtml(option.text)}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-option]').forEach(button => button.addEventListener('click', () => chooseOption(Number(button.dataset.option))));
  const feedback = document.querySelector('#feedback');
  feedback.className = `feedback ${checked ? (options[selectedOption]?.correct ? 'good' : 'bad') : ''}`;
  feedback.textContent = checked ? (options[selectedOption]?.correct ? 'Chính xác! Bạn làm tốt lắm.' : `Chưa chính xác. Đáp án đúng: ${question.answer}`) : '';
  document.querySelector('#back-btn').disabled = questionIndex === 0;
  document.querySelector('#back-btn').textContent = '← Câu trước';
  const next = document.querySelector('#next-btn');
  next.innerHTML = questionIndex === chapter.questions.length - 1 ? 'Hoàn thành chương <span>✓</span>' : 'Câu tiếp theo <span>→</span>';
  next.disabled = !checked;
}

function chooseOption(index) {
  if (checked) return;
  selectedOption = index;
  checked = true;
  const question = chapters[activeChapter].questions[questionIndex];
  answers[`${activeChapter}-${question.id}`] = { selected: index, checked: true, isCorrect: makeOptions(question, chapters[activeChapter])[index].correct };
  renderQuestion();
}

document.querySelector('#back-btn').addEventListener('click', () => {
  if (questionIndex > 0) { questionIndex--; renderQuestion(); }
});
document.querySelector('#next-btn').addEventListener('click', () => {
  if (questionIndex < chapters[activeChapter].questions.length - 1) { questionIndex++; renderQuestion(); }
  else showSummary();
});

function showSummary() {
  const chapter = chapters[activeChapter];
  const answered = chapter.questions.filter(q => answers[`${activeChapter}-${q.id}`]?.checked).length;
  const score = chapter.questions.reduce((sum, q) => sum + (answers[`${activeChapter}-${q.id}`]?.isCorrect ? 1 : 0), 0);
  overview.innerHTML = `<div class="hero-card"><span class="hero-kicker">${escapeHtml(chapter.title.split('.')[0])} · KẾT QUẢ</span><h3>Đã hoàn thành chương!</h3><p>Bạn đã trả lời ${answered} / ${chapter.questions.length} câu.</p></div><div class="stat-card"><div><div class="stat-caption">SỐ CÂU ĐÚNG</div><div class="stat-number">${score}<span class="stat-unit"> / ${chapter.questions.length}</span></div></div><div class="stat-symbol">✓</div></div><button id="retry-btn" class="button button-primary">Làm lại chương <span>↻</span></button>`;
  document.querySelector('#retry-btn').addEventListener('click', () => selectChapter(activeChapter));
  quiz.hidden = true;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
