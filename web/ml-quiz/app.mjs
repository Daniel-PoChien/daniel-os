import {topics} from './questions.mjs';

const $ = selector => document.querySelector(selector);
const questions = topics.flatMap(topic => topic.questions.map(question => ({...question, topic})));
const byId = new Map(questions.map(question => [question.id, question]));
const key = 'daniel-os-ml-quiz-v1';
const choices = ['A', 'B', 'C'];
const modes = new Set(['all', 'midterm', 'missed', ...topics.map(topic => String(topic.id))]);

function restore() {
  const fallback = {mode:'all', queue:questions.map(question => question.id), index:0, answer:null, records:{}};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved || !modes.has(saved.mode) || !Array.isArray(saved.queue)) return fallback;
    const queue = saved.queue.filter(id => byId.has(id));
    const index = Math.min(Math.max(0, Math.trunc(Number(saved.index)) || 0), queue.length);
    const records = Object.fromEntries(Object.entries(saved.records || {}).filter(([id, result]) =>
      byId.has(id) && ['correct', 'wrong'].includes(result)));
    const validAnswer = ['A', 'B', 'C', 'skip'].includes(saved.answer) && index < queue.length;
    return {...fallback, mode:saved.mode, queue, index, answer:validAnswer ? saved.answer : null, records};
  } catch {
    return fallback;
  }
}

let state = restore();

function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Practice can continue in memory. */ }
}

function start(mode) {
  const pool = questions.filter(question => {
    if (mode === 'all') return true;
    if (mode === 'missed') return state.records[question.id] === 'wrong';
    if (mode === 'midterm') return question.topic.id <= 11;
    return String(question.topic.id) === mode;
  });
  const unseen = pool.filter(question => !state.records[question.id]);
  const queue = (mode === 'missed' || unseen.length === 0 ? pool : unseen).map(question => question.id);
  state = {...state, mode, queue, index:0, answer:null};
  save();
  render(true);
}

function answer(value) {
  const question = byId.get(state.queue[state.index]);
  if (!question || state.answer !== null) return;
  state.answer = value;
  state.records[question.id] = question.options[choices.indexOf(value)] === question.correct ? 'correct' : 'wrong';
  save();
  render(true);
}

function next() {
  if (state.answer === null) return;
  state.index += 1;
  state.answer = null;
  save();
  render(true);
}

function render(moveFocus = false) {
  const {answer: selected, index, queue, records, mode} = state;
  const question = byId.get(queue[index]);
  const completed = Object.keys(records).length;
  const missed = Object.values(records).filter(result => result === 'wrong').length;
  $('#overall').textContent = `已練習 ${completed} / ${questions.length}`;
  $('#progress').max = questions.length;
  $('#progress').value = completed;
  $('#modes').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
  $('#unit-count').textContent = `${topics.length} 個單元`;
  $('#topics').innerHTML = topics.map(topic => {
    const done = topic.questions.filter(item => records[item.id]).length;
    return `<button type="button" class="topic" data-mode="${topic.id}" aria-current="${mode === String(topic.id)}">
      <strong>${topic.title}</strong><span>${done}/${topic.questions.length}</span><small>${topic.date} · ${topic.english}</small>
    </button>`;
  }).join('');
  const card = $('#card');
  if (!question) {
    const title = mode === 'missed' && queue.length === 0 ? '目前沒有錯題' : '這輪練習完成';
    card.innerHTML = `<h3 tabindex="-1">${title}</h3><p>已練習 ${completed} 題，${missed} 題待複習。</p>
      <div class="actions"><button type="button" class="primary" data-mode="${missed ? 'missed' : 'all'}">${missed ? '重練錯題' : '全課練習'}</button></div>`;
  } else {
    const {topic, options, correct, prompt, explanation} = question;
    const result = selected === null ? '' : records[question.id];
    card.innerHTML = `<p class="meta">${topic.title} · 第 ${index + 1} / ${queue.length} 題</p>
      <h3 tabindex="-1">${prompt}</h3>
      <div class="options">${options.map((option, i) => {
        const letter = choices[i];
        const style = result && option === correct ? 'correct' : result === 'wrong' && selected === letter ? 'wrong' : '';
        return `<button type="button" class="option ${style}" data-answer="${letter}" ${result ? 'disabled' : ''}><span class="key">${letter}</span><span>${option}</span></button>`;
      }).join('')}</div>
      ${result ? `<div class="feedback" data-result="${result}" tabindex="-1">
        <strong>${result === 'correct' ? '答對了' : selected === 'skip' ? '這題已加入錯題' : '再看一下這個觀念'}</strong>
        ${result === 'wrong' ? `<p>正確答案是 ${correct}。</p>` : ''}<p>${explanation}</p>
      </div>` : ''}
      <div class="actions">${result ? `<button type="button" class="primary" data-next>${index + 1 === queue.length ? '完成本輪' : '下一題'}</button>` : '<button type="button" class="secondary" data-answer="skip">我不確定，顯示解析</button>'}</div>
      <details><summary>觀念速覽與講義</summary><p>${topic.recap}</p>
        ${topic.slides.map((url, i) => `<a href="${url}" target="_blank" rel="noopener">講義 PDF${topic.slides.length > 1 ? ' ' + (i + 1) : ''}</a>`).join('')}
      </details>`;
  }
  if (moveFocus) (card.querySelector('.feedback') || card.querySelector('h3')).focus();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.mode) start(button.dataset.mode);
  if (button.dataset.answer) answer(button.dataset.answer);
  if (button.hasAttribute('data-next')) next();
});
render();
