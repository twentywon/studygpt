function lessonProgress(item) {
  return item.done ? 100 : (item.study?.percent ?? 0);
}

function courseProgress(c) {
  const total = totalLessons(c);
  if (!total) return 0;
  const sum = c.lessons.reduce((value, item) => value + lessonProgress(item), 0);
  if (sum === 0 || sum === total * 100) return sum / total;
  return Math.max(0.1, Math.min(99.9, Math.round(sum * 10 / total) / 10));
}

function lastStudied(items) {
  let latest = null;
  for (const item of items) {
    if ((item.study?.visited ?? 0) > (latest?.study?.visited ?? 0)) latest = item;
  }
  return latest;
}

function continueLesson(c) {
  const last = lastStudied(c.lessons);
  if (last && (!last.done || last.study.inQuiz)) return last;
  // Finishing a lecture advances to the next unfinished one, wrapping once.
  const start = c.lessons.indexOf(last) + 1;
  return c.lessons.find((item, index) => index >= start && !item.done)
    ?? c.lessons.find(item => !item.done) ?? last ?? c.lessons[0];
}

// Anchor the reading line to a block, so a new font size or screen width
// can change everything above it without losing the paragraph being read.
function readingLine() {
  return document.body.classList.contains('reader') ? $('header').offsetHeight + 16 : 16;
}

function scrollFraction() {
  const range = document.documentElement.scrollHeight - innerHeight;
  return range <= 0 ? 0 : Math.max(0, Math.min(1, scrollY / range));
}

// Include the space after a paragraph in its interval. An offset in a
// paragraph margin then stays between the same two blocks on a narrow screen.
function blockBounds(section, block) {
  const anchor = section.children[block] ?? section;
  const top = anchor.getBoundingClientRect().top;
  const next = section.children[block + 1];
  const bottom = next?.getBoundingClientRect().top ?? section.getBoundingClientRect().bottom;
  return {top, height:Math.max(1, bottom - top)};
}

function readingPoint(article) {
  const ratio = scrollFraction();
  if (ratio === 0 || ratio === 1) return {ratio};
  const line = readingLine();
  const above = el => el.getBoundingClientRect().top <= line;
  const part = [...article.children].findLastIndex(above);
  if (part < 0) return {ratio, top:scrollY};
  const section = article.children[part];
  const block = [...section.children].findLastIndex(above);
  const {top, height} = blockBounds(section, block);
  return {ratio, part, block, offset:(line - top) / height, edition:2};
}

// Saved positions from the shorter edition count only the original blocks.
function expandedPoint(article, point) {
  if (!point || point.edition || point.part === undefined) return point;
  const sections = [...article.children];
  const section = sections.filter(el => !el.classList.contains('workshop'))[point.part];
  if (!section) return {ratio:point.ratio};
  const blocks = [...section.children];
  const anchor = blocks.filter(el => !el.hasAttribute('data-context'))[point.block];
  // The preview of the next lecture now follows the case discussion.
  const target = anchor ?? (point.block >= 0 && article.querySelector('.next-topic'));
  if (!target) return {...point, part:sections.indexOf(section), edition:2};
  return {...point, part:sections.indexOf(target.parentElement),
    block:[...target.parentElement.children].indexOf(target), edition:2};
}

function goToPoint(article, point) {
  const section = article.children[point?.part];
  const rect = section && blockBounds(section, point.block);
  const y = rect
    ? scrollY + rect.top + point.offset * rect.height - readingLine()
    : point?.top ?? (point?.ratio ?? 0) * (document.documentElement.scrollHeight - innerHeight);
  window.scrollTo(0, Math.max(0, y));
}

// One session lives only as long as the current article and tab.
function trackReading(article, item, inQuiz) {
  const study = item.study ??= {};
  const view = inQuiz ? 'quiz' : 'body';
  let point = item.done && !inQuiz && study.body?.ratio === 1 ? null : expandedPoint(article, study[view]);
  study.visited = Date.now();
  study.inQuiz = inQuiz;

  const details = [...article.querySelectorAll('details')];
  if (!inQuiz) {
    for (const i of study.expanded ?? []) {
      if (details[i]) details[i].open = true;
    }
  }

  // A deep link may skip lazy images above the saved paragraph.
  if (point?.ratio) {
    for (const img of article.querySelectorAll('img')) img.loading = 'eager';
  }

  let timer, lastY, width, dirty = false;
  function align() {
    goToPoint(article, point);
    lastY = scrollY;
    width = article.clientWidth;
  }

  function record() {
    if (scrollY === lastY || article.clientWidth !== width) return;
    lastY = scrollY;
    point = readingPoint(article);
    study[view] = point;
    dirty = true;
    if (inQuiz || !point.ratio) return;

    // Reviewing earlier material only moves the return point. Reserve 100%
    // for the existing completion control.
    const percent = Math.min(99, Math.max(1, Math.round(100 * point.ratio)));
    if (percent > (study.percent ?? 0)) {
      study.percent = percent;
      refreshProgress();
    }
  }

  function checkpoint() {
    clearTimeout(timer);
    timer = null;
    record();
    if (!dirty) return;
    dirty = false;
    study.visited = Date.now();
    save();
  }

  function toggleDetails() {
    study.expanded = details.flatMap((el,i) => el.open ? [i] : []);
    dirty = true;
    checkpoint();
  }

  function moved() {
    if (scrollY === lastY) return;
    record();
    if (!timer) timer = setTimeout(checkpoint, 300);
  }

  // Restore synchronously, then keep the same block under the reading line
  // as fonts, images, and changes to the viewport reflow the page.
  align();
  const observer = new ResizeObserver(align);
  observer.observe($('main'));
  window.addEventListener('scroll', moved, {passive:true});
  article.addEventListener('toggle', toggleDetails, true);
  save();
  return {
    checkpoint,
    stop() {
      observer.disconnect();
      window.removeEventListener('scroll', moved);
      article.removeEventListener('toggle', toggleDetails, true);
      checkpoint();
    }
  };
}
