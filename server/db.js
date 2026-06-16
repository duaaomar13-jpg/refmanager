const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS references_table (
      id SERIAL PRIMARY KEY,
      title TEXT,
      authors TEXT,
      year INTEGER,
      journal TEXT,
      volume TEXT,
      issue TEXT,
      pages TEXT,
      doi TEXT,
      url TEXT,
      publisher TEXT,
      tags TEXT[] DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS pdfs (
      id SERIAL PRIMARY KEY,
      reference_id INTEGER REFERENCES references_table(id) ON DELETE CASCADE,
      filename TEXT,
      data BYTEA,
      size INTEGER,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS highlights (
      id SERIAL PRIMARY KEY,
      reference_id INTEGER REFERENCES references_table(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      page_number INTEGER NOT NULL,
      position_data JSONB,
      color TEXT DEFAULT '#fef08a',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notes (
      id SERIAL PRIMARY KEY,
      reference_id INTEGER REFERENCES references_table(id) ON DELETE CASCADE,
      highlight_id INTEGER REFERENCES highlights(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS libraries (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS library_references (
      library_id INTEGER REFERENCES libraries(id) ON DELETE CASCADE,
      reference_id INTEGER REFERENCES references_table(id) ON DELETE CASCADE,
      PRIMARY KEY (library_id, reference_id)
    );
  `);
  console.log('Database initialized');
}

module.exports = { pool, initDB };
