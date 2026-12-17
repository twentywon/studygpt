const $ = selector => document.querySelector(selector);
const icon = name => `<svg aria-hidden="true"><use href="icons.svg#${name}"/></svg>`;
const escapeText = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const key = 'studygpt.v1';
const state = JSON.parse(localStorage.getItem(key)) || {
  courses: [{title:'일본근대사', lessons:[{}]}],
  course:0, lesson:0, size:1
};
const course = () => state.courses[state.course];
const lesson = () => course().lessons[state.lesson];
let tab = '강의 내용';
let readingSession;
let timer;
function notify(message) {
  const box = $('[role=status]');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => box.hidden = true, 2300);
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(state, (key,value) => {
    if(!isPublishedLesson(value)) return value;
    // Preserve notes saved by older versions when updating progress.
    const {id,done,memo,star,answers,study} = value;
    return {id,done,memo,star,answers,study};
  })); }
  catch { notify('브라우저 저장 공간이 부족하거나 저장이 차단됐습니다.'); }
}
$('#brand span').innerHTML = icon('book-open');
$('#library').insertAdjacentHTML('afterbegin',icon('layout-grid'));
$('#create').insertAdjacentHTML('afterbegin',icon('plus'));
$('#menu').innerHTML = icon('menu');
$('#menu').onclick = () => document.body.classList.add('open');
$('#shade').onclick = () => document.body.classList.remove('open');
$('#brand').onclick = () => location.hash = 'home';
$('#library').onclick = () => $('article') ? select(state.course) : $('#brand').click();
$('#create').onclick = () => showDialog('강좌 개설');

const covers = {
  일본근대사: ['japan', '후지산', 'J. W. Spalding, Japan and Around the World (1855)', 60403],
  러시아근대사: ['russia', '모스크바 크렘린', 'Thomas W. Knox, The Boy Travellers in the Russian Empire (1887)', 60086],
  경제학원론: ['economics', '뉴욕 증권거래소 회의장', 'Henry Clews, Fifty Years in Wall Street (1908)', 70377],
  '기술적 특이점': ['singularity', '미국 제퍼슨 연구소의 데이터센터', 'Aileen Devlin, Jefferson Lab (2022) · 퍼블릭 도메인', singularity.coverSource]
};
for (const title of Object.keys(covers)) {
  if (!state.courses.some(c => c.title === title)) state.courses.push({title, lessons:[]});
}

const curricula = new Map();
const publishedLessons = new Set();
const isPublishedLesson = item => publishedLessons.has(item);

function installCurriculum(target, units, lessons, legacyFirst = false) {
  const saved = target.lessons;
  const available = lessons.map((content, index) => {
    const previous = saved.find(item => item.id === content.id)
      ?? (legacyFirst && index === 0 ? saved[0] : undefined);
    const { memo, star, done } = previous ?? {};
    const matching = previous?.id === content.id ? previous : null;
    const published = { ...content, memo, star, done, answers:matching?.answers ?? {}, study:matching?.study };
    const example = workshops.get(content.id);
    if (example) published.sections = [...content.sections, workshopSection(example)];
    publishedLessons.add(published);
    return published;
  });
  const supplemental = saved.slice(legacyFirst ? 1 : 0)
    .filter(item => !available.some(published => published.id === item.id));
  target.lessons = [...available, ...supplemental];
  curricula.set(target, { units, available });
}

const japan = state.courses[0];
installCurriculum(japan, syllabus, [
  ...japanOpening, ...japanRestoration, ...japanEmpire,
  ...japanMassPolitics, ...japanInterwar, ...japanWartime
], true);
const economics = state.courses.find(c => c.title === '경제학원론');
installCurriculum(economics, economicsSyllabus, [
  economicsFirstLesson, ...economicsChoices, ...economicsMarkets, ...economicsFirms,
  ...economicsIndicators, ...economicsMacro, ...economicsPolicy
]);
const futureCourse = state.courses.find(c => c.title === '기술적 특이점');
installCurriculum(futureCourse, singularity.units, singularity.lessons);

function totalLessons(c) {
  const curriculum = curricula.get(c);
  if (!curriculum) return c.lessons.length;
  const planned = curriculum.units.reduce((sum, part) => sum + part.topics.length, 0);
  return planned + c.lessons.length - curriculum.available.length;
}

