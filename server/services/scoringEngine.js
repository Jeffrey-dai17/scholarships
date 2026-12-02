/**
 * Achievability & Likelihood Scoring Engine
 * Prioritizes scholarships that Jeffrey is most likely to actually win,
 * based on:
 *   1. Applicant pool specificity (McGill ECE > McGill Eng > Ontario/Canada Eng > National General)
 *   2. GPA edge (3.89/4.00 vs award minimum)
 *   3. Resume & profile synergy (McHacks leadership, CRA IT Developer, software/hardware projects, bilingual EN/FR)
 *   4. Award count / selection mechanism (automatic in-course, multi-winner departmental, research grant vs single national winner)
 */

const POOL_BASE_SCORES = {
  departmental: 84, // McGill ECE / Engineering internal
  university: 74,   // McGill-wide
  regional: 64,     // Ontario / Ottawa / Quebec-study specific
  national_stem: 52,// Canadian Engineering / STEM only
  national_open: 34,// Open to all Canadian students
};

export function scoreScholarship(scholarship, profile, eligibility) {
  if (!eligibility.eligible) {
    return {
      likelihoodScore: 0,
      tier: 'Ineligible',
      valueEffortScore: 0,
      matchReasons: [],
      breakdown: {
        poolAdvantage: 0,
        gpaAdvantage: 0,
        resumeSynergy: 0,
        accessibilityBonus: 0,
      },
    };
  }

  const reasons = [];
  const base = POOL_BASE_SCORES[scholarship.poolScope] ?? 50;
  let poolAdvantage = base;

  if (scholarship.poolScope === 'departmental') {
    reasons.push('Small applicant pool: McGill Engineering / ECE students only');
  } else if (scholarship.poolScope === 'university') {
    reasons.push('McGill-exclusive award — far less competition than national pools');
  } else if (scholarship.poolScope === 'regional') {
    reasons.push(`Targeted regional pool (${profile.homeProvince} / Canadian engineering)`);
  }

  // GPA Edge (up to +14 points)
  let gpaAdvantage = 0;
  const gpa = Number(profile.gpa || 0);
  const minGpa = scholarship.eligibilityRules?.minGpa ?? 3.0;
  const gpaMargin = gpa - minGpa;

  if (gpa >= 3.85) {
    gpaAdvantage += 10;
    if (scholarship.weights?.academics >= 0.4) {
      gpaAdvantage += 4;
      reasons.push(`3.89 CGPA places you in McGill Dean's Honour List tier (+${Math.max(0, gpaMargin).toFixed(2)} above cutoff)`);
    } else {
      reasons.push(`Strong 3.89 CGPA exceeds ${minGpa.toFixed(2)} requirement`);
    }
  } else if (gpaMargin >= 0.3) {
    gpaAdvantage += 6;
  } else if (gpaMargin >= 0) {
    gpaAdvantage += 2;
  }

  // Resume & Profile Synergy (up to +16 points)
  let resumeSynergy = 0;
  const tags = (scholarship.matchTags || []).map((t) => t.toLowerCase());

  if (tags.includes('leadership') || tags.includes('hackathon') || tags.includes('community')) {
    resumeSynergy += 6;
    reasons.push('Strong leadership match: McHacks Experience Team Lead (700 attendees) & Compete_McGill / GDG McGill');
  }
  if (tags.includes('software') || tags.includes('computer-engineering') || tags.includes('projects')) {
    resumeSynergy += 5;
    reasons.push('Direct technical fit: Computer Engineering + full-stack (Chinatown Online, Dishly) & Arduino hardware projects');
  }
  if (tags.includes('work-experience') || tags.includes('public-service') || tags.includes('gov')) {
    resumeSynergy += 5;
    reasons.push('Work experience edge: IT Developer at Canada Revenue Agency (External Fraud Management)');
  }
  if (tags.includes('bilingual') || tags.includes('french')) {
    if ((profile.languages || []).map((l) => l.toLowerCase()).includes('french')) {
      resumeSynergy += 7;
      reasons.push('Bilingual advantage: Fluent English + Advanced French (smaller applicant pool)');
    }
  }
  if (tags.includes('research')) {
    resumeSynergy += 4;
    reasons.push('High GPA (3.89) + McGill ECE coursework make you competitive for faculty-supervised research');
  }

  resumeSynergy = Math.min(16, resumeSynergy);

  // Accessibility / Selection Mechanism bonus (-6 to +8)
  let accessibilityBonus = 0;
  if (scholarship.applicationType === 'Automatic') {
    accessibilityBonus += 8;
    reasons.push('Automatic consideration via McGill transcript — zero essay overhead');
  } else if (scholarship.applicationType === 'Research / Nomination') {
    accessibilityBonus += 4;
  } else if (scholarship.applicationType === 'Short Application') {
    accessibilityBonus += 2;
  } else if (scholarship.applicationType === 'Essay & References') {
    accessibilityBonus -= 3;
  }

  // Multiple awards per year boosts odds
  if ((scholarship.awardsCount || 1) >= 10) {
    accessibilityBonus += 5;
    reasons.push(`Multiple winners selected each cycle (${scholarship.awardsCount}+ awards)`);
  } else if ((scholarship.awardsCount || 1) >= 5) {
    accessibilityBonus += 3;
  }

  // Cap between 18 and 96 so scores stay realistic and well-calibrated
  const rawScore = poolAdvantage + gpaAdvantage + resumeSynergy + accessibilityBonus - 8;
  const likelihoodScore = Math.max(18, Math.min(96, Math.round(rawScore)));

  let tier = 'Competitive';
  if (likelihoodScore >= 80) tier = 'Very High';
  else if (likelihoodScore >= 65) tier = 'High';
  else if (likelihoodScore >= 48) tier = 'Moderate';

  // Effort multiplier for "Best Value / Effort" sort
  const effortDivisor =
    scholarship.applicationType === 'Automatic'
      ? 1
      : scholarship.applicationType === 'Short Application'
        ? 1.4
        : scholarship.applicationType === 'Research / Nomination'
          ? 1.7
          : 2.2;

  const valueEffortScore = Math.round(
    ((likelihoodScore / 100) * Math.sqrt(Math.max(500, scholarship.amount)) * 10) / effortDivisor
  );

  return {
    likelihoodScore,
    tier,
    valueEffortScore,
    matchReasons: reasons.slice(0, 4),
    breakdown: {
      poolAdvantage,
      gpaAdvantage,
      resumeSynergy,
      accessibilityBonus,
    },
  };
}
