const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./db');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Allowed equipment / division values (mirror the DB CHECK constraints)
const EQUIPMENT_VALUES = ['Recurve', 'Compound', 'Recurve Barebow', 'Compound Barebow', 'Longbow'];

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

// ============================================================
//  STAKEHOLDER / RECORDER ENDPOINTS
//  (columns/tables match the archeryerd schema dump)
// ============================================================

// ---------- Lookups (shared) ----------

app.get('/api/classes', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM class_lookup ORDER BY ClassName ASC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching classes:', error);
    res.status(500).json({ error: 'Failed to fetch classes' });
  }
});

app.get('/api/rounds', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM roundlookup ORDER BY RoundName ASC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching rounds:', error);
    res.status(500).json({ error: 'Failed to fetch rounds' });
  }
});

app.get('/api/competitions', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM competition ORDER BY Date DESC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching competitions:', error);
    res.status(500).json({ error: 'Failed to fetch competitions' });
  }
});

// Expose the allowed equipment values to the frontend
app.get('/api/equipment-options', (req, res) => res.json(EQUIPMENT_VALUES));

// ---------- Use case 8: Manage archer roster ----------

app.post('/api/archers', async (req, res) => {
  try {
    const { ArcherName, DOB, Gender, Club, RGB, DefaultEquipment, ClassID, RoundID } = req.body;
    if (!ArcherName) return res.status(400).json({ error: 'ArcherName is required' });
    if (!ClassID) return res.status(400).json({ error: 'ClassID is required' });
    const [result] = await db.query(
      `INSERT INTO archer (ArcherName, DOB, Gender, Club, RGB, DefaultEquipment, ClassID, RoundID)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [ArcherName, DOB || null, Gender || null, Club || null, RGB || null,
       DefaultEquipment || 'Recurve', ClassID, RoundID || null]
    );
    res.status(201).json({ ArcherID: result.insertId });
  } catch (error) {
    console.error('Error creating archer:', error);
    res.status(500).json({ error: 'Failed to create archer' });
  }
});

app.put('/api/archers/:id', async (req, res) => {
  try {
    const { ArcherName, DOB, Gender, Club, RGB, DefaultEquipment, ClassID, RoundID } = req.body;
    await db.query(
      `UPDATE archer
       SET ArcherName = ?, DOB = ?, Gender = ?, Club = ?, RGB = ?,
           DefaultEquipment = ?, ClassID = ?, RoundID = ?
       WHERE ArcherID = ?`,
      [ArcherName, DOB || null, Gender || null, Club || null, RGB || null,
       DefaultEquipment || 'Recurve', ClassID, RoundID || null, req.params.id]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating archer:', error);
    res.status(500).json({ error: 'Failed to update archer' });
  }
});

app.delete('/api/archers/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM archer WHERE ArcherID = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting archer:', error);
    res.status(500).json({ error: 'Failed to delete archer' });
  }
});

// ---------- Use case 9: Manage shooting round definitions ----------

app.post('/api/rounds', async (req, res) => {
  try {
    const { RoundName, TotalArrow, MaxScore } = req.body;
    if (!RoundName) return res.status(400).json({ error: 'RoundName is required' });
    const [result] = await db.query(
      'INSERT INTO roundlookup (RoundName, TotalArrow, MaxScore) VALUES (?, ?, ?)',
      [RoundName, TotalArrow || null, MaxScore || null]
    );
    res.status(201).json({ RoundID: result.insertId });
  } catch (error) {
    console.error('Error creating round:', error);
    res.status(500).json({ error: 'Failed to create round' });
  }
});

app.put('/api/rounds/:id', async (req, res) => {
  try {
    const { RoundName, TotalArrow, MaxScore } = req.body;
    await db.query(
      'UPDATE roundlookup SET RoundName = ?, TotalArrow = ?, MaxScore = ? WHERE RoundID = ?',
      [RoundName, TotalArrow || null, MaxScore || null, req.params.id]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating round:', error);
    res.status(500).json({ error: 'Failed to update round' });
  }
});

app.delete('/api/rounds/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM roundlookup WHERE RoundID = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting round:', error);
    res.status(500).json({ error: 'Failed to delete round' });
  }
});

// ---------- Use case 10: Manage tournaments ----------

app.post('/api/competitions', async (req, res) => {
  try {
    const { CompetitionName, Date, IsChampionship } = req.body;
    if (!CompetitionName) return res.status(400).json({ error: 'CompetitionName is required' });
    if (!Date) return res.status(400).json({ error: 'Date is required' });
    const [result] = await db.query(
      'INSERT INTO competition (CompetitionName, Date, IsChampionship) VALUES (?, ?, ?)',
      [CompetitionName, Date, IsChampionship ? 1 : 0]
    );
    res.status(201).json({ CompetitionID: result.insertId });
  } catch (error) {
    console.error('Error creating competition:', error);
    res.status(500).json({ error: 'Failed to create competition' });
  }
});

app.put('/api/competitions/:id', async (req, res) => {
  try {
    const { CompetitionName, Date, IsChampionship } = req.body;
    await db.query(
      'UPDATE competition SET CompetitionName = ?, Date = ?, IsChampionship = ? WHERE CompetitionID = ?',
      [CompetitionName, Date, IsChampionship ? 1 : 0, req.params.id]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating competition:', error);
    res.status(500).json({ error: 'Failed to update competition' });
  }
});

app.delete('/api/competitions/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM competition WHERE CompetitionID = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting competition:', error);
    res.status(500).json({ error: 'Failed to delete competition' });
  }
});

// ---------- Use case 11: Enter detailed and accurate scores ----------
// Recorder writes a finalised score straight into matchrecord. Equipment is
// required by the schema CHECK constraint.

app.post('/api/matches', async (req, res) => {
  try {
    const { ArcherID, RoundID, CompetitionID, Date, Equipment, TotalScore } = req.body;
    if (!ArcherID) return res.status(400).json({ error: 'ArcherID is required' });
    if (!Equipment) return res.status(400).json({ error: 'Equipment is required' });
    const [result] = await db.query(
      `INSERT INTO matchrecord (ArcherID, RoundID, CompetitionID, Date, Equipment, TotalScore)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [ArcherID, RoundID || null, CompetitionID || null, Date || null, Equipment, TotalScore || 0]
    );
    res.status(201).json({ MatchID: result.insertId });
  } catch (error) {
    console.error('Error creating match record:', error);
    res.status(500).json({ error: 'Failed to create match record' });
  }
});

