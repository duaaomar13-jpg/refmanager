require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check — always responds immediately
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/references', require('./routes/references'));
app.use('/api/highlights', require('./routes/highlights'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/libraries', require('./routes/libraries'));

// Serve React build in production
const clientBuild = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientBuild));
app.get('*', (req, res) => {
  res.sendFile(path.join(clientBuild, 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3001;

// Start server immediately so healthcheck passes
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Connect DB in background — retries automatically
async function connectWithRetry(retries = 10, delay = 5000) {
  for (let i = 0; i < retries; i++) {
    try {
      await initDB();
      console.log('Database connected and initialized');
      return;
    } catch (err) {
      console.error(`DB connection attempt ${i + 1} failed:`, err.message);
      if (i < retries - 1) await new Promise(r => setTimeout(r, delay));
    }
  }
  console.error('Could not connect to database after all retries');
}

connectWithRetry();
