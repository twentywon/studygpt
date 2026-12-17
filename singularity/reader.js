// Each unit publishes its syllabus entries and lessons together, in reading order.
const singularity = (() => {
  const units = [], lessons = [], models = {};
  const coverSource = 'https://github.com/openstax/osbooks-foundations-information-systems/blob/057882c68a7867af80c42e86937d3a2454bfd86a/modules/m00012/index.cnxml';
  const overview = `<div class="future-intro"><strong>AI의 자기개선부터 사회 변화까지, 기술적 특이점의 조건과 전망</strong>
    <p>6부에 걸쳐 연구실에서 확인된 성과와 현장에서 쓰이는 기술을 살펴보고, 미래를 가르는 조건을 직접 바꿔 봅니다. 각 강의는 자료 읽기, 비교 실습, 사례 분석, 토론과 퀴즈를 포함해 약 45~50분입니다.</p>
    <small>2026년 12월 편집 · 관측 시점은 자료별로 표기했습니다. 실습에 쓰는 가정과 실제 관측값은 구분해서 표시합니다.</small></div>`;
  const link = ([title, url]) => `<a target="_blank" rel="noopener" href="${url}">${title} ↗</a>`;
  const prose = text => text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const format = value => value.toLocaleString('ko-KR',{maximumFractionDigits: 3});
  const minutes = {source:5, lab:8, debate:6, quiz:5};
  const practiceMinutes = Object.values(minutes).reduce((a,b)=>a+b,0);
  const schedule = `자료 읽기 ${minutes.source}분 · 비교 실습 ${minutes.lab}분 · 사례 토론 ${minutes.debate}분`;

  // Public ARC-AGI-2 training example 6150a2bd, flattened in row order.
  const pairs = [['552100000','000001255'],['338370500','005073833'],['635680400','004086536']];
  function grid(digits) {
    return '<span class="arc-grid">'+[...digits].map(n=>`<span class="arc-${n}">${n}</span>`).join('')+'</span>';
  }

  function puzzle() {
    const examples = pairs.slice(0,2).map(([a,b],i)=>`<div class="arc-example"><b>예시 ${i+1}</b>${grid(a)}<span>→</span>${grid(b)}</div>`).join('');
    const blanks = Array.from({length:9},(_,i)=>`<input type="text" inputmode="numeric" maxlength="1" pattern="[0-9]" aria-label="${Math.floor(i/3)+1}행 ${i%3+1}열" required>`).join('');
    return `<figure class="arc-task">${examples}<form><div class="arc-example"><b>문제</b>${grid(pairs[2][0])}<span>→</span><span class="arc-grid">${blanks}</span></div>
      <div class="future-actions"><button type="submit">규칙 확인</button><button type="reset">비우기</button></div>
      <output aria-live="polite"></output></form><figcaption>ARC Prize · ARC-AGI-2 · 6150a2bd 공개 연습 문제의 색상 값을 숫자로 표시했습니다.</figcaption></figure>`;
  }

  function mountPuzzle(form) {
    const fields = [...form.querySelectorAll('input')];
    const output = form.querySelector('output');
    fields.forEach((field,i)=>field.oninput=()=>{
      field.value=field.value.replace(/[^0-9]/g,'');
      output.textContent='';
      if(field.value && fields[i+1]) fields[i+1].focus();
    });
    form.onsubmit = event => {
      event.preventDefault();
      const count = fields.filter((el,i)=>el.value===pairs[2][1][i]).length;
      output.textContent = count===9 ? '아홉 칸이 모두 맞습니다. 두 모서리가 어디로 이동했는지 설명해 보세요.' :
        '9칸 중 '+count+'칸이 맞습니다. 예시 1에서 맨 위 행이 어느 행으로 갔는지 확인하세요.';
    };
    form.onreset=()=>{output.textContent='';fields[0].focus();};
  }

  function block(item) {
    if (typeof item === 'string') return '<p>' + prose(item) + '</p>';
    const [kind, title, ...data] = item;
    switch (kind) {
      case 'puzzle': return puzzle();
      case 'heading': return '<h3>' + title + '</h3>';
      case 'quote': return documentExcerpt(title, prose(data[0]), data[1]);
      case 'photo': {
        const [file, caption, credit, url, rights, licenseUrl] = data;
        return `<figure class="future-photo"><a href="${file}" target="_blank" rel="noopener"><img loading="lazy" src="${file}" alt="${title}"></a>
          <figcaption><b>${title}</b> · ${caption}<br>${credit} · ${licenseUrl ? link([rights,licenseUrl]) : rights} · ${link(['OpenStax 수록본',url])}</figcaption></figure>`;
      }
      case 'table': {
        const [columns, ...rows] = data;
        return `<table class="future-data"><caption>${title}</caption><thead><tr>${columns.map(c=>'<th scope="col">'+c+'</th>').join('')}</tr></thead>
          <tbody>${rows.map(([name,...values])=>'<tr><th scope="row">'+name+'</th>'+values.map(v=>'<td>'+prose(v)+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
      }
      case 'lab': return '<figure class="future-lab"></figure>';
      case 'source':
      case 'debate':
      case 'labQuestion': {
        const label = {source:'자료 읽기', debate:'사례 토론', labQuestion:'비교 실습'}[kind];
        const duration = minutes[kind === 'labQuestion' ? 'lab' : kind];
        return `<div class="future-task"><b>${label} · ${duration}분</b><p>${prose(title)}</p>
          <details><summary>${kind === 'debate' ? '논증 예시와 반론' : '풀이와 해석'}</summary><p>${prose(data[0])}</p></details></div>`;
      }
    }
  }

  function mountLab(node, model) {
    const {title, controls, calculate, names, unit, baseline, basis} = model;
    node.innerHTML = `<figcaption><b>${title}</b><span>${basis || '가정에 따른 계산'}</span></figcaption>
      <div class="future-bars"></div>
      ${controls.map(([name,suffix,min,max,step,start],i) => `<label for="scale${i}">${name} <strong></strong></label>
      <input type="range" id="scale${i}" min="${min}" max="${max}" step="${step}" value="${start}">`).join('')}
      <output aria-live="polite"></output>
      <div class="future-actions"><button type="button">현재 값과 비교</button><button type="button">초기화</button></div>
      <div class="future-snapshot" aria-live="polite"></div>`;
    const inputs = [...node.querySelectorAll('input')];
    const snapshot = node.querySelector('.future-snapshot');
    const [compare, reset] = node.querySelectorAll('button');
    let previous;
    function update() {
      const values = inputs.map(el=>el.valueAsNumber);
      const [results, text] = calculate(...values);
      const max = Math.max(1, baseline || 0, ...results, ...(previous?.results || []));
      const scale = n => 100 * n / max;
      inputs.forEach((el,i)=>{
        const display = format(values[i]) + controls[i][1];
        el.previousElementSibling.querySelector('strong').textContent = display;
        el.setAttribute('aria-valuetext', display);
      });
      node.querySelector('.future-bars').innerHTML = results.map((v,i) => {
        const old = previous?.results[i];
        const delta = old === undefined ? 0 : v-old;
        return `<div><span>${names[i]}</span><b>${format(v)}${unit}</b>
          <div class="future-track" aria-hidden="true"><i style="width:${scale(v)}%"></i>${previous ? `<em style="left:${scale(old)}%"></em>` : ''}</div>
          ${previous ? `<small>기준 ${format(old)}${unit} · 차이 ${delta>0?'+':''}${format(delta)}${unit==='%'?'%p':unit}</small>` : ''}</div>`;
      }).join('');
      node.querySelector('output').textContent = text;
      return {values,results};
    }
    inputs.forEach(el=>el.oninput=update);
    compare.onclick = () => {
      previous = update();
      snapshot.textContent = '비교 기준　' + controls.map(([name,suffix],i)=>name+' '+format(previous.values[i])+suffix).join(' · ') + '　이제 슬라이더를 움직여 차이를 확인하세요.';
      compare.textContent = '비교 기준 바꾸기';
      update();
    };
    reset.onclick = () => {
      inputs.forEach(el=>el.value=el.defaultValue);
      previous = undefined;
      snapshot.textContent = '';
      compare.textContent = '현재 값과 비교';
      update();
    };
    update();
  }

  function unit(title, chapters) {
    const topics = [];
    for (const {number, title, summary, finding, sections, sources, quiz} of chapters) {
      const model = models[number];
      topics.push(['', title, summary]);
      const body = sections.map(([title,...items])=>({title,html:items.map(block).join('')}));
      body[0].html = `<div class="focus future-finding"><b>연구와 현장</b>${prose(finding)}<small>${link(sources[0])}</small></div>` + body[0].html;
      body[0].html += `<p class="future-plan">${schedule}</p>`;
      lessons.push({
        id:'singularity-'+number, title, sections:body, quiz,
        practiceMinutes,
        mount(article) {
          const analysis = this.sections.find(section => section.minutes);
          const plan = article.querySelector('.future-plan');
          if (analysis) plan.append(` · 심화 사례 ${analysis.minutes}분`);
          plan.append(` · 퀴즈 ${minutes.quiz}분`);
          mountLab(article.querySelector('.future-lab'),model);
          const puzzleForm = article.querySelector('.arc-task form');
          if (puzzleForm) mountPuzzle(puzzleForm);
        },
        referenceTitle:'자료와 참고 문헌',
        references:'<div class="references"><h2>자료와 참고 문헌</h2><ul>'+sources.map(src=>'<li>'+link(src)+'</li>').join('')+'</ul></div>'
      });
    }
    units.push({title,topics});
  }
  return {units, lessons, unit, models, overview, coverSource, format};
})();
