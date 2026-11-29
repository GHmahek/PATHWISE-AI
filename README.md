# PATHWISE AI
**Your Background. Your Budget. Your Future.**

An AI career guidance app for students. It suggests careers, finds skill gaps, builds an 8-week roadmap and gives budget-aware learning advice in INR. Built with HTML, CSS, vanilla JavaScript, Node.js, Express and Google Gemini.

## Install and run
1. Install Node.js 18 or newer from nodejs.org.
2. Open a terminal in this folder and run `npm install`.
3. Run `npm start`.
4. Open http://localhost:3000.

Fonts load from Google Fonts (needs internet; the app falls back to system fonts offline).

Without an API key the app runs in **demo mode** with sample data. All buttons still work.

## Add your Gemini API key
1. Get a free key at https://aistudio.google.com/apikey.
2. Copy `.env.example` to a new file named `.env`.
3. Paste the key after `GEMINI_API_KEY=`, save, and restart `npm start`.
The key stays on the server and is never sent to the browser.

## Files
- `index.html` pages, `style.css` design, `script.js` app logic and demo data
- `server.js` Express server with four AI functions (careers, skillgap, roadmap, finance)

## Upload to GitHub
```
git init
git add .
git commit -m "PATHWISE AI"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/pathwise-ai.git
git push -u origin main
```
`.gitignore` keeps `.env` and `node_modules` out of GitHub.

## Note
Recommendations are guidance only. No jobs or income are guaranteed.