function label(c,index) {
  const curriculum = curricula.get(c);
  return curriculum && index >= curriculum.available.length
    ? '보충 '+(index - curriculum.available.length + 1) : '제'+(index+1)+'강';
}

function formatPeriod(period) {
  return period.endsWith('년대') ? period : period + '년';
}

function lectureStatus(item) {
  const percent = lessonProgress(item);
  const action = item.done ? '복습하기' : item.study ? '이어서 보기' : '강의 보기';
  return `<span class="rowProgress${item.done ? ' complete' : percent ? ' started' : ''}">
      <progress aria-label="수강 진도" value="${percent}" max="100"></progress>
      <span>${percent}%</span>
    </span>
    <em>${action}${icon('chevron-right')}</em>`;
}

function syllabusRows({ units, available }) {
  let number = 0;
  return units.map((part,i) => `
    <div class="unit">
      <h3>${i+1}부 · ${part.title}</h3>
      ${part.topics.map(([period,title,summary]) => {
        number++;
        const content = `<b>제${number}강</b>
          <span class="lectureName"><strong>${title}</strong><small>${summary}</small></span>
          ${period ? `<span class="period">${formatPeriod(period)}</span>` : ''}`;
        const published = available[number - 1];
        return published
          ? `<button class="lectureRow available" data-l="${number - 1}">${content}${lectureStatus(published)}</button>`
          : `<div class="lectureRow planned">${content}<em>준비 중</em></div>`;
      }).join('')}
    </div>`).join('');
}

// The new course may follow personal courses in an existing library.
function coursePath(c) {
  return '#course/' + (state.courses[c] === futureCourse ? 'singularity' : c);
}

function select(c,l) {
  const target = coursePath(c) + (l === undefined ? '' : '/' + l);
  if(location.hash === target) route();
  else location.hash = target;
}

function route() {
  readingSession?.stop();
  readingSession = null;
  const match = location.hash.match(/^#course\/(\d+|singularity)(?:\/(\d+)(?:\/term-\d+)?)?$/);
  const index = match && (match[1] === 'singularity' ? state.courses.indexOf(futureCourse) : +match[1]);
  const current = match && state.courses[index];
  const reading = current && current.lessons[+match[2]];
  $('#shade').click();
  $('aside').replaceChildren();
  document.body.classList.toggle('browsing', !reading);
  document.body.classList.toggle('reader', isPublishedLesson(reading));
  const nav = $('header nav');
  if (nav) nav.remove();
  $('#library').innerHTML = icon('layout-grid')+'내 강좌';
  if (current) {
    state.course = index;
    state.lesson = reading ? +match[2] : 0;
    document.title = current.title + ' · StudyGPT';
    if (reading) {
      tab = reading.quiz && reading.study?.inQuiz ? '확인 퀴즈' : '강의 내용';
      $('#library').innerHTML = icon('list')+'강의 목록';
      render();
    } else {
      coursePage();
    }
  } else {
    catalog();
  }
  if (!reading) window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
window.addEventListener('pagehide', () => readingSession?.checkpoint());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) readingSession?.checkpoint();
});
history.scrollRestoration = 'manual';

function resumeBar(c, home = false) {
  const item = continueLesson(c);
  if (!item) return '';
  const index = c.lessons.indexOf(item);
  const started = c.lessons.some(l => l.study || l.done);
  const status = item.study ? '최근 학습' : started ? '다음 강의' : '첫 강의';
  const context = [home ? escapeText(c.title) : status, label(c,index)];
  if (item.study?.inQuiz) context.push('확인 퀴즈');
  if (item.study) context.push('진도 ' + lessonProgress(item) + '%');
  const action = !started ? '학습 시작하기' : item.done && !item.study?.inQuiz ? '복습하기' : '이어서 학습하기';
  return `<div class="resumeBar">
    <span class="resumeIcon">${icon(item.study ? 'clock' : 'book-open')}</span>
    <div id="resumeInfo"><small>${context.join(' · ')}</small><strong>${escapeText(item.title)}</strong></div>
    <button id="resume" class="primary" aria-describedby="resumeInfo" data-c="${state.courses.indexOf(c)}" data-l="${index}">${action}${icon('chevron-right')}</button>
  </div>`;
}

