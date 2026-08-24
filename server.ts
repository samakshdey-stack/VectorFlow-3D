import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { explainMathExpression } from './src/server/aiService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// API Endpoint for AI Mathematical Analyst
app.post('/api/explain-math', async (req, res) => {
  try {
    const result = await explainMathExpression(req.body);
    res.json(result);
  } catch (error: any) {
    console.error('Error in /api/explain-math:', error);
    res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// Serve static assets in production
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
