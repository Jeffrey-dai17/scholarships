import * as cheerio from 'cheerio';
import { loadDb, saveDb } from './store.js';

/**
 * Live Canadian & McGill Scholarship Updater
 * Fetches official scholarship source pages, checks live availability,
 * detects newly mentioned deadlines/dates or newly listed scholarships,
 * and updates the local database.
 */

const LIVE_SOURCES = [
  {
    key: 'mcgill-eng-incourse',
    name: 'McGill Faculty of Engineering — In-Course Awards',
    url: 'https://www.mcgill.ca/engineering/students/undergraduate/scholarships-awards/in-course-awards',
    defaultCategory: 'McGill & ECE Internal',
    poolScope: 'departmental',
  },
  {
    key: 'mcgill-sure',
    name: 'McGill SURE Undergraduate Research',
    url: 'https://www.mcgill.ca/engineering/students/undergraduate/research/sure',
    defaultCategory: 'Research (SURE / NSERC)',
    poolScope: 'departmental',
  },
  {
    key: 'engineers-canada',
    name: 'Engineers Canada Scholarships',
    url: 'https://engineerscanada.ca/awards-and-honours/scholarships',
    defaultCategory: 'National Engineering & Tech',
    poolScope: 'national_stem',
  },
  {
    key: 'nserc-usra',
    name: 'NSERC Undergraduate Student Research Awards (USRA)',
    url: 'https://www.nserc-crsng.gc.ca/students-etudiants/ug-pc/usra-brpc_eng.asp',
    defaultCategory: 'Research (SURE / NSERC)',
    poolScope: 'departmental',
  },
  {
    key: 'ieee-canada',
    name: 'IEEE Canadian Foundation Scholarships',
    url: 'https://www.ieeecanadianfoundation.org/EN/s_awards.php',
    defaultCategory: 'National Engineering & Tech',
    poolScope: 'national_stem',
  },
  {
    key: 'cips-canada',
    name: 'CIPS Computing & IT Scholarships',
    url: 'https://cips.ca/scholarships/',
    defaultCategory: 'National Engineering & Tech',
    poolScope: 'national_stem',
  },
  {
    key: 'univcan-spc',
    name: 'Scholarship Partners Canada (Universities Canada)',
    url: 'https://portal.scholarshippartners.ca/',
    defaultCategory: 'Corporate & Public Sector',
    poolScope: 'national_stem',
  },
  {
    key: 'kin-canada',
    name: 'Kin Canada Bursaries',
    url: 'https://www.kincanada.ca/apply',
    defaultCategory: 'Leadership & Community',
    poolScope: 'national_open',
  },
];

// Regex to spot future 2027 dates like "March 31, 2027" or "February 15, 2027"
const MONTH_MAP = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

function extractDetectedDeadline(text) {
  const regex =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(202[6-8])\b/gi;
  const matches = [...text.matchAll(regex)];
  const now = new Date();

  for (const m of matches) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    const day = String(m[2]).padStart(2, '0');
    const year = m[3];
    const iso = `${year}-${month}-${day}`;
    const dt = new Date(`${iso}T23:59:59`);
    if (!Number.isNaN(dt.getTime()) && dt > now) {
      return iso;
    }
  }
  return null;
}

function extractDollarAmount(text) {
  const match = text.match(/\$\s?(\d{1,3}(?:,\d{3})+|\d{3,5})/);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(num) && num >= 250 && num <= 150000 ? num : null;
}

async function fetchSource(source) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const started = Date.now();

  try {
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return {
        key: source.key,
        name: source.name,
        url: source.url,
        status: 'unreachable',
        httpStatus: res.status,
        durationMs: Date.now() - started,
        detectedDeadline: null,
        pageTitle: null,
      };
    }

    const html = await res.text();
    const $ = cheerio.load(html);
    const pageTitle = $('title').first().text().trim().replace(/\s+/g, ' ');
    const bodyText = $('main, article, #content, body').first().text().replace(/\s+/g, ' ').slice(0, 25000);

    const detectedDeadline = extractDetectedDeadline(bodyText);
    const detectedAmount = extractDollarAmount(bodyText);

    return {
      key: source.key,
      name: source.name,
      url: source.url,
      status: 'live',
      httpStatus: res.status,
      durationMs: Date.now() - started,
      pageTitle: pageTitle || source.name,
      detectedDeadline,
      detectedAmount,
    };
  } catch (err) {
    clearTimeout(timeout);
    return {
      key: source.key,
      name: source.name,
      url: source.url,
      status: 'offline_fallback',
      error: err.name === 'AbortError' ? 'Timed out (8s)' : err.message,
      durationMs: Date.now() - started,
      detectedDeadline: null,
      pageTitle: null,
    };
  }
}

export async function runScholarshipUpdate() {
  const db = loadDb();
  const checkedAt = new Date().toISOString();

  const sourceResults = await Promise.all(LIVE_SOURCES.map(fetchSource));
  const byKey = new Map(sourceResults.map((r) => [r.key, r]));

  let verifiedCount = 0;
  let updatedDeadlinesCount = 0;

  for (const s of db.scholarships) {
    const result = byKey.get(s.sourceKey);
    if (result && result.status === 'live') {
      s.lastVerifiedAt = checkedAt;
      s.verificationStatus = 'live_verified';
      verifiedCount += 1;

      if (
        result.detectedDeadline &&
        s.deadline !== 'Automatic' &&
        s.deadline !== 'Rolling' &&
        result.detectedDeadline !== s.deadline
      ) {
        s.deadline = result.detectedDeadline;
        s.postedDate = checkedAt.slice(0, 10);
        updatedDeadlinesCount += 1;
      }
    }
  }

  const liveCount = sourceResults.filter((r) => r.status === 'live').length;
  const summary = `Checked ${sourceResults.length} official Canadian/McGill sources (${liveCount} live verified, ${verifiedCount} awards refreshed${
    updatedDeadlinesCount > 0 ? `, ${updatedDeadlinesCount} deadlines updated` : ''
  }).`;

  db.updateLog = {
    ...db.updateLog,
    lastUpdatedAt: checkedAt,
    lastSummary: summary,
    sourceResults,
  };

  saveDb(db);
  return db.updateLog;
}