function catalog() {
  document.title = '내 강좌 · StudyGPT';
  const latest = lastStudied(state.courses.flatMap(c => c.lessons));
  const recent = latest && state.courses.find(c => c.lessons.includes(latest));
  const saved = state.courses.flatMap((c,i) => c.lessons.flatMap((l,j) =>
    l.star ? [`<button class="option" data-c="${i}" data-l="${j}">${escapeText(c.title)} · ${label(c,j)}. ${escapeText(l.title)}${icon('chevron-right')}</button>`] : []));
  $('main').innerHTML = `
    <div class="catalogTitle"><h1>내 강좌</h1>
      <input type="search" placeholder="강좌 검색" aria-label="강좌 검색">
    </div>
    ${recent ? resumeBar(recent, true) : ''}
    <div class="cards">${state.courses.map((c,i)=>{
      const total = totalLessons(c);
      const percent = courseProgress(c);
      const cover = Object.hasOwn(covers,c.title) && covers[c.title];
      const curriculum = curricula.get(c);
      return `<button class="card" data-c="${i}">
        <span class="art ${cover ? cover[0] : 'blank'}">${cover ? '' : icon('book-open')}</span>
        <span class="cardBody">
          <span class="cardTitle">${escapeText(c.title)}${icon('chevron-right')}</span>
          <span class="cardInfo">${icon('book-open')} 총 ${total}강${curriculum?' · '+curriculum.available.length+'강 공개':''}
            <span>${total ? '진도 '+percent+'%' : '강의 준비 중'}</span>
          </span>
          <progress aria-label="강좌 진도" value="${percent}" max="100"></progress>
        </span>
      </button>`;
    }).join('')}</div>
    <p id="empty" hidden>검색 결과가 없습니다.</p>
    ${saved.length ? '<div id="stars"><h2>'+icon('bookmark')+'북마크</h2>'+saved.join('')+'</div>' : ''}`;
  document.querySelectorAll('[data-c]').forEach(btn => btn.onclick = () => select(btn.dataset.c,btn.dataset.l));
  $('input[type=search]').oninput = e => {
    const query = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.card').forEach((card,i) => {
      card.hidden = !state.courses[i].title.toLowerCase().includes(query);
    });
    $('#empty').hidden = !!$('.card:not([hidden])');
    if (recent) $('.resumeBar').hidden = !!query;
    if($('#stars')) $('#stars').hidden = !!query;
  };
}

function coursePage() {
  const {title,lessons} = course();
  const percent = courseProgress(course());
  const cover = Object.hasOwn(covers,title) && covers[title];
  const curriculum = curricula.get(course());
  $('main').innerHTML = `
    <button class="back">${icon('chevron-right')} 내 강좌</button>
    <div class="courseSummary">
      <div class="courseHeader">
        <h1>${escapeText(title)}</h1>
        <div>총 ${totalLessons(course())}강 · ${curriculum?curriculum.available.length+'강 공개 · ':''} ${lessons.filter(l=>l.done).length}강 완료</div>
        ${lessons.length ? `<div class="courseMeter"><progress aria-label="강좌 진도" value="${percent}" max="100"></progress>진도 ${percent}%</div>` : ''}
        ${cover ? `<div class="art ${cover[0]}"></div>` : ''}
      </div>
      ${resumeBar(course())}
    </div>
    ${course() === futureCourse ? singularity.overview : ''}
    <div class="listTitle"><h2>강의 목록</h2><button id="first" class="primary">${icon('plus')} 강의 추가</button></div>
    ${curriculum ? syllabusRows(curriculum) : ''}
    ${curriculum && lessons.length > curriculum.available.length ? '<h3>보충 강의</h3>' : ''}
    ${lessons.map((l,i)=>isPublishedLesson(l) ? '' : `<button class="lectureRow available" data-l="${i}">
      <b>${label(course(),i)}</b><span class="lectureName">${escapeText(l.title)}</span>
      ${lectureStatus(l)}
    </button>`).join('')}${lessons.length ? '' : '<p class="emptyCourse">아직 등록된 강의가 없습니다. 첫 강의를 추가해 보세요.</p>'}
    ${cover ? `<p class="credit">표지 · ${cover[1]} &nbsp; <a target="_blank" rel="noopener" href="${typeof cover[3] === 'number' ? 'https://www.gutenberg.org/ebooks/' + cover[3] : cover[3]}">${cover[2]} ↗</a></p>` : ''}`;
  $('.back').onclick = $('#brand').onclick;
  $('#first').onclick = () => showDialog('강의 추가');
  document.querySelectorAll('button[data-l]').forEach(btn=>btn.onclick=()=>select(state.course,btn.dataset.l));
}
function chapterLinks(lesson) {
  const links = [];
  lesson.sections.forEach((section, index) => {
    links.push(`<button class="section" data-anchor="part${index}">${section.title}</button>`);
    const content = document.createElement('template');
    content.innerHTML = section.html;
    content.content.querySelectorAll('h3').forEach((heading,sub) => {
      links.push(`<button class="section sub" data-anchor="part${index}-${sub}">${escapeText(heading.textContent)}</button>`);
    });
  });
  links.push(`<button class="section" data-anchor="references">${lesson.referenceTitle ?? '사료와 참고 문헌'}</button>`);
  return links.join('');
}

