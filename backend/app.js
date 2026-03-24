const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const DATA_FILE = path.join(__dirname, 'data', 'chatbot_knowledge.json');

// Career Path and Study Planner Data
const CAREER_DATA = {
    courses: [
        {
            name: "Web Development Fundamentals",
            description: "Learn HTML, CSS, and JavaScript basics",
            required_skills: ["HTML", "CSS", "JavaScript"],
            career_path: "Frontend Developer",
            match_percentage: 95
        },
        {
            name: "React Development", 
            description: "Master React.js framework and modern frontend development",
            required_skills: ["JavaScript", "React", "Redux"],
            career_path: "Frontend Developer",
            match_percentage: 90
        },
        {
            name: "Python Programming",
            description: "Learn Python programming language fundamentals",
            required_skills: ["Python", "Data Structures", "Algorithms"],
            career_path: "Backend Developer",
            match_percentage: 88
        },
        {
            name: "Machine Learning Basics",
            description: "Introduction to ML algorithms and data science",
            required_skills: ["Python", "Mathematics", "Statistics"],
            career_path: "Data Scientist",
            match_percentage: 85
        }
    ],
    career_paths: [
        { name: "Frontend Developer", match_score: 95 },
        { name: "Backend Developer", match_score: 88 },
        { name: "Full Stack Developer", match_score: 85 },
        { name: "Data Scientist", match_score: 82 }
    ],
    resources: [
        "University Career Center",
        "Online Learning Platforms", 
        "Industry Mentorship Program",
        "Tech Meetups and Workshops"
    ]
};

let knowledge = [];
let idf = {};
let docVectors = []; // precomputed vectors for prompts
let sessions = {}; // simple in-memory session history: { sessionId: [ {role, text, ts} ] }
const CHAT_SESSIONS_FILE = path.join(__dirname, 'data', 'chat_sessions.json');
const FEEDBACK_FILE = path.join(__dirname, 'data', 'chat_feedback.json');

// small synonyms map to expand tokens for better matching
const SYNONYMS = {
    learn: ['study', 'teach', 'learn', 'tutorial'],
    html: ['html', 'hypertext', 'markup'],
    javascript: ['javascript', 'js', 'ecmascript'],
    css: ['css', 'styles', 'stylesheet'],
    hello: ['hello', 'hi', 'hey']
};

function tokenize(text) {
    return (text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
}

function expandTokens(tokens) {
    const out = [];
    tokens.forEach(t => {
        out.push(t);
        if (SYNONYMS[t]) {
            SYNONYMS[t].forEach(s => out.push(s));
        }
    });
    return out;
}

function loadKnowledge() {
    try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        knowledge = JSON.parse(raw);
    } catch (err) {
        console.warn('Could not read knowledge file, starting empty.', err.message);
        knowledge = [];
    }
    buildIdfAndVectors();
}

function buildIdfAndVectors() {
    const docs = knowledge.map(k => tokenize(k.prompt));
    // expand tokens with synonyms
    for (let i = 0; i < docs.length; i++) docs[i] = expandTokens(docs[i]);
    const N = docs.length || 1;
    const df = {};
    docs.forEach(tokens => {
        const seen = new Set();
        tokens.forEach(t => {
            if (!seen.has(t)) {
                df[t] = (df[t] || 0) + 1;
                seen.add(t);
            }
        });
    });
    idf = {};
    Object.keys(df).forEach(term => {
        idf[term] = Math.log((N + 1) / (df[term] + 1)) + 1; // smoothed idf
    });

    docVectors = docs.map(tokens => {
        const tf = {};
        tokens.forEach(t => tf[t] = (tf[t] || 0) + 1);
        // TF-IDF vector
        const vec = {};
        Object.keys(tf).forEach(t => vec[t] = tf[t] * (idf[t] || 1));
        return vec;
    });
}

function vectorizeText(text) {
    const tokens = tokenize(text);
    const expanded = expandTokens(tokens);
    const tf = {};
    expanded.forEach(t => tf[t] = (tf[t] || 0) + 1);
    const vec = {};
    Object.keys(tf).forEach(t => vec[t] = tf[t] * (idf[t] || 1));
    return vec;
}

