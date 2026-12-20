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
let testMode = false;
let testQuestions = [];
let lastTestQuestionIds = [];

chapters = window.QUIZ_DATA || [];
if (chapters.length) {
  renderChapterList();
  document.querySelector('#chapter-total').textContent = String(chapters.length).padStart(2, '0');
  document.querySelector('#footer-count').textContent = `${chapters.reduce((sum, c) => sum + c.questions.length, 0)} CÂU HỎI`;
  renderHome();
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
  testMode = false;
  activeChapter = index;
  questionIndex = 0;
  answers = {};
  title.textContent = `Chương ${index + 1}`;
  document.querySelector('.source-note').hidden = false;
  renderChapterList();
  renderOverview();
  renderQuestion();
}

function renderHome() {
  title.textContent = 'Chọn chương để bắt đầu';
  document.querySelector('.source-note').hidden = true;
  overview.innerHTML = `
    <div class="hero-card"><span class="hero-kicker">TEST TỔNG HỢP · 6 CHƯƠNG</span><h3>Thử sức với 40 câu ngẫu nhiên</h3><p>Mỗi lượt lấy câu hỏi mới từ toàn bộ các chương.</p></div>
    <div class="stat-card"><div><div class="stat-caption">SỐ CÂU MỖI LƯỢT</div><div class="stat-number">40<span class="stat-unit"> câu</span></div></div><div class="stat-symbol">✦</div></div>`;
  quiz.hidden = true;
}

function startTest() {
  const pool = chapters.flatMap((chapter, chapterIndex) => chapter.questions.map(question => ({ chapterIndex, question })));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  testQuestions = pool.slice(0, 40);
  const selectedIds = testQuestions.map(item => item.question.id).sort((a, b) => a - b);
  if (selectedIds.join(',') === lastTestQuestionIds.join(',')) {
    const replacement = pool.find(item => !selectedIds.includes(item.question.id));
    if (replacement) testQuestions[39] = replacement;
  }
  lastTestQuestionIds = testQuestions.map(item => item.question.id).sort((a, b) => a - b);
  testMode = true;
  activeChapter = -1;
  questionIndex = 0;
  answers = {};
  title.textContent = 'Bài test tổng hợp';
  document.querySelector('.source-note').hidden = false;
  renderChapterList();
  renderTestOverview();
  quiz.hidden = false;
  renderQuestion();
}

function currentItem() {
  return testMode
    ? testQuestions[questionIndex]
    : { chapterIndex: activeChapter, question: chapters[activeChapter].questions[questionIndex] };
}

function currentAnswerKey(item) {
  return `${testMode ? 'test' : 'chapter'}-${item.chapterIndex}-${item.question.id}`;
}

function renderTestOverview() {
  overview.innerHTML = `
    <div class="hero-card"><span class="hero-kicker">BÀI TEST TỔNG HỢP · 6 CHƯƠNG</span><h3>40 câu hỏi ngẫu nhiên</h3><p>Trả lời hết câu hỏi để xem điểm số của bạn.</p></div>
    <div class="stat-card"><div><div class="stat-caption">TIẾN ĐỘ BÀI TEST</div><div class="stat-number">${questionIndex + 1}<span class="stat-unit"> / 40 câu</span></div></div><div class="stat-symbol">✎</div></div>`;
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
  const item = currentItem();
  const { chapterIndex, question } = item;
  const chapter = chapters[chapterIndex];
  const total = testMode ? testQuestions.length : chapter.questions.length;
  const key = currentAnswerKey(item);
  const saved = answers[key];
  selectedOption = saved?.selected ?? null;
  checked = Boolean(saved?.checked);
  document.querySelector('#question-number').textContent = testMode ? `CÂU ${questionIndex + 1} · CHƯƠNG ${chapterIndex + 1}` : `CÂU ${question.id}`;
  document.querySelector('#progress-label').textContent = `${questionIndex + 1} / ${total}`;
  document.querySelector('#progress-fill').style.width = `${((questionIndex + 1) / total) * 100}%`;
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
  next.innerHTML = questionIndex === total - 1
    ? (testMode ? 'Nộp bài test <span>✓</span>' : 'Hoàn thành chương <span>✓</span>')
    : 'Câu tiếp theo <span>→</span>';
  next.disabled = !checked;
  if (testMode) renderTestOverview();
}

function chooseOption(index) {
  if (checked) return;
  selectedOption = index;
  checked = true;
  const item = currentItem();
  answers[currentAnswerKey(item)] = { selected: index, checked: true, isCorrect: makeOptions(item.question, chapters[item.chapterIndex])[index].correct };
  renderQuestion();
}

document.querySelector('#back-btn').addEventListener('click', () => {
  if (questionIndex > 0) { questionIndex--; renderQuestion(); }
});
document.querySelector('#next-btn').addEventListener('click', () => {
  const total = testMode ? testQuestions.length : chapters[activeChapter].questions.length;
  if (questionIndex < total - 1) { questionIndex++; renderQuestion(); }
  else showSummary();
});
document.querySelector('#test-launch-btn').addEventListener('click', startTest);

function showSummary() {
  const total = testMode ? testQuestions.length : chapters[activeChapter].questions.length;
  const items = testMode ? testQuestions : chapters[activeChapter].questions.map(question => ({ chapterIndex: activeChapter, question }));
  const answered = items.filter(item => answers[currentAnswerKey(item)]?.checked).length;
  const score = items.reduce((sum, item) => sum + (answers[currentAnswerKey(item)]?.isCorrect ? 1 : 0), 0);
  const heading = testMode ? 'Đã hoàn thành bài test!' : 'Đã hoàn thành chương!';
  const kicker = testMode ? 'TEST TỔNG HỢP · KẾT QUẢ' : `${escapeHtml(chapters[activeChapter].title.split('.')[0])} · KẾT QUẢ`;
  const retryLabel = testMode ? 'Làm test 40 câu mới' : 'Làm lại chương';
  overview.innerHTML = `<div class="hero-card"><span class="hero-kicker">${kicker}</span><h3>${heading}</h3><p>Bạn đã trả lời ${answered} / ${total} câu.</p></div><div class="stat-card"><div><div class="stat-caption">SỐ CÂU ĐÚNG</div><div class="stat-number">${score}<span class="stat-unit"> / ${total}</span></div></div><div class="stat-symbol">✓</div></div><button id="retry-btn" class="button button-primary">${retryLabel} <span>↻</span></button>`;
  document.querySelector('#retry-btn').addEventListener('click', testMode ? startTest : () => selectChapter(activeChapter));
  quiz.hidden = true;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