function refreshProgress() {
  const percent = courseProgress(course());
  const current = lessonProgress(lesson());
  $('.progress b').textContent = percent + '%';
  $('aside progress').value = isPublishedLesson(lesson()) ? current : percent;
  $('aside .currentPercent').textContent = current + '%';
}

function sidebar() {
  const {title,lessons} = course();
  const percent = courseProgress(course());
  const current = lessonProgress(lesson());
  if (isPublishedLesson(lesson())) {
    $('aside').innerHTML = `<button id="switch">${icon('library')} ${escapeText(title)} ${icon('chevron-right')}</button>
      <div class="progress">강좌 진도 <b>${percent}%</b></div>
      <div class="railTitle">${label(course(),state.lesson)}　강의 목차 <span class="currentPercent">${current}%</span></div>
      <progress value="${current}" max="100" aria-label="현재 강의 진도"></progress>
      ${chapterLinks(lesson())}`;
    $('#switch').onclick = $('#library').onclick;
    $('aside').onclick = event => {
      const anchor = event.target.dataset.anchor;
      if (!anchor) return;
      $('#shade').click();
      if (tab !== '강의 내용') switchTab('강의 내용');
      document.getElementById(anchor).scrollIntoView();
    };
    markSection();
    return;
  }
  $('aside').onclick = null;
  $('aside').innerHTML = `
    <button id="switch"><span>${escapeText(title)}</span>${icon('chevron-down')}</button>
    <div class="progress">강좌 진도 <b>${percent}%</b></div>
    <progress value="${percent}" max="100" aria-label="강좌 진도"></progress>
    <div class="caption">공개 강의 <span>${lessons.length}</span></div>
    ${lessons.map((l,i) => `
      <button class="lesson ${l===lesson()?'active':''}" data-index="${i}">
        ${icon(l.done?'circle-check':'file-text')}<span>${label(course(),i)}. ${escapeText(l.title)}</span>
        <small class="${l===lesson()?'currentPercent':''}">${lessonProgress(l)}%</small>
      </button>
      ${l===lesson() ? l.sections.map((s,j)=>`<button class="section" data-section="${j}">${escapeText(s.title)}</button>`).join('') : ''}
    `).join('')}
    <button class="add">${icon('plus')} 강의 추가</button>`;
  $('#switch').onclick = $('#library').onclick;
  document.querySelectorAll('.lesson').forEach(btn => btn.onclick = () => select(state.course,+btn.dataset.index));
  document.querySelectorAll('.section').forEach(btn => btn.onclick = () => {
    $('#shade').click();
    if(tab !== '강의 내용') switchTab('강의 내용');
    $('#part'+btn.dataset.section).scrollIntoView({behavior:'smooth'});
  });
  $('.add').onclick = () => showDialog('강의 추가');
  markSection();
}
function markSection() {
  if (document.body.classList.contains('reader')) {
    const links = [...document.querySelectorAll('[data-anchor]')];
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const active = atEnd ? links.at(-1) : links.findLast(link => document.getElementById(link.dataset.anchor)?.getBoundingClientRect().top <= 130);
    const current = tab === '강의 내용' ? active || links[0] : null;
    if (current && !current.classList.contains('current')) {
      const rail = $('aside');
      const box = current.getBoundingClientRect();
      if (box.bottom > innerHeight || box.top < rail.getBoundingClientRect().top)
        rail.scrollTop += box.top - innerHeight / 2;
    }
    links.forEach(link => link.classList.toggle('current', link === current));
    return;
  }
  const parts = [...document.querySelectorAll('article section')];
  let current = parts.findLastIndex(s=>s.getBoundingClientRect().top < 180);
  if(window.scrollY + innerHeight >= document.documentElement.scrollHeight-2) current = parts.length-1;
  document.querySelectorAll('.section').forEach((btn,i)=>btn.classList.toggle('current',parts.length>0 && i===Math.max(0,current)));
}
window.addEventListener('scroll',markSection,{passive:true});