function cosine(a, b) {
    let dot = 0, na = 0, nb = 0;
    Object.keys(a).forEach(k => { dot += a[k] * (b[k] || 0); na += a[k] * a[k]; });
    Object.keys(b).forEach(k => { nb += b[k] * b[k]; });
    if (na === 0 || nb === 0) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function getBestMatch(message) {
    if (!message || knowledge.length === 0) return { score: 0, index: -1 };
    const v = vectorizeText(message);
    let best = { score: 0, index: -1 };
    for (let i = 0; i < docVectors.length; i++) {
        const sc = cosine(v, docVectors[i]);
        if (sc > best.score) {
            best.score = sc;
            best.index = i;
        }
    }
    // boost matches that contain exact keywords
    try {
        const lower = (message || '').toLowerCase();
        for (let i = 0; i < knowledge.length; i++) {
            const p = (knowledge[i].prompt || '').toLowerCase();
            if (p && lower.includes(p)) {
                best.score = Math.max(best.score, 0.9);
                best.index = i;
                break;
            }
        }
    } catch (e) {}
    return best;
}

// Save new pair to file
function saveKnowledgePair(pair) {
    knowledge.push(pair);
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(knowledge, null, 2), 'utf8');
        buildIdfAndVectors();
        return true;
    } catch (err) {
        console.error('Failed to save knowledge file:', err.message);
        return false;
    }
}

// Create server
const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'healthy' }));

// Career Path Recommendation Endpoint
app.post('/api/recommend', (req, res) => {
    const { major, gpa, project_keywords, desired_job } = req.body;
    console.log('Career path request:', { major, gpa, project_keywords, desired_job });

    // Filter courses based on keywords and desired job
    let recommended_courses = CAREER_DATA.courses;
    if (project_keywords && project_keywords.length > 0) {
        recommended_courses = recommended_courses.filter(course => 
            course.required_skills.some(skill => 
                project_keywords.some(keyword => 
                    skill.toLowerCase().includes(keyword.toLowerCase())
                )
            )
        );
    }

    // Filter career paths based on desired job
    let career_paths = CAREER_DATA.career_paths;
    if (desired_job) {
        career_paths = career_paths.filter(path => 
            path.name.toLowerCase().includes(desired_job.toLowerCase())
        );
        if (career_paths.length === 0) career_paths = CAREER_DATA.career_paths;
    }

    // Generate analysis
    const analysis = {
        total_matches: recommended_courses.length,
        average_match_score: recommended_courses.reduce((acc, course) => acc + course.match_percentage, 0) / 
            (recommended_courses.length || 1) / 100
    };

    res.json({
        recommended_courses: recommended_courses,
        career_paths: career_paths,
        university_resources: CAREER_DATA.resources,
        analysis: analysis
    });
});

// Study Planner Endpoint
app.post('/api/study-plan', (req, res) => {
    const { syllabus, days } = req.body;
    console.log('Study plan request:', { syllabus, days });

    if (!syllabus || !days) {
        return res.status(400).json({ error: "Syllabus and number of days are required" });
    }

    // Split syllabus into topics (by line or comma)
    const topics = syllabus.split(/[,\n]/).map(t => t.trim()).filter(Boolean);
    const topicsPerDay = Math.ceil(topics.length / days);

    // Generate daily study plan
    const plan = [];
    for (let day = 1; day <= days && topics.length > 0; day++) {
        const dayTopics = topics.splice(0, topicsPerDay);
        plan.push({
            day: day,
            topics: dayTopics,
            focus_points: [
                "Review previous day's concepts",
                "Practice with examples",
                "Take short notes",
                "Solve related problems"
            ].slice(0, 2 + Math.floor(Math.random() * 2)) // 2-3 random focus points
        });
    }

    // Add revision strategy
    const revision_strategy = {
        title: "Effective Revision Strategy",
        points: [
            "Review each topic within 24 hours",
            "Create mind maps for complex concepts",
            "Practice with sample questions",
            "Use spaced repetition technique"
        ]
    };

    res.json({ plan, revision_strategy });
});

