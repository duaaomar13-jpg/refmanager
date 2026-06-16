function parseAuthors(authorsStr) {
  if (!authorsStr) return [];
  return authorsStr.split(';').map(a => a.trim()).filter(Boolean);
}

function lastFirst(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initials = parts.slice(0, -1).map(p => p[0].toUpperCase() + '.').join(' ');
  return `${last}, ${initials}`;
}

function firstLast(name) {
  return name.trim();
}

function apaAuthorList(authors) {
  if (!authors.length) return '';
  const formatted = authors.map(a => lastFirst(a));
  if (formatted.length === 1) return formatted[0];
  if (formatted.length <= 20) return formatted.slice(0, -1).join(', ') + ', & ' + formatted[formatted.length - 1];
  return formatted.slice(0, 19).join(', ') + ', . . . ' + formatted[formatted.length - 1];
}

function harvardAuthorList(authors) {
  if (!authors.length) return '';
  const formatted = authors.map(a => lastFirst(a));
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return formatted.join(' and ');
  if (formatted.length === 3) return formatted.slice(0, -1).join(', ') + ' and ' + formatted[2];
  return formatted[0] + ' et al.';
}

function mlaAuthorList(authors) {
  if (!authors.length) return '';
  if (authors.length === 1) return lastFirst(authors[0]);
  if (authors.length === 2) return lastFirst(authors[0]) + ', and ' + firstLast(authors[1]);
  return lastFirst(authors[0]) + ', et al.';
}

function ieeeAuthorList(authors) {
  if (!authors.length) return '';
  return authors.map(a => {
    const parts = a.trim().split(/\s+/);
    const last = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map(p => p[0].toUpperCase() + '.').join(' ');
    return initials ? `${initials} ${last}` : last;
  }).join(', ');
}

function formatCitation(ref, style) {
  const authors = parseAuthors(ref.authors);
  const year = ref.year || 'n.d.';
  const title = ref.title || 'Untitled';
  const journal = ref.journal || '';
  const vol = ref.volume || '';
  const iss = ref.issue || '';
  const pages = ref.pages || '';
  const doi = ref.doi ? `https://doi.org/${ref.doi}` : '';
  const publisher = ref.publisher || '';

  let reference = '';
  let integral = '';
  let nonIntegral = '';

  if (style === 'APA7') {
    const authorStr = apaAuthorList(authors);
    const authorLastOnly = authors.length ? authors[0].trim().split(/\s+/).slice(-1)[0] : 'Author';
    const etAl = authors.length > 2 ? ' et al.' : '';
    const coAuthor = authors.length === 2 ? ` & ${authors[1].trim().split(/\s+/).slice(-1)[0]}` : '';
    const inTextAuthor = authors.length === 1 ? authorLastOnly : authors.length === 2 ? `${authorLastOnly}${coAuthor}` : `${authorLastOnly}${etAl}`;

    let ref_str = `${authorStr} (${year}). ${title}.`;
    if (journal) {
      ref_str += ` *${journal}*`;
      if (vol) ref_str += `, *${vol}*`;
      if (iss) ref_str += `(${iss})`;
      if (pages) ref_str += `, ${pages}`;
      ref_str += '.';
    } else if (publisher) {
      ref_str += ` ${publisher}.`;
    }
    if (doi) ref_str += ` ${doi}`;
    reference = ref_str;
    integral = `${inTextAuthor} (${year})`;
    nonIntegral = `(${inTextAuthor}, ${year})`;
  }

  else if (style === 'Harvard') {
    const authorStr = harvardAuthorList(authors);
    const authorLastOnly = authors.length ? authors[0].trim().split(/\s+/).slice(-1)[0] : 'Author';
    const etAl = authors.length > 3 ? ' et al.' : '';
    const coAuthors = authors.length === 2 ? ` and ${authors[1].trim().split(/\s+/).slice(-1)[0]}` : authors.length === 3 ? `, ${authors[1].trim().split(/\s+/).slice(-1)[0]} and ${authors[2].trim().split(/\s+/).slice(-1)[0]}` : '';
    const inTextAuthor = authors.length === 1 ? authorLastOnly : authors.length <= 3 ? `${authorLastOnly}${coAuthors}` : `${authorLastOnly}${etAl}`;

    let ref_str = `${authorStr} (${year}) '${title}'`;
    if (journal) {
      ref_str += `, *${journal}*`;
      if (vol) ref_str += `, vol. ${vol}`;
      if (iss) ref_str += `, no. ${iss}`;
      if (pages) ref_str += `, pp. ${pages}`;
    } else if (publisher) {
      ref_str += `. ${publisher}`;
    }
    ref_str += '.';
    if (doi) ref_str += ` Available at: ${doi}`;
    reference = ref_str;
    integral = `${inTextAuthor} (${year})`;
    nonIntegral = `(${inTextAuthor}, ${year})`;
  }

  else if (style === 'MLA9') {
    const authorStr = mlaAuthorList(authors);
    const authorLastOnly = authors.length ? authors[0].trim().split(/\s+/).slice(-1)[0] : 'Author';
    const etAl = authors.length > 2 ? ' et al.' : '';
    const inTextAuthor = authors.length === 1 ? authorLastOnly : authors.length === 2 ? `${authorLastOnly} and ${authors[1].trim().split(/\s+/).slice(-1)[0]}` : `${authorLastOnly}${etAl}`;

    let ref_str = `${authorStr}. "${title}."`;
    if (journal) {
      ref_str += ` *${journal}*`;
      if (vol) ref_str += `, vol. ${vol}`;
      if (iss) ref_str += `, no. ${iss}`;
      ref_str += `, ${year}`;
      if (pages) ref_str += `, pp. ${pages}`;
    } else if (publisher) {
      ref_str += ` ${publisher}, ${year}`;
    }
    ref_str += '.';
    if (doi) ref_str += ` DOI: ${doi}`;
    reference = ref_str;
    integral = `${inTextAuthor}`;
    nonIntegral = `(${inTextAuthor}${pages ? ' ' + pages : ''})`;
  }

  else if (style === 'IEEE') {
    const authorStr = ieeeAuthorList(authors);
    let ref_str = `${authorStr}, "${title},"`;
    if (journal) {
      ref_str += ` *${journal}*`;
      if (vol) ref_str += `, vol. ${vol}`;
      if (iss) ref_str += `, no. ${iss}`;
      if (pages) ref_str += `, pp. ${pages}`;
      if (year) ref_str += `, ${year}`;
    } else if (publisher) {
      ref_str += ` ${publisher}, ${year}`;
    }
    ref_str += '.';
    if (doi) ref_str += ` doi: ${ref.doi}`;
    reference = ref_str;
    integral = `[n]`;
    nonIntegral = `[n]`;
  }

  return { reference, integral, nonIntegral };
}

module.exports = { formatCitation };
