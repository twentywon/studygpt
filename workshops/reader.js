// Cases use the same IDs as the published lectures, independent of their list order.
const workshops = new Map();

function workshopSection(example) {
  const prose = text => text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const paragraphs = lines => lines.map(line => '<p>' + prose(line) + '</p>').join('');
  const {title, introduction, table, explanation, tasks} = example;
  const minutes = tasks.reduce((sum, task) => sum + task.minutes, 0);
  const cells = row => row.map((cell, i) => i
    ? '<td>' + prose(cell) + '</td>'
    : '<th scope="row">' + cell + '</th>').join('');
  const exhibit = !table ? '' : `<table>
    <caption>${table.caption}</caption>
    <thead><tr>${table.headings.map(name=>'<th scope="col">'+name+'</th>').join('')}</tr></thead>
    <tbody>${table.rows.map(row => '<tr>'+cells(row)+'</tr>').join('')}</tbody>
  </table>`;
  const exercises = tasks.map(({label, minutes, prompt, answer, unit, solution}, i) => `
    <div class="case-task">
      <b>${label}</b><span class="case-time">${minutes}분</span>
      <p>${prose(prompt)}</p>
      ${answer === undefined ? '' : `<form data-check="${i}">
        <label><input type="text" inputmode="decimal" aria-label="${label} 정답" required maxlength="20" autocomplete="off" placeholder="숫자 입력">${unit}</label>
        <button type="submit">답 확인</button>
        <output aria-live="polite"></output>
      </form>`}
      <details><summary>${answer === undefined ? '해석 예시' : '계산 과정과 해석'}</summary><p>${prose(solution)}</p></details>
    </div>`).join('');
  return {title, minutes, html:paragraphs(introduction) + exhibit + paragraphs(explanation) + exercises};
}

function mountWorkshop(article, item) {
  const example = workshops.get(item.id);
  if (!example) return;
  const next = article.querySelector('.next-topic');
  if (next) article.querySelector('.workshop').append(next);
  for (const form of article.querySelectorAll('form[data-check]')) {
    const index = form.dataset.check;
    const {answer} = example.tasks[index];
    const input = form.querySelector('input');
    const feedback = form.querySelector('output');
    function check() {
      const value = input.value.trim().replaceAll('−', '-');
      if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)) {
        feedback.textContent = '단위를 제외한 숫자를 입력하세요.';
        return;
      }
      const result = Number(value.replaceAll(',', ''));
      feedback.textContent = result === answer ? '맞았습니다. 풀이와 비교해 보세요.' : '다시 계산해 보세요. 아래에서 풀이를 확인할 수 있습니다.';
      const answers = item.study.calculations ??= {};
      answers[index] = result;
    }
    const previous = item.study?.calculations?.[index];
    if (previous !== undefined) {
      input.value = previous;
      check();
    }
    input.oninput = () => { feedback.textContent = ''; };
    form.onsubmit = event => {
      event.preventDefault();
      check();
      save();
    };
  }
}
