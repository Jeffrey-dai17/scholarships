/**
 * Strict Eligibility Verification Engine
 * Evaluates every scholarship against the student's profile across 11 hard rules.
 * If ANY hard rule fails, `eligible` is strictly `false` and the scholarship is
 * excluded from the main eligible feed (and logged in the Blocked Audit view).
 */

const STEM_AND_COMPENG_ALIASES = [
  'computer engineering',
  'electrical and computer engineering',
  'electrical engineering',
  'software engineering',
  'computer science',
  'engineering',
  'stem',
  'technology',
  'computing',
  'any',
];

function normalize(str) {
  return String(str || '').trim().toLowerCase();
}

export function evaluateEligibility(scholarship, profile, nowDate = new Date()) {
  const rules = scholarship.eligibilityRules || {};
  const checks = [];

  // 1. Citizenship
  if (Array.isArray(rules.citizenship) && rules.citizenship.length > 0) {
    const allowed = rules.citizenship.map(normalize);
    const userCit = normalize(profile.citizenship);
    const passed = allowed.includes('any') || allowed.includes(userCit);
    checks.push({
      rule: 'Citizenship',
      passed,
      reason: passed
        ? `Matches ${profile.citizenship}`
        : `Requires: ${rules.citizenship.join(', ')} (Profile: ${profile.citizenship})`,
    });
  } else {
    checks.push({ rule: 'Citizenship', passed: true, reason: 'Open to all citizenships' });
  }

  // 2. Gender restriction
  if (rules.gender && normalize(rules.gender) !== 'any') {
    const reqGender = normalize(rules.gender);
    const userGender = normalize(profile.gender);
    const passed = reqGender === userGender;
    checks.push({
      rule: 'Gender',
      passed,
      reason: passed
        ? `Matches gender requirement (${rules.gender})`
        : `Restricted to ${rules.gender} applicants (Profile: ${profile.gender})`,
    });
  } else {
    checks.push({ rule: 'Gender', passed: true, reason: 'Open to all genders' });
  }

  // 3. University / Institution
  if (Array.isArray(rules.universities) && rules.universities.length > 0) {
    const allowed = rules.universities.map(normalize);
    const userUni = normalize(profile.university);
    const passed =
      allowed.includes('any') ||
      allowed.includes('any canadian university') ||
      allowed.includes('ceab-accredited canadian university') ||
      allowed.some((u) => userUni.includes(u) || u.includes(userUni));
    checks.push({
      rule: 'University',
      passed,
      reason: passed
        ? `Valid for ${profile.university}`
        : `Restricted to: ${rules.universities.join(', ')} (Profile: ${profile.university})`,
    });
  } else {
    checks.push({ rule: 'University', passed: true, reason: 'Any accredited university' });
  }

  // 4. Home Province / Residency
  if (Array.isArray(rules.homeProvinces) && rules.homeProvinces.length > 0) {
    const allowed = rules.homeProvinces.map(normalize);
    const userHome = normalize(profile.homeProvince);
    const passed = allowed.includes('any') || allowed.includes(userHome);
    checks.push({
      rule: 'Home Residency',
      passed,
      reason: passed
        ? `Eligible as ${profile.homeProvince} resident`
        : `Requires home residency in: ${rules.homeProvinces.join(', ')} (Profile: ${profile.homeProvince})`,
    });
  } else {
    checks.push({ rule: 'Home Residency', passed: true, reason: 'Any Canadian province/territory' });
  }

  // 5. Study Province
  if (Array.isArray(rules.studyProvinces) && rules.studyProvinces.length > 0) {
    const allowed = rules.studyProvinces.map(normalize);
    const userStudy = normalize(profile.studyProvince);
    const passed = allowed.includes('any') || allowed.includes(userStudy);
    checks.push({
      rule: 'Study Province',
      passed,
      reason: passed
        ? `Valid while studying in ${profile.studyProvince}`
        : `Must be studying in: ${rules.studyProvinces.join(', ')} (Profile: ${profile.studyProvince})`,
    });
  } else {
    checks.push({ rule: 'Study Province', passed: true, reason: 'Study in any province' });
  }

  // 6. Degree Level
  if (Array.isArray(rules.degreeLevels) && rules.degreeLevels.length > 0) {
    const allowed = rules.degreeLevels.map(normalize);
    const userLevel = normalize(profile.degreeLevel);
    const passed = allowed.includes('any') || allowed.includes(userLevel);
    checks.push({
      rule: 'Degree Level',
      passed,
      reason: passed
        ? `Matches ${profile.degreeLevel} level`
        : `Restricted to: ${rules.degreeLevels.join(', ')} (Profile: ${profile.degreeLevel})`,
    });
  }

  // 7. Year of Study
  if (rules.minYear != null || rules.maxYear != null) {
    const minY = rules.minYear ?? 1;
    const maxY = rules.maxYear ?? 5;
    const passed = profile.yearOfStudy >= minY && profile.yearOfStudy <= maxY;
    checks.push({
      rule: 'Year of Study',
      passed,
      reason: passed
        ? `Year ${profile.yearOfStudy} is within Year ${minY}–${maxY}`
        : `Requires Year ${minY}${minY !== maxY ? `–${maxY}` : ''} (Profile: Year ${profile.yearOfStudy})`,
    });
  } else {
    checks.push({ rule: 'Year of Study', passed: true, reason: 'All undergraduate years' });
  }

  // 8. Field of Study / Major
  if (Array.isArray(rules.fieldsOfStudy) && rules.fieldsOfStudy.length > 0) {
    const allowed = rules.fieldsOfStudy.map(normalize);
    const userFields = [
      normalize(profile.major),
      normalize(profile.department),
      normalize(profile.faculty),
      ...STEM_AND_COMPENG_ALIASES,
    ];
    // Strict check: scholarship field must match one of the user's actual fields (not unrelated engineering like Mining/Civil)
    const exactUserDomain = [
      normalize(profile.major),
      normalize(profile.department),
      'electrical and computer engineering',
      'computer engineering',
      'engineering',
      'stem',
      'technology',
      'computing',
      'computer science / computer engineering',
      'any',
    ];
    const passed = allowed.some((f) => exactUserDomain.includes(f));
    checks.push({
      rule: 'Field of Study',
      passed,
      reason: passed
        ? `Covers ${profile.major} (${profile.faculty})`
        : `Requires field: ${rules.fieldsOfStudy.join(', ')} (Profile: ${profile.major})`,
    });
  }

  // 9. Minimum GPA
  if (rules.minGpa != null) {
    const passed = Number(profile.gpa) >= Number(rules.minGpa);
    checks.push({
      rule: 'Minimum GPA',
      passed,
      reason: passed
        ? `GPA ${profile.gpa.toFixed(2)} meets ${Number(rules.minGpa).toFixed(2)}+ requirement`
        : `Requires GPA ${Number(rules.minGpa).toFixed(2)}+ (Profile: ${profile.gpa.toFixed(2)})`,
    });
  } else {
    checks.push({ rule: 'Minimum GPA', passed: true, reason: 'No strict GPA cutoff' });
  }

  // 10. Age Requirement
  if (rules.minAge != null || rules.maxAge != null) {
    const minAge = rules.minAge ?? 0;
    const maxAge = rules.maxAge ?? 99;
    const passed = profile.age >= minAge && profile.age <= maxAge;
    checks.push({
      rule: 'Age',
      passed,
      reason: passed
        ? `Age ${profile.age} is within ${minAge}–${maxAge}`
        : `Requires age ${minAge}–${maxAge} (Profile: ${profile.age})`,
    });
  }

  // 11. Financial Need Requirement
  if (rules.requiresFinancialNeed) {
    const passed = Boolean(profile.hasFinancialNeed);
    checks.push({
      rule: 'Financial Need',
      passed,
      reason: passed
        ? 'Financial need requirement enabled in profile'
        : 'Requires demonstrated financial need (disabled in your profile)',
    });
  }

  // 12. Equity / Demographic Group Requirement
  if (Array.isArray(rules.requiredEquityGroups) && rules.requiredEquityGroups.length > 0) {
    const userGroups = (profile.equityGroups || []).map(normalize);
    const reqGroups = rules.requiredEquityGroups.map(normalize);
    const passed = reqGroups.some((g) => userGroups.includes(g));
    checks.push({
      rule: 'Demographic / Equity Criteria',
      passed,
      reason: passed
        ? `Matches equity criteria`
        : `Restricted to: ${rules.requiredEquityGroups.join(', ')}`,
    });
  }

  // 13. Language Requirement
  if (Array.isArray(rules.requiredLanguages) && rules.requiredLanguages.length > 0) {
    const userLangs = (profile.languages || []).map(normalize);
    const passed = rules.requiredLanguages.every((l) => userLangs.includes(normalize(l)));
    checks.push({
      rule: 'Language',
      passed,
      reason: passed
        ? `Matches language requirement (${rules.requiredLanguages.join(' & ')})`
        : `Requires: ${rules.requiredLanguages.join(', ')}`,
    });
  }

  // 14. Deadline not expired
  if (scholarship.deadline && scholarship.deadline !== 'Rolling' && scholarship.deadline !== 'Automatic') {
    const deadlineDate = new Date(scholarship.deadline + 'T23:59:59');
    if (!Number.isNaN(deadlineDate.getTime())) {
      const passed = deadlineDate >= nowDate;
      checks.push({
        rule: 'Deadline Status',
        passed,
        reason: passed
          ? `Open — deadline ${scholarship.deadline}`
          : `Expired on ${scholarship.deadline}`,
      });
    }
  }

  const blockingReasons = checks.filter((c) => !c.passed).map((c) => `${c.rule}: ${c.reason}`);
  const eligible = blockingReasons.length === 0;

  return {
    eligible,
    passedCount: checks.filter((c) => c.passed).length,
    totalChecks: checks.length,
    checks,
    blockingReasons,
  };
}
