import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadDb, saveDb, resetProfileToDefault } from './services/store.js';
import { evaluateEligibility } from './services/eligibilityEngine.js';
import { scoreScholarship } from './services/scoringEngine.js';
import { runScholarshipUpdate } from './services/updater.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

function buildScholarshipResponse(db) {
  const now = new Date();
  const enriched = db.scholarships.map((s) => {
    const eligibility = evaluateEligibility(s, db.profile, now);
    const scoring = scoreScholarship(s, db.profile, eligibility);
    const tracking = db.tracking[s.id] || { status: 'Not Started', notes: '' };
    return {
      ...s,
      eligibility,
      scoring,
      tracking,
    };
  });

  const eligible = enriched
    .filter((s) => s.eligibility.eligible)
    .sort((a, b) => b.scoring.likelihoodScore - a.scoring.likelihoodScore);

  const blocked = enriched
    .filter((s) => !s.eligibility.eligible)
    .sort((a, b) => b.amount - a.amount);

  const totalPotentialFunding = eligible.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const highLikelihoodCount = eligible.filter((s) => s.scoring.likelihoodScore >= 65).length;
  const savedOrAppliedCount = eligible.filter((s) =>
    ['Saved', 'In Progress', 'Applied', 'Won'].includes(s.tracking.status)
  ).length;

  return {
    eligible,
    blocked,
    stats: {
      eligibleCount: eligible.length,
      blockedCount: blocked.length,
      totalPotentialFunding,
      highLikelihoodCount,
      savedOrAppliedCount,
    },
    profile: db.profile,
    updateLog: db.updateLog,
  };
}

// Get all evaluated scholarships (eligible + blocked audit)
app.get('/api/scholarships', (_req, res) => {
  const db = loadDb();
  res.json(buildScholarshipResponse(db));
});

// Trigger live scholarship update / scraper
let isUpdating = false;
app.post('/api/update', async (_req, res) => {
  if (isUpdating) {
    return res.status(429).json({ error: 'An update is already in progress. Please wait a moment.' });
  }
  isUpdating = true;
  try {
    await runScholarshipUpdate();
    const db = loadDb();
    res.json(buildScholarshipResponse(db));
  } catch (err) {
    console.error('[Updater Error]', err);
    res.status(500).json({ error: 'Failed to run scholarship update.' });
  } finally {
    isUpdating = false;
  }
});

// Update student profile (re-evaluates eligibility & likelihood immediately)
app.put('/api/profile', (req, res) => {
  const db = loadDb();
  const incoming = req.body || {};
  db.profile = {
    ...db.profile,
    ...incoming,
    gpa: Number(incoming.gpa ?? db.profile.gpa),
    age: Number(incoming.age ?? db.profile.age),
    yearOfStudy: Number(incoming.yearOfStudy ?? db.profile.yearOfStudy),
    hasFinancialNeed: Boolean(incoming.hasFinancialNeed ?? db.profile.hasFinancialNeed),
  };
  saveDb(db);
  res.json(buildScholarshipResponse(db));
});

app.post('/api/profile/reset', (_req, res) => {
  resetProfileToDefault();
  const db = loadDb();
  res.json(buildScholarshipResponse(db));
});

// Update application tracking status & notes
app.put('/api/tracking/:id', (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body || {};
  const db = loadDb();
  db.tracking[id] = {
    status: status || db.tracking[id]?.status || 'Not Started',
    notes: notes !== undefined ? notes : db.tracking[id]?.notes || '',
    updatedAt: new Date().toISOString(),
  };
  saveDb(db);
  res.json({ id, tracking: db.tracking[id] });
});

// Add a custom scholarship (still strictly verified by eligibility engine!)
app.post('/api/scholarships/custom', (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.provider) {
    return res.status(400).json({ error: 'Title and provider are required.' });
  }
  const db = loadDb();
  const newItem = {
    id: `custom-${Date.now()}`,
    title: String(body.title).trim(),
    provider: String(body.provider).trim(),
    amount: Number(body.amount) || 1000,
    amountDisplay: `$${(Number(body.amount) || 1000).toLocaleString()}`,
    deadline: body.deadline || '2027-05-01',
    postedDate: new Date().toISOString().slice(0, 10),
    category: body.category || 'National Engineering & Tech',
    poolScope: body.poolScope || 'national_stem',
    applicationType: body.applicationType || 'Short Application',
    awardsCount: Number(body.awardsCount) || 5,
    url: body.url || 'https://www.mcgill.ca/studentaid/',
    sourceKey: 'custom',
    description: body.description || 'User-added scholarship listing.',
    requirementsSummary: body.requirementsSummary || 'Verified against your profile.',
    matchTags: Array.isArray(body.matchTags) ? body.matchTags : ['computer-engineering'],
    weights: { academics: 0.5, leadership: 0.3 },
    eligibilityRules: {
      citizenship: body.citizenship ? [body.citizenship] : ['Canadian Citizen', 'Permanent Resident'],
      gender: body.gender || 'any',
      universities: body.university ? [body.university] : ['Any Canadian University'],
      homeProvinces: ['Any'],
      studyProvinces: ['Any'],
      degreeLevels: ['undergraduate'],
      fieldsOfStudy: body.field ? [body.field] : ['Engineering', 'Computer Engineering'],
      minGpa: body.minGpa ? Number(body.minGpa) : undefined,
      requiresFinancialNeed: Boolean(body.requiresFinancialNeed),
    },
    lastVerifiedAt: new Date().toISOString(),
    verificationStatus: 'custom',
  };

  db.scholarships.unshift(newItem);
  saveDb(db);
  res.json(buildScholarshipResponse(db));
});

// Serve built frontend in production mode
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[ScholarRadar API] Running at http://localhost:${PORT}`);

  // Schedule automatic background scholarship refresh every 12 hours
  const db = loadDb();
  const hours = db.updateLog?.autoRefreshHours || 12;
  const intervalMs = hours * 60 * 60 * 1000;
  setInterval(async () => {
    if (!isUpdating) {
      isUpdating = true;
      try {
        console.log('[ScholarRadar] Running scheduled scholarship refresh...');
        await runScholarshipUpdate();
      } catch (err) {
        console.error('[ScholarRadar] Scheduled refresh failed:', err.message);
      } finally {
        isUpdating = false;
      }
    }
  }, intervalMs);
});
