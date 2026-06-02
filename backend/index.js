const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./db');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Routes will go here
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Archery API is running' });
});

// 1. Get all archers
app.get('/api/archers', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.*, c.ClassName, r.RoundName 
      FROM archer a
      LEFT JOIN class_lookup c ON a.ClassID = c.ClassID
      LEFT JOIN roundlookup r ON a.RoundID = r.RoundID
      ORDER BY a.ArcherName ASC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching archers:', error);
    res.status(500).json({ error: 'Failed to fetch archers' });
  }
});

// 2. Get match/score history for a specific archer
app.get('/api/archers/:id/matches', async (req, res) => {
  try {
    const archerId = req.params.id;
    const [rows] = await db.query(`
      SELECT m.MatchID, m.Date, m.Equipment, m.TotalScore,
             c.CompetitionName, r.RoundName
      FROM matchrecord m
      LEFT JOIN competition c ON m.CompetitionID = c.CompetitionID
      LEFT JOIN roundlookup r ON m.RoundID = r.RoundID
      WHERE m.ArcherID = ?
      ORDER BY m.Date DESC
    `, [archerId]);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching match history:', error);
    res.status(500).json({ error: 'Failed to fetch match history' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});