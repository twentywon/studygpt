const japanTopics = syllabus.flatMap(unit => unit.topics);

function historyLesson(number, {sections, timeline, references, quiz, quizVersion}) {
  const [period, title, question] = japanTopics[number - 1];
  const chapters = sections.map(([heading, text], index) => ({
    title: heading,
    html: (index === 0 && !text.includes('class="focus"') ? `<div class="focus"><b>이 강의의 질문</b>${question}</div>` : '') +
      text.trim().split(/\n\s*\n/).map(block => /^<(figure|h3|div)\b/.test(block)
        ? block
        : `<p>${block.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`).join('')
  }));
  chapters.push({
    title: '연표로 정리하기',
    html: `<ol class="chronicle">${timeline.map(([date, event, explanation]) =>
      `<li><time>${date}</time><b>${event}</b>${explanation}</li>`).join('')}</ol>`
  });
  return {
    id: `japan-${number}`, title, period, sections: chapters, quiz, quizVersion,
    references: `<div class="references"><h2>사료와 참고 문헌</h2><ul>${references.map(item =>
      `<li>${item}</li>`).join('')}</ul></div>`
  };
}

function historyTable(caption, headings, rows) {
  return `<figure><table><thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead>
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
