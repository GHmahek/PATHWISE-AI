// PATHWISE AI backend: serves the website and talks to Google Gemini.
// The API key stays here in .env and is never sent to the browser.
require('dotenv').config();
const express = require('express');
const app = express();
app.use(express.json());
app.use(express.static(__dirname)); // serves index.html, style.css, script.js, assets/

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Ask Gemini a question and get back parsed JSON.
async function askGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) throw new Error('Gemini error ' + res.status);
  const data = await res.json();
  return JSON.parse(data.candidates[0].content.parts[0].text);
}

// Short text description of the student, reused by every prompt.
const who = p => `Student: ${p.education}, year ${p.year}. Interests: ${p.interests}. Skills (name:level 1-5): ${(p.skills || []).map(s => s.name + ':' + s.level).join(', ') || 'none'}. Target career: ${p.career}. Study hours/week: ${p.hours}. Monthly learning budget: INR ${p.budget}. Laptop: ${p.laptop}. Prefers: ${p.style}.`;
const rules = 'Reply with JSON only. Be realistic, never guarantee jobs or income, never make paid courses compulsory.';

// One function per AI feature.
const prompts = {
  careers: p => `${rules} ${who(p)} Recommend 3 careers. Return {"careers":[{"title":"","match":0-100,"why":"","skills":["..."],"nextStep":""}]}`,
  skillgap: p => `${rules} ${who(p)} Compare skills with the requirements for "${p.career}". Return {"career":"","items":[{"skill":"","current":0-5,"required":0-5}],"strengths":["..."],"missing":["..."],"order":["skills to learn first, in order"]}`,
  roadmap: p => `${rules} ${who(p)} Create an 8-week plan fitting ${p.hours} hours/week and a budget of INR ${p.budget}/month (mostly free resources if budget is under 500). Return {"weeks":[{"week":1,"topic":"","milestone":"","tasks":[{"text":"","resource":"free resource name"}]}]} with 3 tasks per week.`,
  finance: p => `${rules} ${who(p)} Give financial learning guidance in INR. Return {"monthlyEstimate":0,"free":["..."],"affordable":["course/certification with approx INR cost"],"premium":["optional only"],"scholarships":["..."],"tools":["free software"],"projects":["low-cost projects"],"workStudy":["tips to balance part-time work and study"]}`
};

app.get('/api/status', (req, res) => res.json({ demo: !KEY }));

app.post('/api/:feature', async (req, res) => {
  const make = prompts[req.params.feature];
  if (!make) return res.status(404).json({ error: 'Unknown feature' });
  if (!KEY) return res.status(503).json({ demo: true, error: 'No API key set' });
  try { res.json(await askGemini(make(req.body))); }
  catch (e) { console.error(e.message); res.status(500).json({ error: e.message }); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`PATHWISE AI running at http://localhost:${PORT}` + (KEY ? '' : '  (demo mode: no API key)')));
