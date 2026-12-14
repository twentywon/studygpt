const sources = {
  60403: 'J. W. Spalding, Japan and Around the World, 뉴욕, 1855',
  13051: 'J. M. W. Silver, Sketches of Japanese Manners and Customs, 런던, 1867',
  31030: '「Japan」, De Aarde en haar Volken, 1867',
  62121: 'John L. Stoddard’s Lectures, Vol. III, Japan I, 1897',
  70377: 'Henry Clews, Fifty Years in Wall Street, 1908'
};
function source(id) {
  if (id === 'gifu') {
    return '<a href="https://openstax.org/books/world-history-volume-2/pages/2-3-exchange-in-east-asia" target="_blank" rel="noopener">기후시 역사박물관 · OpenStax, World History 2, §2.3 ↗</a>';
  }
  return `<a href="https://www.gutenberg.org/ebooks/${id}" target="_blank" rel="noopener">${sources[id]} ↗</a>`;
}
function plate(file, title, id, caption) {
  return `<figure><a href="${file}" target="_blank" rel="noopener"><img loading="lazy" src="${file}" alt="${title}"></a>
    <figcaption><b>${title}</b> · ${caption}<br>${source(id)}</figcaption></figure>`;
}

function documentExcerpt(title, passage, translation) {
  return `<figure class="excerpt"><blockquote>${passage}</blockquote>
    <figcaption><b>${title}</b><br>${translation}</figcaption></figure>`;
}
