import {topics} from './questions.mjs';
import {midterm} from './midterm.mjs';
import {englishQuestions, englishRecaps} from './english.mjs';
import {copy} from './interface.mjs';

const $ = selector => document.querySelector(selector);
const examQuestions = midterm.map(question => ({
  ...question, topic:topics.find(topic => topic.id === question.topicId)
}));
const questions = [
  ...topics.flatMap(topic => topic.questions.map(question => ({...question, topic}))),
  ...examQuestions
];
const byId = new Map(questions.map(question => [question.id, question]));
const key = 'daniel-os-ml-quiz-v1';
const languageKey = 'daniel-os-ml-quiz-language';
let language = 'en';
try {
  if (localStorage.getItem(languageKey) === 'zh-Hant') language = 'zh-Hant';
} catch { /* English remains the default when storage is unavailable. */ }
const choices = ['A', 'B', 'C'];
const escapeHtml = text => text.replace(/[&<>]/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'}[char]));
const modes = new Set(['all', 'midterm', 'missed', ...topics.map(topic => String(topic.id))]);

function restore() {
  const fallback = {mode:'all', queue:questions.map(question => question.id), index:0, answer:null, records:{}};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved || !modes.has(saved.mode) || !Array.isArray(saved.queue)) return fallback;
    if (saved.mode === 'midterm' && !saved.queue.some(id => byId.get(id)?.number)) {
      saved.queue = examQuestions.map(question => question.id);
      saved.index = 0;
      saved.answer = null;
    }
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
    if (mode === 'midterm') return Boolean(question.number);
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

function localizedQuestion(question) {
  if (language === 'zh-Hant') return question;
  const {prompt, correct, distractors, explanation} = englishQuestions[question.id];
  let distractorIndex = 0;
  const options = question.options.map(option =>
    option === question.correct ? correct : distractors[distractorIndex++]);
  return {...question, prompt, correct, options, explanation};
}

function render(moveFocus = false) {
  const {answer: selected, index, queue, records, mode} = state;
  const question = byId.get(queue[index]);
  const ui = copy[language];
  const isEnglish = language === 'en';
  const completed = Object.keys(records).length;
  const missed = Object.values(records).filter(result => result === 'wrong').length;
  document.documentElement.lang = language;
  for (const [selector, text] of [
    ['#course', ui.course], ['#eyebrow', ui.eyebrow], ['#tagline', ui.tagline],
    ['#practice-title', ui.practice], ['#syllabus-title', ui.syllabus],
    ['.calendar-note', ui.calendar], ['#overall', ui.overall(completed, questions.length)],
    ['#unit-count', ui.units(topics.length)]
  ]) $(selector).textContent = text;
  $('.language').querySelectorAll('button').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.language === language)));
  $('#progress').setAttribute('aria-label', ui.progress);
  $('#progress').max = questions.length;
  $('#progress').value = completed;
  $('#modes').querySelectorAll('button').forEach(button => {
    button.textContent = ui[button.dataset.mode];
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  $('#topics').innerHTML = topics.map(topic => {
    const unitQuestions = questions.filter(item => item.topic.id === topic.id);
    const done = unitQuestions.filter(item => records[item.id]).length;
    const heading = isEnglish ? topic.english : topic.title;
    const subtitle = isEnglish ? ui.dates(topic.date) : `${topic.date} · ${topic.english}`;
    return `<button type="button" class="topic" data-mode="${topic.id}" aria-current="${mode === String(topic.id)}">
      <strong>${escapeHtml(heading)}</strong><span>${done}/${unitQuestions.length}</span><small>${escapeHtml(subtitle)}</small>
    </button>`;
  }).join('');
  const card = $('#card');
  if (!question) {
    const title = mode === 'missed' && queue.length === 0 ? ui.noMisses : ui.finished;
    card.innerHTML = `<h3 tabindex="-1">${title}</h3><p>${ui.summary(completed, missed)}</p>
      <div class="actions"><button type="button" class="primary" data-mode="${missed ? 'missed' : 'all'}">${missed ? ui.missed : ui.all}</button></div>`;
  } else {
    const {topic, options, correct, prompt, explanation, number, page, code} = localizedQuestion(question);
    const topicName = isEnglish ? topic.english : topic.title;
    const recap = isEnglish ? englishRecaps[topic.id - 1] : topic.recap;
    const slides = number ? [topic.slides[0] + '#page=' + page] : topic.slides;
    const result = selected === null ? '' : records[question.id];
    card.innerHTML = `<p class="meta">${number ? ui.exam(number) + ' · ' : ''}${escapeHtml(topicName)} · ${index + 1} / ${queue.length}</p>
      <h3 tabindex="-1">${escapeHtml(prompt)}</h3>
      ${code ? `<pre class="question-code"><code>${escapeHtml(code)}</code></pre>` : ''}
      <div class="options">${options.map((option, i) => {
        const letter = choices[i];
        const style = result && option === correct ? 'correct' : result === 'wrong' && selected === letter ? 'wrong' : '';
        return `<button type="button" class="option ${style}" data-answer="${letter}" ${result ? 'disabled' : ''}><span class="key">${letter}</span><span>${escapeHtml(option)}</span></button>`;
      }).join('')}</div>
      ${result ? `<div class="feedback" data-result="${result}" tabindex="-1">
        <strong>${result === 'correct' ? ui.right : selected === 'skip' ? ui.skipped : ui.wrong}</strong>
        ${result === 'wrong' ? `<p>${escapeHtml(ui.solution(correct))}</p>` : ''}<p>${escapeHtml(explanation)}</p>
      </div>` : ''}
      <div class="actions">${result ? `<button type="button" class="primary" data-next>${index + 1 === queue.length ? ui.finish : ui.next}</button>` : `<button type="button" class="secondary" data-answer="skip">${ui.skip}</button>`}</div>
      <details><summary>${ui.review}</summary><p>${escapeHtml(recap)}</p>
        ${slides.map((url, i) => `<a href="${url}" target="_blank" rel="noopener">${ui.slides}${page ? ' · ' + ui.page(page) : slides.length > 1 ? ' ' + (i + 1) : ''}</a>`).join('')}
      </details>`;
  }
  if (moveFocus) (card.querySelector('.feedback') || card.querySelector('h3')).focus();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.language && button.dataset.language !== language) {
    language = button.dataset.language;
    try { localStorage.setItem(languageKey, language); } catch { /* The current selection still works. */ }
    render();
  }
  if (button.dataset.mode) start(button.dataset.mode);
  if (button.dataset.answer) answer(button.dataset.answer);
  if (button.hasAttribute('data-next')) next();
});
if (new URLSearchParams(location.search).get('mode') === 'midterm' && state.mode !== 'midterm') {
  start('midterm');
} else {
  render();
}