app.post('/api/chat', (req, res) => {
    const { message, session_id, history } = req.body || {};
    if (!message || typeof message !== 'string') return res.status(400).json({ error: 'message required' });
    // store session history in memory (append)
    if (session_id) {
        sessions[session_id] = sessions[session_id] || [];
        sessions[session_id].push({ role: 'user', text: message, ts: Date.now() });
        // limit history
        if (sessions[session_id].length > 50) sessions[session_id].shift();
    }

    const match = getBestMatch(message);
    // if similarity is low, invite training
    if (match.score < 0.12 || match.index === -1) {
        // fallback heuristics
        const lower = message.toLowerCase();
        if (lower.includes('hello') || lower.includes('hi')) {
            const r = 'Hello! How can I help you today?';
            const final = rephraseToGemini(r, message);
            if (session_id) sessions[session_id].push({ role: 'bot', text: final, ts: Date.now() });
            return res.json({ response: final, score: 1.0 });
        }
        if (lower.includes('learn') || lower.includes('skill') || lower.includes('html') || lower.includes('javascript')) {
            const r = "I can help you learn skills like HTML, CSS, and JavaScript. Would you like a short tutorial, practice exercises, or to teach me specific Q&A?";
            const final = rephraseToGemini(r, message);
            if (session_id) sessions[session_id].push({ role: 'bot', text: final, ts: Date.now() });
            return res.json({ response: final, score: match.score });
        }
        const r = "I don't have a good answer yet — would you like to teach me? You can submit a short example response and I'll remember it.";
        const final = rephraseToGemini(r, message);
        if (session_id) sessions[session_id].push({ role: 'bot', text: final, ts: Date.now() });
        return res.json({ response: final, score: match.score });
    }

    const pair = knowledge[match.index];
    const finalResp = rephraseToGemini(pair.response, message);
    if (session_id) sessions[session_id].push({ role: 'bot', text: finalResp, ts: Date.now() });
    // also persist short chat session to file (append)
    try {
        const chatLog = { session_id: session_id || null, user: message, bot: finalResp, ts: Date.now(), matchedPrompt: pair.prompt };
        let arr = [];
        if (fs.existsSync(CHAT_SESSIONS_FILE)) arr = JSON.parse(fs.readFileSync(CHAT_SESSIONS_FILE, 'utf8')) || [];
        arr.push(chatLog);
        fs.writeFileSync(CHAT_SESSIONS_FILE, JSON.stringify(arr.slice(-500), null, 2), 'utf8');
    } catch (e) { console.warn('failed to persist chat log', e.message); }
    // return Gemini-styled response to frontend
    return res.json({ response: finalResp, score: match.score, matchedPrompt: pair.prompt });
});

app.post('/api/train', (req, res) => {
    const { prompt, response, variants } = req.body || {};
    if (!prompt || !response) return res.status(400).json({ error: 'prompt and response required' });
    const base = { prompt: String(prompt).trim(), response: String(response).trim() };
    const saved = [];
    // always save the base pair
    if (saveKnowledgePair(base)) saved.push(base);
    // if variants requested, generate simple paraphrases for prompt and response
    if (variants) {
        const generated = generateVariants(base.prompt, base.response, 3);
        generated.forEach(g => { if (saveKnowledgePair(g)) saved.push(g); });
    }
    return res.json({ ok: true, savedCount: saved.length, saved });
});

app.post('/api/feedback', (req, res) => {
    const { session_id, user_message, bot_response, helpful } = req.body || {};
    try {
        let arr = [];
        if (fs.existsSync(FEEDBACK_FILE)) arr = JSON.parse(fs.readFileSync(FEEDBACK_FILE, 'utf8')) || [];
        arr.push({ session_id: session_id || null, user_message, bot_response, helpful: !!helpful, ts: Date.now() });
        fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(arr.slice(-1000), null, 2), 'utf8');
        return res.json({ ok: true });
    } catch (e) {
        console.error('feedback save failed', e.message);
        return res.status(500).json({ ok: false });
    }
});

