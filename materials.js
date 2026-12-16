const sources = {
  29798: '데이비드 머리, Japan, 1896년 판',
  56089: "폴 라인시, An American Diplomat in China, 1922",
  31043: "존 듀이·앨리스 칩먼 듀이, Letters from China and Japan, 1920",
  65870: "이노우에 주키치, Home Life in Tokyo, 1910",
  57247: "존 스튜어트 톰슨, China Revolutionized, 1913",
  70710: 'J. 모리스, Makers of Japan, 1906',
  35511: '시드니 굴릭, Working Women of Japan, 1915',
  65253: '어니스트 클레먼트, A Handbook of Modern Japan, 1913년 개정판',
  44475: '마리 스톱스, A Journal from Japan, 1910',
  25258: '레지날드 칸, 「Formosa, de eerste kolonie van Japan」, 1909',
  69300: '이사벨라 버드 비숍, Korea and Her Neighbors, 1898',
  72932: '앵거스 해밀턴, Korea, 1904',
  73071: '조지 T. 래드, In Korea with Marquis Ito, 1908',
  38508: '페테르 바이, Empires and Emperors of Russia, China, Korea, and Japan, 1906',
  57861: '줄리언 스트리트, Mysterious Japan, 1921',
  14613: 'J. W. 로버트슨 스콧, The Foundations of Japan, 1922',
  69698: '미 육군 군사사센터, The War Against Japan, Pictorial Record, 2006년 판',
  613: '대일본제국헌법, 1889년 · 영어 번역본',
  43541: "어니스트 사토, A Diplomat in Japan, 런던, 1921",
  60403: 'J. W. Spalding, Japan and Around the World, 뉴욕, 1855',
  13051: 'J. M. W. Silver, Sketches of Japanese Manners and Customs, 런던, 1867',
  31030: '「Japan」, De Aarde en haar Volken, 1867',
  62121: 'John L. Stoddard’s Lectures, Vol. III, Japan I, 1897',
  70377: 'Henry Clews, Fifty Years in Wall Street, 1908',
  27604: 'Frank Brinkley·기쿠치 다이로쿠, A History of the Japanese People, 1915',
  13368: 'F. A. McKenzie, Korea’s Fight for Freedom, 1920',
  685: 'Manhattan Engineer District, The Atomic Bombings of Hiroshima and Nagasaki, 1946'
};
const openStaxHistory = {
  paris: ["12-1-recovering-from-world-war-i","OpenStax, §12.1"],
  depression: ["12-3-the-great-depression","OpenStax, §12.3"],
  meiji: ['9-1-the-second-industrial-revolution', 'OpenStax, §9.1'],
  ganghwa: ['9-3-colonial-empires', 'OpenStax, §9.3'],
  mandates: ['12-4-old-empires-and-new-colonies', 'OpenStax, §12.4'],
  interwar: ['12-5-resistance-civil-rights-and-democracy', 'OpenStax, §12.5'],
  theater: ['13-2-theaters-of-war', 'OpenStax, §13.2'],
  surrender: ['13-5-out-of-the-ashes', 'OpenStax, §13.5']
};
function source(id) {
  if (id === 'gifu') {
    return '<a href="https://openstax.org/books/world-history-volume-2/pages/2-3-exchange-in-east-asia" target="_blank" rel="noopener">기후시 역사박물관 · OpenStax, World History 2, §2.3 ↗</a>';
  }
  if (Object.hasOwn(openStaxHistory, id)) {
    const [page, label] = openStaxHistory[id];
    return `<a href="https://openstax.org/books/world-history-volume-2/pages/${page}" target="_blank" rel="noopener">${label} ↗</a>`;
  }
  return `<a href="https://www.gutenberg.org/ebooks/${id}" target="_blank" rel="noopener">${sources[id]} ↗</a>`;
}
function plate(file, title, id, caption) {
  return `<figure><a href="${file}" target="_blank" rel="noopener"><img loading="lazy" src="${file}" alt="${title}"></a>
    <figcaption><b>${title}</b> · ${caption}<br>${source(id)}</figcaption></figure>`;
}

function documentExcerpt(title, korean, original = '', commentary = '') {
  const comparison = original ? `<details class="original"><summary>원문 보기</summary><p>${original}</p></details>` : '';
  return `<figure class="excerpt"><blockquote>${korean}</blockquote>${comparison}
    <figcaption><b>${title}</b>${commentary ? '<br>' + commentary : ''}</figcaption></figure>`;
}
