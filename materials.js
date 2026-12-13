const sources = {
  60403: 'J. W. Spalding, Japan and Around the World, 뉴욕, 1855',
  13051: 'J. M. W. Silver, Sketches of Japanese Manners and Customs, 런던, 1867',
  31030: '「Japan」, De Aarde en haar Volken, 1867'
};
function source(id) {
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