// Count visible text once and add time for the activities in each course.
function studyTime(lesson) {
  const charactersPerMinute = 400;
  if (!isPublishedLesson(lesson)) {
    const length = lesson.sections.reduce((sum, s) => sum + (s.body || '').length, 0);
    return Math.ceil(length / charactersPerMinute);
  }

  const template = document.createElement('template');
  template.innerHTML = lesson.sections.map(s => s.html).join(' ');
  const content = template.content;
  const lab = content.querySelector('.econ-lab, #production-plot');
  let activities = (lab ? 6 : 0) + (lesson.practiceMinutes ?? 0);
  activities += lesson.sections.reduce((sum, section) => sum + (section.minutes ?? 0), 0);
  if (content.querySelector('.chronicle')) activities += 2;
  content.querySelectorAll('details').forEach(item => {
    // Transcriptions, optional digressions and solutions are extra reading.
    const question = lab && !item.closest('.case-task') && !item.classList.contains('original') && item.querySelector('summary');
    if (question) {
      activities += 1.5;
      item.replaceWith(question.textContent);
    } else {
      item.remove();
    }
  });
  const length = content.textContent.replace(/\s+/g, ' ').trim().length;
  return Math.ceil(length / charactersPerMinute + activities);
}

function render() {
  const l = lesson();
  document.title = course().title + ' · StudyGPT';
  const minutes = studyTime(l);
  if (isPublishedLesson(l)) {
    $('main').innerHTML = `<div class="byline">${escapeText(course().title)}　 /　 ${label(course(),state.lesson)}${l.period ? `　 ·　 ${formatPeriod(l.period)}` : ''}　 ·　 약 ${minutes}분</div>
      <h1>${l.title}</h1><article></article>`;
    $('#library').insertAdjacentHTML('afterend','<nav></nav>');
  } else $('main').innerHTML = `
    <div class="hero ${l.period?'print':''}">
      <strong>${label(course(),state.lesson)}</strong>
      <h1>${escapeText(l.title)}</h1>
      <div class="facts">${icon('clock')} 약 ${minutes}분 ${l.period?`<i></i>${icon('calendar-days')} ${l.period}년`:''}</div>
    </div>
    <nav></nav><article></article>`;
  switchTab(tab);
  sidebar();
}

function adjacentLessons() {
  if (!isPublishedLesson(lesson())) return '';
  const available = curricula.get(course()).available;
  const links = [state.lesson - 1, state.lesson + 1].filter(index => available[index])
    .map(index => `<a href="${coursePath(state.course)}/${index}">${label(course(),index)} · ${available[index].title}</a>`);
  return `<div class="adjacent-lessons" role="navigation" aria-label="이전 및 다음 강의">${links.join('')}</div>`;
}

