# ScholarRadar — McGill Computer Engineering Scholarship Finder

A personalized local web application for finding, verifying, sorting, and tracking Canadian and McGill University scholarships tailored to a Computer Engineering undergraduate profile.

## Features

- **Strict Eligibility Verification Engine**: Checks 14 hard eligibility rules (citizenship, gender, university, home/study province, degree level, year of study, field of study, minimum GPA, age, financial need, equity criteria, languages, and deadlines) so ineligible scholarships never appear in the main feed.
- **Blocked Audit Tab**: Inspect every filtered-out scholarship and the exact rule(s) that blocked it.
- **Achievability & Likelihood Scoring**: Prioritizes scholarships you are most likely to win based on applicant pool narrowing, GPA advantage, resume/leadership synergy, and selection volume.
- **Sorting & Filtering**: Sort by likelihood of winning, most recently posted, award amount (high/low), soonest deadline, or best value-to-effort ratio; filter by category, minimum amount, likelihood tier, application type, tracking status, or keyword search.
- **Live Scholarship Updater**: One-click live verification against official McGill, NSERC, Engineers Canada, IEEE, CIPS, Kin Canada, and Universities Canada pages, plus automatic 12-hour background refresh.
- **Editable Profile & Application Tracker**: Adjust GPA, age, year of study, or eligibility toggles in the Profile Drawer to recalculate matches instantly, track statuses (`Not Started`, `Saved`, `In Progress`, `Applied`, `Won`), add personal notes, or add custom scholarships.

## Quick Start

```bash
npm install
npm run build
npm start
```

Then open **http://localhost:3001** (or double-click `start-scholarships.bat` on Windows).

For active development with hot reload:

```bash
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:3001`
