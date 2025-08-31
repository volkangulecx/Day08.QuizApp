const els = {
  screenStart: document.getElementById('screenStart'),
  perQuestion: document.getElementById('perQuestion'),
  startBtn: document.getElementById('startBtn'),
  screenQuiz: document.getElementById('screenQuiz'),
  qTitle: document.getElementById('qTitle'),
  form: document.getElementById('formChoices'),
  markBtn: document.getElementById('markBtn'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  skipBtn: document.getElementById('skipBtn'),
  submitBtn: document.getElementById('submitBtn'),
  progress: document.getElementById('progress'),
  timer: document.getElementById('timer'),
  flagCount: document.getElementById('flagCount'),
  screenResult: document.getElementById('screenResult'),
  score: document.getElementById('score'),
  total: document.getElementById('total'),
  timeUsed: document.getElementById('timeUsed'),
  review: document.getElementById('review'),
  restartBtn: document.getElementById('restartBtn')
};

let questions = [];
let i = 0;
let answers = [];   // user's selected choice index (or null)
let flagged = new Set();
let timerId = null;
let remaining = 0;
let totalTime = 0;

function fmtTime(sec){
  const m = Math.floor(sec/60).toString().padStart(2,'0');
  const s = Math.floor(sec%60).toString().padStart(2,'0');
  return `${m}:${s}`;
}

async function loadQuestions(){
  const res = await fetch('/questions.json');
  if(!res.ok) throw new Error('Sorular yüklenemedi');
  const data = await res.json();
  if(!Array.isArray(data.questions)) throw new Error('Geçersiz veri');
  return data.questions;
}

function show(el){ el.classList.remove('hidden'); }
function hide(el){ el.classList.add('hidden'); }

function render(){
  const q = questions[i];
  els.qTitle.textContent = q.q;
  els.form.innerHTML = '';
  q.choices.forEach((text, idx)=>{
    const id = `opt_${i}_${idx}`;
    const wrap = document.createElement('div');
    wrap.className = 'choice';
    const input = document.createElement('input');
    input.type = 'radio'; input.name = 'opt'; input.id = id; input.value = idx;
    if(answers[i] === idx) input.checked = true;
    const label = document.createElement('label');
    label.htmlFor = id; label.textContent = text;
    wrap.appendChild(input); wrap.appendChild(label);
    els.form.appendChild(wrap);
  });
  els.progress.textContent = `${i+1} / ${questions.length}`;
  els.markBtn.setAttribute('aria-pressed', flagged.has(i) ? 'true' : 'false');
  els.flagCount.textContent = `İşaretli: ${flagged.size}`;

  els.prevBtn.disabled = (i===0);
  els.nextBtn.disabled = (i===questions.length-1);
}

function startTimer(){
  clearInterval(timerId);
  timerId = setInterval(()=>{
    remaining--;
    if(remaining <= 0){
      clearInterval(timerId); submit();
    }
    els.timer.textContent = fmtTime(remaining);
  }, 1000);
}

function start(){
  i = 0; answers = new Array(questions.length).fill(null); flagged = new Set();
  const perQ = Math.max(5, Math.min(120, parseInt(els.perQuestion.value||'15',10)));
  totalTime = perQ * questions.length;
  remaining = totalTime;
  els.timer.textContent = fmtTime(remaining);
  hide(els.screenStart); hide(els.screenResult); show(els.screenQuiz);
  render(); startTimer();
}

function getSelected(){
  const data = new FormData(els.form);
  const v = data.get('opt');
  return v===null ? null : parseInt(v, 10);
}

function next(){ if(i < questions.length-1){ i++; render(); } }
function prev(){ if(i > 0){ i--; render(); } }
function skip(){ next(); }
function toggleFlag(){
  if(flagged.has(i)) flagged.delete(i); else flagged.add(i);
  els.markBtn.setAttribute('aria-pressed', flagged.has(i) ? 'true' : 'false');
  els.flagCount.textContent = `İşaretli: ${flagged.size}`;
}

function submit(){
  clearInterval(timerId);
  const total = questions.length;
  let correct = 0;
  const reviewFrag = document.createDocumentFragment();

  questions.forEach((q, idx)=>{
    if(answers[idx] === q.answer) correct++;
    const item = document.createElement('div');
    item.className = 'rev';
    const chosen = answers[idx];
    const isCorrect = chosen === q.answer;
    item.innerHTML = `<p><strong>S${idx+1}.</strong> ${q.q}</p>`;
    const ul = document.createElement('ul');
    ul.style.listStyle = 'none'; ul.style.paddingLeft = '0'; ul.style.margin = '0 0 .6rem';
    q.choices.forEach((c, cidx)=>{
      const li = document.createElement('li');
      li.style.margin = '.2rem 0';
      const mark = cidx === q.answer ? '✅' : (chosen===cidx ? '❌' : '•');
      li.textContent = `${mark} ${c}`;
      ul.appendChild(li);
    });
    item.appendChild(ul);
    if(flagged.has(idx)){
      const f = document.createElement('small');
      f.textContent = 'İşaretlendi'; f.style.opacity = '.8';
      item.appendChild(f);
    }
    reviewFrag.appendChild(item);
  });

  els.score.textContent = String(correct);
  els.total.textContent = String(total);
  els.timeUsed.textContent = fmtTime(totalTime - remaining);
  els.review.innerHTML = ''; els.review.appendChild(reviewFrag);

  hide(els.screenQuiz); show(els.screenResult);
}

function onChoiceChange(){
  const sel = getSelected();
  if(sel !== null){ answers[i] = sel; }
}

els.form.addEventListener('change', onChoiceChange);
els.startBtn.addEventListener('click', async ()=>{
  try{
    questions = await loadQuestions();
    start();
  }catch(e){
    alert(e.message || 'Bir hata oluştu');
  }
});
els.prevBtn.addEventListener('click', prev);
els.nextBtn.addEventListener('click', next);
els.skipBtn.addEventListener('click', skip);
els.markBtn.addEventListener('click', toggleFlag);
els.submitBtn.addEventListener('click', submit);
els.restartBtn.addEventListener('click', ()=>{ show(els.screenStart); hide(els.screenQuiz); hide(els.screenResult); });

// Keyboard shortcuts
window.addEventListener('keydown', (e)=>{
  if(els.screenQuiz.classList.contains('hidden')) return;
  if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase();
  if(k==='arrowright'){ next(); }
  if(k==='arrowleft'){ prev(); }
  if(k==='f'){ e.preventDefault(); toggleFlag(); }
  if(k==='s'){ e.preventDefault(); skip(); }
  if(/[1-9]/.test(k)){
    const idx = parseInt(k,10)-1;
    const opt = els.form.querySelectorAll('input[name="opt"]')[idx];
    if(opt){ opt.checked = true; onChoiceChange(); }
  }
});
