// The authored sections use the same chapter, progress and quiz interface as the other courses.

function economicsLecture(number, sections, graph, references, quiz) {
  const [, title] = economicsSyllabus.flatMap(part => part.topics)[number - 1];
  return {
    id: 'economics-' + number,
    title,
    referenceTitle: '자료와 참고 문헌',
    sections: sections.map(([title, body]) => ({
      title,
      html: body.trim().split(/\n\s*\n/).map(part => {
        const content = part.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        return /^<(figure|table|div|h3|details|dl)\b/.test(content) ? content : '<p>' + content + '</p>';
      }).join('')
    })),
    mount(article) { mountEconomicsChart(article.querySelector('.econ-lab'), graph); },
    references: '<div class="references"><h2>자료와 참고 문헌</h2><ul>' +
      references.map(text => '<li>' + text + '</li>').join('') + '</ul></div>',
    quiz
  };
}

function economicsTable(title, columns, rows) {
  const head = columns.map(c => '<th scope="col">' + c + '</th>').join('');
  const body = rows.map(([name, ...values]) =>
    '<tr><th scope="row">' + name + '</th>' + values.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('');
  return '<table><caption>' + title + '</caption><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
}

function economicsLink(url, title) {
  return '<a href="' + url + '" target="_blank" rel="noopener">' + title + ' ↗</a>';
}

function economicsPhoto(file, title, caption, credit, module, license) {
  const original = economicsLink('https://github.com/openstax/osbooks-principles-economics-bundle/blob/3a278d79f1e64a6b61e064a6902870bd6136b97e/modules/' + module + '/index.cnxml', 'OpenStax 수록본');
  const rights = license === 'PD' ? '퍼블릭 도메인' : economicsLink('https://creativecommons.org/licenses/by/2.0/', 'CC BY 2.0');
  return `<figure><a href="${file}" target="_blank" rel="noopener"><img loading="lazy" src="${file}" alt="${title}"></a>
    <figcaption><b>${title}</b> · ${caption}<br>${credit} · ${rights} · ${original}</figcaption></figure>`;
}

const econNumber = value => Number(value.toFixed(2)).toLocaleString('ko-KR', { maximumFractionDigits: 2 });

// A lab plots one or more economic relationships and marks the chosen operating point.
// The same model supplies the visible graph and the live, text-based calculation.
function mountEconomicsChart(figure, model) {
  const { title, xAxis, yAxis, control, series, explain, marker } = model;
  const [xLabel, xmin, xmax] = xAxis;
  const [yLabel, ymin, ymax] = yAxis;
  const [label, unit, min, max, step, start] = control;
  const x = v => 62 + (v - xmin) / (xmax - xmin) * 500;
  const y = v => 281 - (v - ymin) / (ymax - ymin) * 234;
  const ticks = (lo, hi, count = 4) => Array.from({length: count+1}, (_, i) => lo+(hi-lo)*i/count);
  const xTicks = xAxis[3] || ticks(xmin, xmax);
  const yTicks = yAxis[3] || ticks(ymin, ymax);
  const format = econNumber;
  const line = (x1,y1,x2,y2,cls='grid') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  figure.innerHTML = `<div class="econ-lab-heading"><strong>${title}</strong><button type="button">초기화</button></div>
    <div class="econ-key">${series.map(([name], i) => `<span class="series-${i}">${name}</span>`).join('')}</div>
    <svg viewBox="0 0 600 352" role="img" aria-label="${title}. 가로축 ${xLabel}, 세로축 ${yLabel}">
      <defs><clipPath id="econ-grid"><rect x="61" y="46" width="502" height="236"/></clipPath></defs>
      <text x="12" y="24">${yLabel}</text><text x="566" y="343" text-anchor="end">${xLabel}</text>
      ${yTicks.map(v => line(62,y(v),562,y(v),v===0?'axis':'grid') + `<text x="51" y="${y(v)+6}" text-anchor="end">${format(v)}</text>`).join('')}
      ${line(62,47,62,281,'axis') + line(62,281,562,281,'axis')}
      ${xTicks.map(v => line(x(v),281,x(v),287,'axis') + `<text x="${x(v)}" y="309" text-anchor="middle">${format(v)}</text>`).join('')}
      <g class="plot" clip-path="url(#econ-grid)"></g><g class="points"></g>
    </svg>
    <label for="econ-choice">${label}<b></b></label>
    <input id="econ-choice" type="range" min="${min}" max="${max}" step="${step}" value="${start}">
    <output for="econ-choice" aria-live="polite"></output>`;
  const slider = figure.querySelector('input');
  function update() {
    const param = slider.valueAsNumber;
    const at = marker ? marker(param) : param;
    const value = format(param) + unit;
    slider.setAttribute('aria-valuetext', value);
    figure.querySelector('label b').textContent = value;
    const lines = [], points = [];
    if (at >= xmin && at <= xmax) lines.push(line(x(at),47,x(at),281,'guide'));
    series.forEach(([, formula], i) => {
      const nodes = model.samples || ticks(xmin, xmax, 160);
      const path = nodes.map(a => x(a) + ',' + y(formula(a,param))).join(' ');
      lines.push(`<polyline class="series-${i}" points="${path}"/>`);
      const b = formula(at,param);
      if (at >= xmin && at <= xmax && b >= ymin && b <= ymax) {
        points.push(`<circle class="series-${i}" cx="${x(at)}" cy="${y(b)}" r="7"/>`);
      }
    });
    figure.querySelector('.plot').innerHTML = lines.join('');
    figure.querySelector('.points').innerHTML = points.join('');
    figure.querySelector('output').textContent = explain(param, format);
  }
  slider.addEventListener('input', update);
  figure.querySelector('button').addEventListener('click', () => { slider.value = start; update(); });
  update();
}

function economicsFigure(file, title, caption, chapter, module) {
  const edition = 'https://github.com/openstax/osbooks-principles-economics-bundle/blob/020e54dbecb376f27b37c3498f9347a45961c11a/';
  const source = economicsLink(edition + 'modules/' + module + '/index.cnxml', 'OpenStax, Principles of Economics 3e §' + chapter);
  const license = economicsLink('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
  return `<figure><a href="${file}" target="_blank" rel="noopener"><img loading="lazy" src="${file}" alt="${title}"></a>
    <figcaption><b>${title}</b> · ${caption}<br>${source} · Rice University · ${license}</figcaption></figure>`;
}

// Keep each definition in the lesson. The course index and in-lesson links read that same text.
function economicsDefinitions(entries) {
  return '<dl class="econ-definitions">' + entries.map(([name, meaning, example]) =>
    `<div tabindex="-1"><dt><dfn>${name}</dfn></dt><dd>${meaning}</dd><dd><b>예시</b> ${example}</dd></div>`
  ).join('') + '</dl>';
}

function indexEconomicsLesson(article) {
  const terms = [...article.querySelectorAll('.econ-definitions > div')];
  if (!terms.length) return;
  const index = document.createElement('details');
  index.className = 'econ-index';
  index.innerHTML = `<summary>이 강의의 핵심 개념 · ${terms.length}개</summary><div></div>`;
  const links = index.querySelector('div');
  terms.forEach((term, i) => {
    term.id = 'term-' + i;
    const link = document.createElement('button');
    link.type = 'button';
    link.textContent = term.querySelector('dfn').textContent;
    link.onclick = () => focusEconomicsTerm(term);
    links.append(link);
  });
  article.prepend(index);
}

function focusEconomicsTerm(term) {
  term.focus({preventScroll: true});
  term.scrollIntoView({block: 'start'});
}

function economicsGlossary(container, lessons, courseIndex) {
  const glossary = document.createElement('details');
  glossary.className = 'econ-glossary';
  const terms = lessons.flatMap((lesson, i) => {
    const template = document.createElement('template');
    template.innerHTML = lesson.sections.map(s => s.html).join('');
    return [...template.content.querySelectorAll('.econ-definitions > div')].map((term, j) => ({
      name: term.querySelector('dfn').textContent,
      definition: term.querySelector('dd').textContent,
      number: i + 1,
      href: `#course/${courseIndex}/${i}/term-${j}`
    }));
  });
  glossary.innerHTML = `<summary>경제학 개념 사전 · ${terms.length}개</summary>
    <input type="search" placeholder="용어 또는 정의 검색" aria-label="경제학 용어 또는 정의 검색">
    <div class="econ-results"></div>`;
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

function economicsReading(chapter, module, excerpt) {
  const source = economicsLink('https://github.com/openstax/osbooks-principles-economics-bundle/blob/020e54dbecb376f27b37c3498f9347a45961c11a/modules/' + module + '/index.cnxml', '원문 출처');
  return `<details class="source-reading"><summary>OpenStax §${chapter} 영어 원문 읽기</summary>
    <p lang="en">${excerpt}</p><p>OpenStax, Principles of Economics 3e · Rice University · ${source} · ${economicsLink('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}</p></details>`;
}
