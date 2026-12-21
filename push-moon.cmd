@echo off
cd /d "%~dp0"
git add -A || goto :fail
git diff --cached --quiet || git commit -m "Moon surf theme, custom background, Elite Portal fixes" || goto :fail
git pull --rebase origin main || goto :fail
git push origin main || goto :fail
echo Pushed to origin/main.
pause
exit /b 0
:fail
echo Push failed. Read the error above.
pause
exit /b 1
