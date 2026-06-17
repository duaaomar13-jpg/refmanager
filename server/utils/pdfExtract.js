const pdfParse = require('pdf-parse');

async function extractPDFMetadata(buffer) {
  try {
    const data = await pdfParse(buffer, { max: 3 });
    const info = data.info || {};
    const text = data.text || '';
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);

    // --- Title ---
    let title = info.Title || '';
    if (!title || title.length < 5) {
      // First substantial line that isn't a URL/DOI/number
      for (const line of lines.slice(0, 20)) {
        if (line.length > 10 && line.length < 200 &&
            !/^https?:\/\/|^doi:|^10\.\d{4}|^\d+$|^page\s/i.test(line) &&
            !/copyright|journal|volume|issue|received|accepted|published/i.test(line)) {
          title = line; break;
        }
      }
    }

    // --- Authors ---
    let authors = info.Author || '';
    if (!authors || authors.length < 3) {
      // Look for author-like lines: "FirstName LastName" patterns, possibly with commas
      const authorPatterns = [
        /^([A-Z][a-z]+ [A-Z][a-z]+(?:,\s*[A-Z][a-z]+ [A-Z][a-z]+)*)/,
        /^([A-Z]\.\s*[A-Z][a-z]+(?:,\s*[A-Z]\.\s*[A-Z][a-z]+)*)/,
      ];
      for (const line of lines.slice(0, 30)) {
        for (const pat of authorPatterns) {
          const m = line.match(pat);
          if (m && m[1].length > 4 && m[1].length < 200) {
            authors = m[1]; break;
          }
        }
        if (authors) break;
      }
    }
    // Normalize author separators to semicolons
    if (authors) {
      authors = authors.replace(/\s+and\s+/gi, '; ').replace(/,\s+(?=[A-Z])/g, '; ');
    }

    // --- Year ---
    let year = null;
    // Try PDF metadata dates first
    for (const dateField of [info.CreationDate, info.ModDate]) {
      if (dateField) {
        const m = dateField.match(/(\d{4})/);
        if (m && parseInt(m[1]) > 1900 && parseInt(m[1]) <= new Date().getFullYear()) {
          year = parseInt(m[1]); break;
        }
      }
    }
    // Try text — look for (YYYY) or ,\s*YYYY
    if (!year) {
      const yearMatch = text.match(/[\(\,]\s*(19[5-9]\d|20[0-2]\d)\s*[\)\,\.]/);
      if (yearMatch) year = parseInt(yearMatch[1]);
    }
    if (!year) {
      const yearMatch = text.match(/\b(19[5-9]\d|20[0-2]\d)\b/);
      if (yearMatch) year = parseInt(yearMatch[1]);
    }

    // --- DOI ---
    let doi = null;
    const doiMatch = text.match(/\b(10\.\d{4,}(?:\.\d+)*\/[^\s,\])\}]+)/i);
    if (doiMatch) doi = doiMatch[1].replace(/[.,;)\]]+$/, '');

    // --- Journal ---
    let journal = null;
    const journalPatterns = [
      /(?:journal of|proceedings of|transactions on|advances in)\s+([^\n,\.]{5,60})/i,
      /published in[:\s]+([^\n,\.]{5,60})/i,
    ];
    for (const pat of journalPatterns) {
      const m = text.match(pat);
      if (m) { journal = m[1].trim(); break; }
    }

    return {
      title: title.trim() || null,
      authors: authors.trim() || null,
      year: year || null,
      doi: doi || null,
      journal: journal || null,
      numPages: data.numpages || null,
    };
  } catch (err) {
    console.error('PDF parse error:', err.message);
    return { title: null, authors: null, year: null, doi: null, journal: null, numPages: null };
  }
}

module.exports = { extractPDFMetadata };
