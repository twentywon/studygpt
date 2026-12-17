// A paraphrase of the provisions, kept distinct from direct quotations.
function instrument(title, context, provisions) {
  const rows = provisions.map(([label, text]) =>
    `<div><dt>${label}</dt><dd>${text}</dd></div>`).join('');
  return `<figure class="instrument"><figcaption><span>주요 내용</span>
    <strong>${title}</strong>${context}</figcaption><dl>${rows}</dl></figure>`;
}

const japanTopics = syllabus.flatMap(unit => unit.topics);

function historyLesson(number, {id, sections, timelineTitle, timeline, references, quiz, quizVersion}) {
  const [period, title] = japanTopics[number - 1];
  const chapters = sections.map(([heading, text]) => ({
    title: heading,
    html: text.trim().split(/\n\s*\n/).map(block => /^<(figure|h3|div|details|p|ol|table|ul|blockquote)\b/.test(block)
        ? block
        : `<p>${block.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`).join('')
  }));
  chapters.push({
    title: '연표 · ' + timelineTitle,
    html: `<ol class="chronicle">${timeline.map(([date, event, explanation]) =>
      `<li><time>${date}</time><b>${event}</b>${explanation}</li>`).join('')}</ol>`
  });
  return {
    id, title, period, sections: chapters, quiz, quizVersion,
    mount: mountChronicle,
    references: `<div class="references"><h2>사료와 참고 문헌</h2><ul>${references.map(item =>
      `<li>${item}</li>`).join('')}</ul></div>`
  };
}

function mountChronicle(article) {
  const list = article.querySelector('.chronicle');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'chronicle-toggle';
  toggle.textContent = '날짜 가리고 복습하기';
  const entries = [...list.querySelectorAll('time')].map(date => {
    const reveal = document.createElement('button');
    reveal.type = 'button';
    const event = date.nextElementSibling.textContent;
    function showDate(visible) {
      reveal.textContent = visible ? date.textContent : '날짜 확인';
      reveal.setAttribute('aria-label', event + ' ' + reveal.textContent);
      reveal.setAttribute('aria-expanded', String(visible));
    }
    reveal.onclick = () => showDate(reveal.getAttribute('aria-expanded') !== 'true');
    return {date, reveal, showDate};
  });
  let reviewing = false;
  toggle.onclick = () => {
    reviewing = !reviewing;
    toggle.textContent = reviewing ? '모든 날짜 보기' : '날짜 가리고 복습하기';
    for (const {date, reveal, showDate} of entries) {
      if (reviewing) {
        showDate(false);
        date.replaceWith(reveal);
      } else {
        reveal.replaceWith(date);
      }
    }
  };
  list.before(toggle);
}

function historyTable(caption, headings, rows, addedContext = false) {
  return `<figure${addedContext ? ' data-context' : ''}><table><thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <figcaption>${caption}</figcaption></figure>`;
}

const archives = {
  ndl: '<a href="https://www.ndl.go.jp/modern/e/" target="_blank" rel="noopener">일본 국립국회도서관, 근대 일본의 역사 전시 ↗</a>',
  jacar: '<a href="https://www.jacar.go.jp/english/" target="_blank" rel="noopener">일본 아시아역사자료센터(JACAR) ↗</a>',
  korean: '<a href="https://db.history.go.kr/" target="_blank" rel="noopener">국사편찬위원회 한국사데이터베이스 ↗</a>',
  yaleChina: '<a href="https://web.library.yale.edu/divinity/nanking" target="_blank" rel="noopener">예일대 도서관 난징대학살 프로젝트 ↗</a>',
  portsmouth: '<a href="https://history.state.gov/milestones/1899-1913/portsmouth-treaty" target="_blank" rel="noopener">미국 국무부 역사실, 포츠머스 조약 ↗</a>',
  washington: '<a href="https://history.state.gov/milestones/1921-1936/naval-conference" target="_blank" rel="noopener">미국 국무부 역사실, 워싱턴 해군 군축회의 ↗</a>',
  naraSurrender: '<a href="https://www.archives.gov/milestone-documents/surrender-of-japan" target="_blank" rel="noopener">미국 국립문서기록관리청, 일본의 항복 문서 ↗</a>'
};
