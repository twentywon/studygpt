// Keep each definition in the lesson. The course index and in-lesson links read that same text.
function termDefinitions(entries) {
  return '<dl class="term-definitions">' + entries.map(([name, meaning, example]) =>
    `<div tabindex="-1"><dt><dfn>${name}</dfn></dt><dd>${meaning}</dd><dd><b>예시</b> ${example}</dd></div>`
  ).join('') + '</dl>';
}

function indexLessonTerms(article) {
  const terms = [...article.querySelectorAll('.term-definitions > div')];
  if (!terms.length) return;
  const index = document.createElement('details');
  index.className = 'term-index';
  index.innerHTML = `<summary>이 강의의 핵심 개념 · ${terms.length}개</summary><div></div>`;
  const links = index.querySelector('div');
  terms.forEach((term, i) => {
    term.id = 'term-' + i;
    const link = document.createElement('button');
    link.type = 'button';
    link.textContent = term.querySelector('dfn').textContent;
    link.onclick = () => focusTerm(term);
    links.append(link);
  });
  article.prepend(index);
}

function focusTerm(term) {
  term.focus({preventScroll: true});
  term.scrollIntoView({block: 'start'});
}

function addCourseGlossary(container, lessons, courseIndex) {
  const glossary = document.createElement('details');
  glossary.className = 'term-glossary';
  const terms = lessons.flatMap((lesson, i) => {
    const template = document.createElement('template');
    template.innerHTML = lesson.sections.map(s => s.html).join('');
    return [...template.content.querySelectorAll('.term-definitions > div')].map((term, j) => ({
      name: term.querySelector('dfn').textContent,
      definition: term.querySelector('dd').textContent,
      number: i + 1,
      href: `#course/${courseIndex}/${i}/term-${j}`
    }));
  });
  if (!terms.length) return;
  glossary.innerHTML = `<summary>핵심 개념 사전 · ${terms.length}개</summary>
    <input type="search" placeholder="용어 또는 정의 검색" aria-label="용어 또는 정의 검색">
    <div class="term-results"></div>`;
  const results = glossary.querySelector('div');
  const search = glossary.querySelector('input');
  const normalize = text => text.toLowerCase().replace(/\s/g, '');
  function filter() {
    const query = normalize(search.value);
    results.replaceChildren();
    terms.filter(t => normalize(t.name + t.definition).includes(query)).forEach(term => {
      const link = document.createElement('a');
      link.href = term.href;
      const name = document.createElement('b');
      name.textContent = term.name + ' · ' + term.number + '강';
      link.append(name, term.definition);
      results.append(link);
    });
    results.scrollTop = 0;
    if (!results.childElementCount) results.textContent = '일치하는 개념이 없습니다.';
  }
  search.oninput = filter;
  glossary.ontoggle = () => { if (glossary.open) filter(); };
  container.after(glossary);
}
