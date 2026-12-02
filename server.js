// import express from 'express';
// import fs from 'fs';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import crypto from 'crypto';
// import { CRITERIA, defaultScores, sanitizeScores } from './src/config/criteria.js';

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// const app = express();
// app.set('trust proxy', 1);
// const PORT = process.env.PORT || 3000;
// const DATA_FILE = path.join(__dirname, 'leaderboard-data.json');

// app.use(express.json());

// // Load or initialize persistent JSON state
// let state = {
//     eventTitle: 'HackShpere',
//     judgePasscode: 'HacakShpere@2026@',
//     teams: []
// };

// if (fs.existsSync(DATA_FILE)) {
//     try {
//         state = { ...state, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) };
//     } catch (err) {
//         console.error('Failed to read saved data:', err);
//     }
// }

// // An environment variable (set it on Render) always wins over the saved file
// if (process.env.JUDGE_PASSCODE) state.judgePasscode = process.env.JUDGE_PASSCODE;

// // Migrate any older teams to the current marking criteria
// state.teams = (state.teams || []).map((t) => ({ ...t, scores: sanitizeScores(t.scores) }));

// // ---- passcode helpers: constant-time compare + simple brute-force limiter ----
// const sha = (v) => crypto.createHash('sha256').update(String(v)).digest();
// const passcodeMatches = (given) =>
//     typeof given === 'string' && crypto.timingSafeEqual(sha(given), sha(state.judgePasscode));

// const attempts = new Map(); // ip -> { count, resetAt }
// const WINDOW_MS = 5 * 60 * 1000;
// const MAX_FAILS = 10;
// const isBlocked = (ip) => {
//     const a = attempts.get(ip);
//     if (!a) return false;
//     if (Date.now() > a.resetAt) { attempts.delete(ip); return false; }
//     return a.count >= MAX_FAILS;
// };
// const recordFail = (ip) => {
//     const a = attempts.get(ip);
//     if (!a || Date.now() > a.resetAt) attempts.set(ip, { count: 1, resetAt: Date.now() + WINDOW_MS });
//     else a.count += 1;
// };

// const saveState = () => {
//     try {
//         fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
//     } catch (err) {
//         console.error('Failed to persist data:', err);
//     }
// };

// // Connected SSE (Server-Sent Events) clients for instant live updates
// const clients = new Set();
// const broadcastState = () => {
//     const payload = JSON.stringify({
//         eventTitle: state.eventTitle,
//         teams: state.teams
//     });
//     for (const res of clients) {
//         res.write(`data: ${payload}\n\n`);
//     }
// };

// // Middleware: Strictly block any write operation without the Judge Passcode
// const requireJudge = (req, res, next) => {
//     if (isBlocked(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
//     if (!passcodeMatches(req.headers['x-judge-passcode'])) {
//         recordFail(req.ip);
//         return res.status(401).json({ error: 'Unauthorized: Invalid Judge Passcode' });
//     }
//     next();
// };

// // Public Read-Only Endpoints (Participants can only access these)
// app.get('/api/state', (req, res) => {
//     res.json({ eventTitle: state.eventTitle, teams: state.teams });
// });

// app.get('/api/stream', (req, res) => {
//     res.setHeader('Content-Type', 'text/event-stream');
//     res.setHeader('Cache-Control', 'no-cache');
//     res.setHeader('Connection', 'keep-alive');
//     res.flushHeaders?.();

//     res.write(`data: ${JSON.stringify({ eventTitle: state.eventTitle, teams: state.teams })}\n\n`);
//     clients.add(res);

//     req.on('close', () => clients.delete(res));
// });

// // Judge Authentication & Protected Write Endpoints
// app.post('/api/judge/verify', (req, res) => {
//     if (isBlocked(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
//     if (passcodeMatches(req.body?.passcode)) {
//         attempts.delete(req.ip);
//         return res.json({ ok: true });
//     }
//     recordFail(req.ip);
//     return res.status(401).json({ error: 'Invalid Passcode' });
// });

// app.post('/api/teams', requireJudge, (req, res) => {
//     const { teamName, projectName = '', members = '', setAsEvaluating = false } = req.body;
//     if (!teamName?.trim()) return res.status(400).json({ error: 'Team name required' });

//     if (setAsEvaluating) {
//         state.teams = state.teams.map((t) => ({ ...t, isEvaluating: false }));
//     }

//     const newTeam = {
//         id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
//         teamName: teamName.trim(),
//         projectName: projectName.trim(),
//         members: members.trim(),
//         scores: defaultScores(),
//         isEvaluating: Boolean(setAsEvaluating),
//         updatedAt: Date.now()
//     };

//     state.teams.unshift(newTeam);
//     saveState();
//     broadcastState();
//     res.json(newTeam);
// });