function switchTab(name) {
  readingSession?.stop();
  tab = name;
  const l = lesson();
  const published = isPublishedLesson(l);
  const tabs = [['강의 내용','book-open']];
  if(l.quiz) tabs.push(['확인 퀴즈','circle-help']);
  $('nav').innerHTML = tabs.map(([label,id])=>`<button class="tab ${label===tab?'selected':''}" data-name="${label}">${icon(id)}${label}</button>`).join('')+
    `<button id="size" title="글자 크기 변경" aria-label="글자 크기 변경">Aa</button>
    ${published ? '<button id="theme" type="button" aria-label="다크 모드"></button>' : ''}
    <button id="bookmark" aria-label="북마크" aria-pressed="${!!l.star}">${icon('bookmark')}</button>`;
  if (published) {
    const themeButton = $('#theme');
    const applyTheme = () => {
      const dark = state.readerTheme === 'dark';
      document.body.dataset.readerTheme = dark ? 'dark' : 'light';
      themeButton.setAttribute('aria-pressed', dark);
      themeButton.title = dark ? '라이트 모드로 전환' : '다크 모드로 전환';
      themeButton.innerHTML = icon(dark ? 'sun' : 'moon');
    };
    applyTheme();
    themeButton.onclick = () => {
      state.readerTheme = state.readerTheme === 'dark' ? 'light' : 'dark';
      applyTheme();
      save();
    };
  }
  document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{
    if (tab !== btn.dataset.name) switchTab(btn.dataset.name);
  });
  $('#bookmark').onclick = e => {
    l.star = !l.star;
    e.currentTarget.setAttribute('aria-pressed', l.star);
    notify(l.star?'내 강좌의 북마크에 저장했습니다.':'북마크를 해제했습니다.');
    save();
  };
  const article = $('article');
  function resize() { article.style.fontSize = [16,18,21][state.size]+'px'; }
  resize();
  $('#size').onclick = () => { state.size=(state.size+1)%3; resize(); save(); };
  if(tab==='확인 퀴즈') {
    quiz(l);
  } else {
    article.innerHTML = l.sections.map((s,i)=>`
      <section id="part${i}"${s.minutes ? ' class="workshop"' : ''}>
        <h2><span>${String(i+1).padStart(2,'0')}</span>${escapeText(s.title)}</h2>
        ${published ? s.html : escapeText(s.body).split(/\n\s*\n/).map(p=>`<p>${p.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</p>`).join('')}
        ${s.note?`<div class="note">${icon('lightbulb')}${escapeText(s.note)}</div>`:''}
      </section>`).join('') + `${published ? l.references : ''}<footer>${l.quiz?'<button id="review">확인 퀴즈 풀기</button>':''}
        <button class="primary" id="done"></button></footer>${adjacentLessons()}`;
    if (published) {
      document.querySelectorAll('article section').forEach(section => {
        section.querySelectorAll('h3').forEach((heading,sub) => heading.id = section.id + '-' + sub);
      });
      $('.references').id = 'references';
      l.mount?.(article);
      mountWorkshop(article, l);
    }
    if(l.quiz) $('#review').onclick = () => switchTab('확인 퀴즈');
    const updateDone = () => $('#done').innerHTML = icon('check')+(l.done?'학습 완료 취소':'학습 완료');
    updateDone();
    $('#done').onclick = () => { l.done=!l.done; save(); sidebar(); updateDone(); };
  }
  readingSession = trackReading(article, l, tab === '확인 퀴즈');
  markSection();
}
function quiz(l) {
  const answerKey = i => l.quizVersion ? `v${l.quizVersion}-${i}` : i;
  l.answers ||= {};
  $('article').innerHTML = l.quiz.map(([question,options,answer,info],i)=>{
    const choice = l.answers[answerKey(i)];
    return `<section><h3>${i+1}. ${question}</h3>
      ${options.map((o,j)=>`<button class="option ${j===choice?'active':''}" data-q="${i}" data-a="${j}">${o}</button>`).join('')}
      ${choice===undefined?'':`<p>${answer===choice?'정답입니다! '+info:'다시 생각해 보세요.'}</p>`}</section>`;
  }).join('');
  document.querySelectorAll('.option').forEach(btn=>btn.onclick=()=>{
    l.answers[answerKey(btn.dataset.q)] = +btn.dataset.a;
    save();
    quiz(l);
  });
}
function showDialog(action) {
  const dialog = $('dialog');
  const form = dialog.querySelector('form');
  const adding = action==='강의 추가';
  form.innerHTML = `<h2>${action}<button type="button" aria-label="닫기">${icon('x')}</button></h2>`;
    form.innerHTML += `<label>${adding?'강의 제목':'강좌 이름'}<input required maxlength="80" name="title" pattern=".*\\S.*" autofocus></label>
      ${adding?'<label>강의 내용<textarea required name="body" placeholder="빈 줄로 문단을 구분하세요."></textarea></label>':''}
      <button class="primary">${action}</button>`;
    form.onsubmit = e => {
      e.preventDefault();
      const data = new FormData(form);
      const title = data.get('title').trim();
      if(adding) {
        const body = data.get('body').trim();
        if(!body) {
          const field = form.elements.body;
          field.setCustomValidity('강의 내용을 입력하세요.');
          field.oninput = () => field.setCustomValidity('');
          return field.reportValidity();
        }
        course().lessons.push({title,sections:[{title,body}]});
        select(state.course,course().lessons.length-1);
      } else {
        state.courses.push({title,lessons:[]});
        select(state.courses.length-1);
      }
      save();
      dialog.close();
    };
  form.querySelector('h2 button').onclick = () => dialog.close();
  dialog.showModal();
}
route();
