// 🧩 Quiz after an article: one question at a time, an answer shows right/wrong + the explanation, the result is saved (store.saveQuiz).
import {$$, rich, plural} from './util.js';
import * as store from './store.js';

export const L = ['A', 'B', 'C', 'D', 'E'];
/* answers in a new random order every time (the correct one is not always „B”); returns the original indexes in display order */
export const order = n => { const o = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const praise = (s, n) => s === n ? 'Perfekcyjnie! 🏆' : s >= n - 1 ? 'Świetnie! 🎉' : s >= n / 2 ? 'Dobra robota 👍' : 'Warto wrócić do tekstu 📖';

/* box: an element to draw in; a: the article (or {quiz:[…]} for the weekly quiz); onDone(score) – optional;
   opt.save(score, total) / opt.prev / opt.title – the weekly quiz keeps its own results */
export function quizCard(box, a, onDone, opt = {}) {
  const Q = a.quiz || [];
  const prev = opt.prev !== undefined ? opt.prev : store.quizOf(a.id);
  const start = () => {
    box.innerHTML = `<h2>${opt.title || '🧩 Sprawdź się'}</h2><p class="mini">${Q.length} ${plural(Q.length, 'pytanie', 'pytania', 'pytań')} w stylu LEK-u`
      + `${prev ? ` · Twój najlepszy wynik: <b>${prev.best}/${prev.total}</b>` : ''}</p>`
      + `<button class="btn soft" data-go>${prev ? '↻ Rozwiąż ponownie' : 'Zaczynamy'}</button>`;
    box.querySelector('[data-go]').addEventListener('click', () => ask(0, 0));
  };
  const ask = (i, score) => {
    if (i >= Q.length) { finish(score); return; }
    const q = Q[i], ord = order(q.options.length);
    box.innerHTML = `<div class="qhead"><span>Pytanie ${i + 1} z ${Q.length}</span><span class="qdots">`
      + Q.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('') + `</span></div>`
      + (q.from ? `<p class="mini qfrom">z artykułu: ${rich(q.from)}</p>` : '') + `<p class="qq">${rich(q.q)}</p><div class="qopts">`
      + ord.map((k, n) => `<button class="qo" data-k="${k}"><b>${L[n]}</b><span>${rich(q.options[k])}</span></button>`).join('') + '</div>';
    $$('.qo', box).forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.k, ok = k === q.correct;
      const aid = q.aid || a.id, qi = q.qi ?? i;
      if (!ok) store.addMiss(aid, qi);
      opt.onAnswer?.(q, ok);
      $$('.qo', box).forEach(x => { x.disabled = true; const kk = +x.dataset.k;
        if (kk === q.correct) x.classList.add('ok'); else if (kk === k) x.classList.add('bad'); });
      box.insertAdjacentHTML('beforeend', `<div class="qexp ${ok ? 'ok' : 'bad'}"><b>${ok ? '✓ Dobrze!' : '✗ Niestety.'}</b> ${rich(q.explain)}`
        + `${ok ? '' : '<small class="qmiss">❌ To pytanie wróci jutro w powtórkach.</small>'}</div>`
        + `<button class="btn" data-next>${i + 1 < Q.length ? 'Dalej →' : 'Zobacz wynik'}</button>`);
      box.querySelector('[data-next]').addEventListener('click', () => { ask(i + 1, score + (ok ? 1 : 0)); box.scrollIntoView({block: 'start'}); });
    }));
  };
  const finish = score => {
    (opt.save || ((s, t) => store.saveQuiz(a.id, s, t)))(score, Q.length);
    box.innerHTML = `<div class="qres"><div class="big">${score}/${Q.length}</div><p><b>${praise(score, Q.length)}</b></p>`
      + `<p class="mini">${score < Q.length ? '❌ Pytania z błędną odpowiedzią wrócą jutro w powtórkach (z wyjaśnieniem).'
        : 'Bez błędów – fiszki z tego materiału i tak wrócą w powtórkach.'}</p></div>`
      + `<button class="btn soft" data-go>↻ Jeszcze raz</button>`;
    box.querySelector('[data-go]').addEventListener('click', () => ask(0, 0));
    onDone?.(score);
  };
  if (!Q.length) { box.hidden = true; return; }
  start();
}