// app.put('/api/teams/:id', requireJudge, (req, res) => {
//     const { id } = req.params;
//     const { teamName, projectName = '', members = '', scores = {}, isEvaluating = false } = req.body;
//     const cleanScores = sanitizeScores(scores); // never trust the client: clamp to each criterion's max

//     state.teams = state.teams.map((t) => {
//         if (t.id === id) {
//             return {
//                 ...t,
//                 teamName: teamName?.trim() || t.teamName,
//                 projectName: projectName.trim(),
//                 members: members.trim(),
//                 scores: cleanScores,
//                 isEvaluating: Boolean(isEvaluating),
//                 updatedAt: Date.now()
//             };
//         }
//         return isEvaluating ? { ...t, isEvaluating: false } : t;
//     });

//     saveState();
//     broadcastState();
//     res.json({ ok: true });
// });

// app.patch('/api/teams/:id/evaluating', requireJudge, (req, res) => {
//     const { id } = req.params;
//     const nextState = Boolean(req.body?.isEvaluating);

//     state.teams = state.teams.map((t) =>
//         t.id === id ? { ...t, isEvaluating: nextState } : { ...t, isEvaluating: false }
//     );

//     saveState();
//     broadcastState();
//     res.json({ ok: true });
// });

// app.delete('/api/teams/:id', requireJudge, (req, res) => {
//     state.teams = state.teams.filter((t) => t.id !== req.params.id);
//     saveState();
//     broadcastState();
//     res.json({ ok: true });
// });

// app.delete('/api/teams', requireJudge, (req, res) => {
//     state.teams = [];
//     saveState();
//     broadcastState();
//     res.json({ ok: true });
// });

// app.put('/api/settings', requireJudge, (req, res) => {
//     if (req.body?.eventTitle?.trim()) state.eventTitle = req.body.eventTitle.trim();
//     if (req.body?.newPasscode?.trim()) {
//         if (req.body.newPasscode.trim().length < 8) {
//             return res.status(400).json({ error: 'Passcode must be at least 8 characters' });
//         }
//         state.judgePasscode = req.body.newPasscode.trim();
//     }
//     saveState();
//     broadcastState();
//     res.json({ ok: true });
// });

// // Serve built React frontend in production on Render
// const distPath = path.join(__dirname, 'dist');
// app.use(express.static(distPath));
// app.get('*', (req, res) => {
//     res.sendFile(path.join(distPath, 'index.html'));
// });

// app.listen(PORT, () => {
//     console.log(`HackShpere Live Server running on port ${PORT}`);
// });



import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { Redis } from '@upstash/redis';
import { CRITERIA, defaultScores, sanitizeScores } from './src/config/criteria.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'leaderboard-data.json');
const STATE_KEY = 'hacksphere:state';

// Uses UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from Render Environment Variables
const useRedis = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
const redis = useRedis ? Redis.fromEnv() : null;

app.use(express.json());

// Default initial state
let state = {
    eventTitle: 'HackSphere',
    judgePasscode: 'HacakShpere@2026@',
    teams: []
};

async function initState() {
    if (useRedis) {
        try {
            const saved = await redis.get(STATE_KEY);
            if (saved && typeof saved === 'object') {
                state = { ...state, ...saved };
            } else {
                await redis.set(STATE_KEY, state);
            }
            console.log('Loaded state from Upstash Redis');
        } catch (err) {
            console.error('Failed to read from Upstash Redis:', err);
        }
    } else if (fs.existsSync(DATA_FILE)) {
        // Local fallback when running on your laptop without Redis env vars
        try {
            state = { ...state, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) };
        } catch (err) {
            console.error('Failed to read local saved data:', err);
        }
    }

    // An environment variable (set it on Render) always wins over saved passcode
    if (process.env.JUDGE_PASSCODE) state.judgePasscode = process.env.JUDGE_PASSCODE;

    // Normalize legacy spelling if still stored from before
    if (state.eventTitle === 'HackShpere') state.eventTitle = 'HackSphere';

    // Migrate any older teams to the current marking criteria
    state.teams = (state.teams || []).map((t) => ({ ...t, scores: sanitizeScores(t.scores) }));
}

const saveState = async () => {
    try {
        if (useRedis) {
            await redis.set(STATE_KEY, state);
        } else {
            fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
        }
    } catch (err) {
        console.error('Failed to persist data:', err);
    }
};

// ---- passcode helpers: constant-time compare + simple brute-force limiter ----
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest();
const passcodeMatches = (given) =>
    typeof given === 'string' && crypto.timingSafeEqual(sha(given), sha(state.judgePasscode));