// ---------- Use case 12: Approve scores from the staging area ----------
// Provisional 6-arrow ends entered on-device land in staging_score
// (IsApproved = 0). Approving calls the ApproveStagingEndScore stored
// procedure, which expands the end into match/range/end/arrow records.

app.get('/api/staging-scores', async (req, res) => {
  try {
    const includeApproved = req.query.status === 'all';
    const [rows] = await db.query(`
      SELECT s.*, a.ArcherName, r.RoundName
      FROM staging_score s
      LEFT JOIN archer a ON s.ArcherID = a.ArcherID
      LEFT JOIN roundlookup r ON s.RoundID = r.RoundID
      ${includeApproved ? '' : 'WHERE s.IsApproved = 0'}
      ORDER BY s.StagingID DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching staging scores:', error);
    res.status(500).json({ error: 'Failed to fetch staging scores' });
  }
});

// Archer submits a provisional end (6 arrows) into staging
app.post('/api/staging-scores', async (req, res) => {
  try {
    const { ArcherID, RoundID, Date, Equipment, Arrow1, Arrow2, Arrow3, Arrow4, Arrow5, Arrow6 } = req.body;
    if (!ArcherID || !RoundID || !Date || !Equipment) {
      return res.status(400).json({ error: 'ArcherID, RoundID, Date and Equipment are required' });
    }
    const [result] = await db.query(
      `INSERT INTO staging_score
        (ArcherID, RoundID, Date, Equipment, Arrow1, Arrow2, Arrow3, Arrow4, Arrow5, Arrow6, IsApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [ArcherID, RoundID, Date, Equipment, Arrow1, Arrow2, Arrow3, Arrow4, Arrow5, Arrow6]
    );
    res.status(201).json({ StagingID: result.insertId });
  } catch (error) {
    console.error('Error submitting staging score:', error);
    res.status(500).json({ error: 'Failed to submit staging score' });
  }
});

// Approve a staging end -> run the stored procedure
app.post('/api/staging-scores/:id/approve', async (req, res) => {
  try {
    await db.query('CALL ApproveStagingEndScore(?)', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error approving staging score:', error);
    res.status(500).json({ error: 'Failed to approve staging score' });
  }
});

// Reject (delete) a staging end
app.delete('/api/staging-scores/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM staging_score WHERE StagingID = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error rejecting staging score:', error);
    res.status(500).json({ error: 'Failed to reject staging score' });
  }
});

// ---------- Use case 13: Manage Equivalent Round history ----------
// round_equivalence maps a base round to an equivalent target round for a
// given class + division, valid over a date range.

app.get('/api/equivalent-rounds', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT e.*, rb.RoundName AS BaseRoundName, rt.RoundName AS TargetRoundName, c.ClassName
      FROM round_equivalence e
      LEFT JOIN roundlookup rb ON e.BaseRoundID = rb.RoundID
      LEFT JOIN roundlookup rt ON e.TargetRoundID = rt.RoundID
      LEFT JOIN class_lookup c ON e.ClassID = c.ClassID
      ORDER BY e.StartDate DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching equivalent rounds:', error);
    res.status(500).json({ error: 'Failed to fetch equivalent rounds' });
  }
});

app.post('/api/equivalent-rounds', async (req, res) => {
  try {
    const { BaseRoundID, TargetRoundID, ClassID, Division, StartDate, EndDate } = req.body;
    if (!BaseRoundID || !TargetRoundID || !ClassID || !Division || !StartDate) {
      return res.status(400).json({ error: 'BaseRoundID, TargetRoundID, ClassID, Division and StartDate are required' });
    }
    const [result] = await db.query(
      `INSERT INTO round_equivalence (BaseRoundID, TargetRoundID, ClassID, Division, StartDate, EndDate)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [BaseRoundID, TargetRoundID, ClassID, Division, StartDate, EndDate || null]
    );
    res.status(201).json({ EquivalenceID: result.insertId });
  } catch (error) {
    console.error('Error creating equivalent round:', error);
    res.status(500).json({ error: 'Failed to create equivalent round' });
  }
});

app.delete('/api/equivalent-rounds/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM round_equivalence WHERE EquivalenceID = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting equivalent round:', error);
    res.status(500).json({ error: 'Failed to delete equivalent round' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
