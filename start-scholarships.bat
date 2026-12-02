@echo off
title ScholarRadar — McGill Scholarship Finder
cd /d "%~dp0"
echo Starting ScholarRadar server...
start "" http://localhost:3001
npm start
