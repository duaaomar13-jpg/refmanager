const pdfParse = require('pdf-parse');

async function extractPDFMetadata(buffer) {
  try {
    const data = await pdfParse(buffer, { max: 1 });
    const info = data.info || {};

    let title = info.Title || '';
    let authors = info.Author || '';
    let year = null;

    if (info.CreationDate) {
      const match = info.CreationDate.match(/(\d{4})/);
      if (match) year = parseInt(match[1]);
    }
    if (!year && info.ModDate) {
      const match = info.ModDate.match(/(\d{4})/);
      if (match) year = parseInt(match[1]);
    }

    // Try extracting from first page text if metadata is sparse
    if (!title && data.text) {
      const lines = data.text.split('\n').map(l => l.trim()).filter(l => l.length > 5 && l.length < 200);
      if (lines.length > 0) title = lines[0];
    }

    // Extract DOI from text
    let doi = null;
    if (data.text) {
      const doiMatch = data.text.match(/\b(10\.\d{4,}(?:\.\d+)*\/\S+)/i);
      if (doiMatch) doi = doiMatch[1].replace(/[.,;)\]]+$/, '');
    }

    return {
      title: title.trim() || null,
      authors: authors.trim() || null,
      year: year || null,
      doi: doi || null,
      numPages: data.numpages || null,
    };
  } catch (err) {
    console.error('PDF parse error:', err.message);
    return { title: null, authors: null, year: null, doi: null, numPages: null };
  }
}

module.exports = { extractPDFMetadata };