function generateVariants(prompt, response, count = 3) {
    // Very simple variant generator: replace words with synonyms and add polite suffixes
    const results = [];
    const pTokens = tokenize(prompt);
    for (let i = 0; i < count; i++) {
        const toks = pTokens.map(t => {
            if (SYNONYMS[t] && Math.random() < 0.4) {
                const opts = SYNONYMS[t];
                return opts[Math.floor(Math.random() * opts.length)];
            }
            return t;
        });
        let pVariant = toks.join(' ');
        if (Math.random() < 0.4) pVariant += ' please';
        const rVariant = response + (Math.random() < 0.3 ? ' Let me know if that helps.' : '');
        results.push({ prompt: pVariant, response: rVariant });
    }
    return results;
}

// Rephrase a response into a concise, assistant-like (Google Gemini style) format.
function rephraseToGemini(text, userMessage) {
    if (!text) return '';
    // Split into sentences
    const sentences = String(text).split(/(?<=[\.\?!])\s+/).map(s => s.trim()).filter(Boolean);
    // One-line summary: first sentence, shortened
    let oneLine = sentences.length ? sentences[0].replace(/\s+/g, ' ') : text.replace(/\s+/g, ' ');
    if (oneLine.length > 220) oneLine = oneLine.slice(0, 217) + '...';

    // Key points: up to 3 short sentences (trim long ones)
    const keyPoints = sentences.slice(0, 3).map(s => s.length > 140 ? s.slice(0,137) + '...' : s);

    // Next steps heuristics: look for instruction-like content; split by 'then', ',', or remaining sentences
    const instructionHints = ['start', 'begin', 'try', 'do', 'build', 'practice', 'step', 'first', 'next', 'then'];
    const lower = (userMessage || '').toLowerCase();
    let steps = [];
    // If user asked "how" or the response contains sequential sentences, create steps
    if (lower.includes('how') || sentences.length > 1) {
        // Use sentences as steps when they look actionable
        steps = sentences.slice(1, 5).map((s, i) => (s.length > 180 ? s.slice(0,177) + '...' : s));
        if (steps.length === 0 && keyPoints.length) steps = keyPoints.slice(0, 2);
    } else {
        // Attempt to pull short comma-separated fragments
        const fragments = text.split(',').map(s => s.trim()).filter(Boolean);
        if (fragments.length > 1) steps = fragments.slice(0, 3).map(s => s.length > 140 ? s.slice(0,137) + '...' : s);
    }

    // Build final formatted reply
    let out = oneLine;
    if (keyPoints.length) {
        out += '\n\nKey points:';
        keyPoints.forEach(k => out += `\n- ${k}`);
    }
    if (steps.length) {
        out += '\n\nSuggested next steps:';
        steps.forEach((s, i) => out += `\n${i+1}. ${s}`);
    }
    out += '\n\nIf you want more detail, ask me to expand any point.';
    return out;
}

app.get('/api/knowledge', (req, res) => res.json({ knowledge }));

// ensure data directory and file exists
(function ensureDataFile() {
    const dir = path.join(__dirname, 'data');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([
        { prompt: 'hello', response: 'Hello! I am Neon Bot — your local AI assistant. Ask me about learning skills, career advice, or how to gain experience.' },
        { prompt: 'how do i learn html', response: 'Start with basic tags: <html>, <head>, <body>, <h1>-<h6>, <p>, <a>. Build a small webpage and practice.' },
        { prompt: 'teach me javascript', response: 'Begin with variables, functions, and DOM manipulation. Try small exercises: alerts, console.log, and event listeners.' }
    ], null, 2), 'utf8');
    loadKnowledge();
})();

const PORT = process.env.PORT || 8001;
app.listen(PORT, '127.0.0.1', () => console.log(`Chatbot API running on http://127.0.0.1:${PORT}`));