const attempts = new Map(); // ip -> { count, resetAt }
const WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILS = 10;
const isBlocked = (ip) => {
    const a = attempts.get(ip);
    if (!a) return false;
    if (Date.now() > a.resetAt) { attempts.delete(ip); return false; }
    return a.count >= MAX_FAILS;
};
const recordFail = (ip) => {
    const a = attempts.get(ip);
    if (!a || Date.now() > a.resetAt) attempts.set(ip, { count: 1, resetAt: Date.now() + WINDOW_MS });
    else a.count += 1;
};

// Connected SSE (Server-Sent Events) clients for instant live updates
const clients = new Set();
const broadcastState = () => {
    const payload = JSON.stringify({
        eventTitle: state.eventTitle,
        teams: state.teams
    });
    for (const res of clients) {
        res.write(`data: ${payload}\n\n`);
    }
};

// Middleware: Strictly block any write operation without the Judge Passcode
const requireJudge = (req, res, next) => {
    if (isBlocked(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
    if (!passcodeMatches(req.headers['x-judge-passcode'])) {
        recordFail(req.ip);
        return res.status(401).json({ error: 'Unauthorized: Invalid Judge Passcode' });
    }
    next();
};

// Public Read-Only Endpoints (Participants can only access these)
app.get('/api/state', (req, res) => {
    res.json({ eventTitle: state.eventTitle, teams: state.teams });
});

app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`data: ${JSON.stringify({ eventTitle: state.eventTitle, teams: state.teams })}\n\n`);
    clients.add(res);

    req.on('close', () => clients.delete(res));
});

// Judge Authentication & Protected Write Endpoints
app.post('/api/judge/verify', (req, res) => {
    if (isBlocked(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
    if (passcodeMatches(req.body?.passcode)) {
        attempts.delete(req.ip);
        return res.json({ ok: true });
    }
    recordFail(req.ip);
    return res.status(401).json({ error: 'Invalid Passcode' });
});

app.post('/api/teams', requireJudge, async (req, res) => {
    const { teamName, projectName = '', members = '', setAsEvaluating = false } = req.body;
    if (!teamName?.trim()) return res.status(400).json({ error: 'Team name required' });

    if (setAsEvaluating) {
        state.teams = state.teams.map((t) => ({ ...t, isEvaluating: false }));
    }

    const newTeam = {
        id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        teamName: teamName.trim(),
        projectName: projectName.trim(),
        members: members.trim(),
        scores: defaultScores(),
        isEvaluating: Boolean(setAsEvaluating),
        updatedAt: Date.now()
    };

    state.teams.unshift(newTeam);
    await saveState();
    broadcastState();
    res.json(newTeam);
});

app.put('/api/teams/:id', requireJudge, async (req, res) => {
    const { id } = req.params;
    const { teamName, projectName = '', members = '', scores = {}, isEvaluating = false } = req.body;
    const cleanScores = sanitizeScores(scores); // never trust the client: clamp to each criterion's max

    state.teams = state.teams.map((t) => {
        if (t.id === id) {
            return {
                ...t,
                teamName: teamName?.trim() || t.teamName,
                projectName: projectName.trim(),
                members: members.trim(),
                scores: cleanScores,
                isEvaluating: Boolean(isEvaluating),
                updatedAt: Date.now()
            };
        }
        return isEvaluating ? { ...t, isEvaluating: false } : t;
    });

    await saveState();
    broadcastState();
    res.json({ ok: true });
});

app.patch('/api/teams/:id/evaluating', requireJudge, async (req, res) => {
    const { id } = req.params;
    const nextState = Boolean(req.body?.isEvaluating);

    state.teams = state.teams.map((t) =>
        t.id === id ? { ...t, isEvaluating: nextState } : { ...t, isEvaluating: false }
    );

    await saveState();
    broadcastState();
    res.json({ ok: true });
});

app.delete('/api/teams/:id', requireJudge, async (req, res) => {
    state.teams = state.teams.filter((t) => t.id !== req.params.id);
    await saveState();
    broadcastState();
    res.json({ ok: true });
});

app.delete('/api/teams', requireJudge, async (req, res) => {
    state.teams = [];
    await saveState();
    broadcastState();
    res.json({ ok: true });
});

app.put('/api/settings', requireJudge, async (req, res) => {
    if (req.body?.eventTitle?.trim()) state.eventTitle = req.body.eventTitle.trim();
    if (req.body?.newPasscode?.trim()) {
        if (req.body.newPasscode.trim().length < 8) {
            return res.status(400).json({ error: 'Passcode must be at least 8 characters' });
        }
        state.judgePasscode = req.body.newPasscode.trim();
    }
    await saveState();
    broadcastState();
    res.json({ ok: true });
});

// Serve built React frontend in production on Render
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
});

await initState();

app.listen(PORT, () => {
    console.log(`HackSphere Live Server running on port ${PORT} (storage: ${useRedis ? 'Upstash Redis' : 'local file'})`);
});
