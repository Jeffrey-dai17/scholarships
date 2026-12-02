import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEFAULT_PROFILE } from '../data/defaultProfile.js';
import { SEED_SCHOLARSHIPS } from '../data/scholarshipsSeed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

function createInitialDb() {
  return {
    profile: { ...DEFAULT_PROFILE },
    scholarships: SEED_SCHOLARSHIPS.map((s) => ({
      ...s,
      lastVerifiedAt: new Date().toISOString(),
      verificationStatus: 'curated',
    })),
    tracking: {}, // { [scholarshipId]: { status: 'Not Started'|'Saved'|'In Progress'|'Applied'|'Won', notes: '', updatedAt } }
    updateLog: {
      lastUpdatedAt: new Date().toISOString(),
      autoRefreshHours: 12,
      lastSummary: 'Initialized with verified McGill, ECE, Ontario, and Canadian STEM scholarship catalog.',
      sourceResults: [],
    },
  };
}

export function loadDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initial = createInitialDb();
      saveDb(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);

    // Ensure any newly added seed scholarships exist without wiping user tracking/custom items
    const existingIds = new Set((parsed.scholarships || []).map((s) => s.id));
    let dirty = false;
    for (const seed of SEED_SCHOLARSHIPS) {
      if (!existingIds.has(seed.id)) {
        parsed.scholarships.push({
          ...seed,
          lastVerifiedAt: new Date().toISOString(),
          verificationStatus: 'curated',
        });
        dirty = true;
      }
    }
    if (!parsed.profile) {
      parsed.profile = { ...DEFAULT_PROFILE };
      dirty = true;
    }
    if (!parsed.tracking) {
      parsed.tracking = {};
      dirty = true;
    }
    if (!parsed.updateLog) {
      parsed.updateLog = createInitialDb().updateLog;
      dirty = true;
    }
    if (dirty) saveDb(parsed);
    return parsed;
  } catch (err) {
    console.error('[Store] Failed to load db.json, resetting:', err.message);
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}

export function saveDb(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export function resetProfileToDefault() {
  const db = loadDb();
  db.profile = { ...DEFAULT_PROFILE };
  saveDb(db);
  return db.profile;
}
