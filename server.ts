import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';

// ── Configuration ─────────────────────────────────────────────────────────────
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'server_data');

const JWT_SECRET = (() => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (IS_PRODUCTION) {
    console.warn('[warning] JWT_SECRET is not set. Using a random per-process secret; sessions will reset on restart.');
  }
  return crypto.randomBytes(48).toString('hex');
})();

console.log('Server Data Directory:', DATA_DIR);

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const APPLICANTS_FILE = path.join(DATA_DIR, 'applicants.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

function initFile(file: string, data: unknown) {
  try {
    const dir = path.dirname(file);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(data, null, 2));
    }
  } catch (err) {
    console.error(`CRITICAL: Failed to initialize file ${file}:`, err);
  }
}

// ── Password hashing ──────────────────────────────────────────────────────────
// Format: "<32 hex char salt>$<sha256(salt + password)>".
// Must stay compatible with desktop_version/data_manager.py so both clients can
// authenticate against the same users.json file.
const HASH_PATTERN = /^[0-9a-f]{32}\$[0-9a-f]{64}$/;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashed = crypto.createHash('sha256').update(salt + password).digest('hex');
  return `${salt}$${hashed}`;
}

function verifyPassword(stored: string, input: string): boolean {
  if (typeof stored !== 'string' || typeof input !== 'string') return false;
  if (!HASH_PATTERN.test(stored)) {
    // Legacy plaintext entry: compare directly, it is migrated on next read.
    return stored === input;
  }
  const [salt, hashed] = stored.split('$');
  const check = crypto.createHash('sha256').update(salt + input).digest('hex');
  const a = Buffer.from(check, 'hex');
  const b = Buffer.from(hashed, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function migrateUsers(users: any[]): boolean {
  let changed = false;
  for (const user of users) {
    if (typeof user.password === 'string' && !HASH_PATTERN.test(user.password)) {
      user.password = hashPassword(user.password);
      changed = true;
    }
  }
  return changed;
}

// ── Default seed data ─────────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  EDU_SCORES: { 'High School': 10, Vocational: 20, "Bachelor's": 40, "Master's": 55, Doctorate: 70 },
  EXP_SCORES: { '0 years': 0, '1-2 years': 10, '3-5 years': 20, '6-10 years': 30, '10+ years': 40 },
  SKILL_PTS: 5,
  CERT_PTS: 5,
  QUALIFIED_MIN: 80,
  FOR_REVIEW_MIN: 50,
  POSITIONS: [
    'Junior Software Developer', 'Network Engineer', 'IT Support Specialist',
    'Cybersecurity Analyst', 'Database Administrator', 'Systems Analyst', 'Project Manager (IT)',
  ],
  SKILLS_LIST: [
    'Python', 'Java', 'C++', 'JavaScript', 'HTML/CSS', 'SQL', 'Networking',
    'Cybersecurity', 'Database Admin', 'Web Development', 'Mobile Development',
    'Cloud Computing', 'Machine Learning', 'Data Analysis', 'System Administration',
  ],
  CERTS_LIST: [
    'CCNA', 'CompTIA A+', 'CompTIA Security+', 'AWS Certified', 'PMP',
    'TESDA NC II', 'Oracle Certified', 'Microsoft Certified', 'Google IT Support', 'Cisco CCNP',
  ],
  POSITION_RELEVANCE: {
    'Junior Software Developer': {
      relevant_skills: ['Python', 'Java', 'JavaScript', 'HTML/CSS', 'Web Development', 'Mobile Development', 'SQL'],
      relevant_certs: ['Google IT Support', 'AWS Certified', 'Microsoft Certified'],
    },
    'Network Engineer': {
      relevant_skills: ['Networking', 'Cybersecurity', 'System Administration', 'Cloud Computing'],
      relevant_certs: ['CCNA', 'Cisco CCNP', 'CompTIA Security+'],
    },
    'IT Support Specialist': {
      relevant_skills: ['Networking', 'System Administration', 'HTML/CSS', 'Cybersecurity'],
      relevant_certs: ['CompTIA A+', 'Google IT Support', 'TESDA NC II'],
    },
    'Cybersecurity Analyst': {
      relevant_skills: ['Cybersecurity', 'Networking', 'Python', 'Cloud Computing'],
      relevant_certs: ['CompTIA Security+', 'CCNA', 'Cisco CCNP'],
    },
    'Database Administrator': {
      relevant_skills: ['SQL', 'Database Admin', 'Python', 'Data Analysis'],
      relevant_certs: ['Oracle Certified', 'Microsoft Certified', 'AWS Certified'],
    },
    'Systems Analyst': {
      relevant_skills: ['SQL', 'Data Analysis', 'Python', 'Web Development', 'System Administration'],
      relevant_certs: ['Microsoft Certified', 'AWS Certified', 'PMP'],
    },
    'Project Manager (IT)': {
      relevant_skills: ['Data Analysis', 'Cloud Computing', 'System Administration'],
      relevant_certs: ['PMP', 'AWS Certified', 'Microsoft Certified'],
    },
  },
};

const DEFAULT_USERS = [
  { userID: 1, username: 'admin', password: 'admin123', role: 'Admin', fullName: 'HR Administrator' },
  { userID: 2, username: 'hrstaff', password: 'staff123', role: 'Staff', fullName: 'HR Staff Member' },
];

const DEFAULT_APPLICANTS = [
  {
    applicantID: 1001, firstName: 'Maria', lastName: 'Santos', age: 24, gender: 'Female',
    contact: '09171234567', email: 'maria.santos@email.com', position: 'Junior Software Developer',
    education: "Bachelor's", experience: '1-2 years', skills: ['Python', 'JavaScript', 'HTML/CSS'],
    certifications: ['Google IT Support'], score: 90, status: 'Qualified', dateApplied: '2025-01-10',
  },
  {
    applicantID: 1002, firstName: 'Juan', lastName: 'Dela Cruz', age: 30, gender: 'Male',
    contact: '09181234567', email: 'juan.dc@email.com', position: 'Network Engineer',
    education: "Bachelor's", experience: '3-5 years', skills: ['Networking', 'Cybersecurity', 'CCNA'],
    certifications: ['CCNA', 'CompTIA Security+'], score: 105, status: 'Qualified', dateApplied: '2025-01-11',
  },
  {
    applicantID: 1003, firstName: 'Ana', lastName: 'Reyes', age: 27, gender: 'Female',
    contact: '09191234567', email: 'ana.reyes@email.com', position: 'Database Administrator',
    education: "Master's", experience: '3-5 years', skills: ['SQL', 'Database Admin', 'Python'],
    certifications: ['Oracle Certified', 'Microsoft Certified'], score: 125, status: 'Qualified', dateApplied: '2025-01-12',
  },
];

initFile(CONFIG_FILE, DEFAULT_CONFIG);
initFile(USERS_FILE, DEFAULT_USERS);
initFile(APPLICANTS_FILE, DEFAULT_APPLICANTS);

// ── JSON storage helpers ──────────────────────────────────────────────────────
function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function loadJSON(file: string) {
  let attempts = 0;
  const maxAttempts = 5;
  while (attempts < maxAttempts) {
    try {
      if (!fs.existsSync(file)) {
        return [];
      }
      const data = fs.readFileSync(file, 'utf-8');
      return JSON.parse(data);
    } catch (err: any) {
      if (err.code === 'EBUSY' || err.code === 'EPERM') {
        attempts++;
        sleepSync(50);
        continue;
      }
      console.error(`Error loading JSON from ${file}:`, err);
      return [];
    }
  }
  return [];
}

function saveJSON(file: string, data: unknown) {
  let attempts = 0;
  const maxAttempts = 5;
  const tmp = `${file}.tmp`;
  while (attempts < maxAttempts) {
    try {
      // Write to a temp file first so readers never observe a half-written file.
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
      fs.renameSync(tmp, file);
      return;
    } catch (err: any) {
      if (err.code === 'EBUSY' || err.code === 'EPERM') {
        attempts++;
        sleepSync(50);
        continue;
      }
      console.error(`Error saving JSON to ${file}:`, err);
      try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
      return;
    }
  }
}

function loadUsers() {
  const users = loadJSON(USERS_FILE);
  if (Array.isArray(users) && migrateUsers(users)) {
    saveJSON(USERS_FILE, users);
  }
  return Array.isArray(users) ? users : [];
}

// Initial migration on startup (hashes legacy plaintext passwords)
loadUsers();

// ── Scoring logic ─────────────────────────────────────────────────────────────
function computeScore(app: any, config: any) {
  if (!config) return { score: 0, status: 'Draft' };

  const eduScores = config.EDU_SCORES || {};
  const expScores = config.EXP_SCORES || {};
  const skillPts = config.SKILL_PTS || 0;
  const certPts = config.CERT_PTS || 0;
  const qualifiedMin = config.QUALIFIED_MIN || 80;
  const forReviewMin = config.FOR_REVIEW_MIN || 50;

  const education = app.education || '';
  const experience = app.experience || '';
  const position = app.position || '';
  const skills = Array.isArray(app.skills) ? app.skills : [];
  const certs = Array.isArray(app.certifications) ? app.certifications : [];

  let score = (eduScores[education] || 0) + (expScores[experience] || 0);

  const relevance = (config.POSITION_RELEVANCE && config.POSITION_RELEVANCE[position]) || {};
  const relSkills = new Set(relevance.relevant_skills || []);
  const relCerts = new Set(relevance.relevant_certs || []);

  skills.forEach((skill: string) => {
    score += relSkills.has(skill) ? skillPts * 2 : skillPts;
  });

  certs.forEach((cert: string) => {
    score += relCerts.has(cert) ? certPts * 2 : certPts;
  });

  let status = 'Disqualified';
  if (score >= qualifiedMin) status = 'Qualified';
  else if (score >= forReviewMin) status = 'For Review';

  return { score, status };
}

// ── Input validation ──────────────────────────────────────────────────────────
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean);
}

/** Whitelist applicant fields so clients cannot inject score/status/ID fields. */
function sanitizeApplicantInput(body: any) {
  const age = Number(body.age);
  const applicant = {
    firstName: typeof body.firstName === 'string' ? body.firstName.trim() : '',
    lastName: typeof body.lastName === 'string' ? body.lastName.trim() : '',
    age,
    gender: typeof body.gender === 'string' ? body.gender.trim() : '',
    contact: typeof body.contact === 'string' ? body.contact.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim() : '',
    position: typeof body.position === 'string' ? body.position.trim() : '',
    education: typeof body.education === 'string' ? body.education.trim() : '',
    experience: typeof body.experience === 'string' ? body.experience.trim() : '',
    skills: sanitizeStringArray(body.skills),
    certifications: sanitizeStringArray(body.certifications),
  };

  if (!applicant.firstName || !applicant.lastName) return { error: 'First name and last name are required.' };
  if (!Number.isInteger(age) || age < 18 || age > 70) return { error: 'Age must be a whole number between 18 and 70.' };
  if (!applicant.email || !EMAIL_PATTERN.test(applicant.email)) return { error: 'A valid email address is required.' };
  if (!applicant.position || !applicant.education || !applicant.experience) {
    return { error: 'Position, education, and experience are required.' };
  }

  return { applicant };
}

// ── Server ────────────────────────────────────────────────────────────────────
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  interface AuthenticatedRequest extends Request {
    user?: any;
  }

  const cookieOptions = (req: Request) => {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const isHttps = req.secure || forwardedProto === 'https' || process.env.COOKIE_SECURE === 'true';
    return {
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax' as const,
      path: '/',
    };
  };

  const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ error: 'Session expired or not logged in' });
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        return res.status(401).json({ error: 'Invalid session' });
      }
      req.user = user;
      next();
    });
  };

  const isAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Administrator privileges required' });
    }
    next();
  };

  // ── Auth routes ─────────────────────────────────────────────────────────────
  app.post('/api/login', (req: Request, res: Response) => {
    const { username, password } = req.body || {};
    if (!isNonEmptyString(username) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const users = loadUsers();
    const user = users.find((u: any) => u.username === username.trim());

    if (!user || !verifyPassword(user.password, password)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { userID: user.userID, username: user.username, role: user.role, fullName: user.fullName },
      JWT_SECRET,
      { expiresIn: '24h' },
    );

    res.cookie('token', token, { ...cookieOptions(req), maxAge: 24 * 60 * 60 * 1000 });
    res.json({ user: { userID: user.userID, username: user.username, role: user.role, fullName: user.fullName } });
  });

  app.post('/api/logout', (req: Request, res: Response) => {
    res.clearCookie('token', cookieOptions(req));
    res.json({ message: 'Logged out' });
  });

  app.get('/api/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // ── Config ──────────────────────────────────────────────────────────────────
  app.get('/api/config', authenticateToken, (_req: Request, res: Response) => {
    res.json(loadJSON(CONFIG_FILE));
  });

  // ── Applicants ──────────────────────────────────────────────────────────────
  app.get('/api/applicants', authenticateToken, (_req: AuthenticatedRequest, res: Response) => {
    res.json(loadJSON(APPLICANTS_FILE));
  });

  app.post('/api/applicants', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const { applicant, error } = sanitizeApplicantInput(req.body || {});
    if (error || !applicant) return res.status(400).json({ error });

    const applicants = loadJSON(APPLICANTS_FILE);
    const config = loadJSON(CONFIG_FILE);
    const newApplicant = {
      ...applicant,
      applicantID: applicants.length > 0 ? Math.max(...applicants.map((a: any) => a.applicantID)) + 1 : 1001,
      dateApplied: new Date().toISOString().split('T')[0],
      ...computeScore(applicant, config),
    };

    applicants.push(newApplicant);
    saveJSON(APPLICANTS_FILE, applicants);
    console.log('Added applicant', newApplicant.applicantID);
    res.status(201).json(newApplicant);
  });

  app.put('/api/applicants/:id', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid applicant ID' });

    const applicants = loadJSON(APPLICANTS_FILE);
    const index = applicants.findIndex((a: any) => a.applicantID === id);
    if (index === -1) return res.status(404).json({ error: 'Applicant not found' });

    const { applicant, error } = sanitizeApplicantInput(req.body || {});
    if (error || !applicant) return res.status(400).json({ error });

    const config = loadJSON(CONFIG_FILE);
    const updated = {
      ...applicant,
      applicantID: id,
      dateApplied: applicants[index].dateApplied || new Date().toISOString().split('T')[0],
      ...computeScore(applicant, config),
    };

    applicants[index] = updated;
    saveJSON(APPLICANTS_FILE, applicants);
    res.json(updated);
  });

  app.delete('/api/applicants/:id', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid applicant ID' });

    const applicants = loadJSON(APPLICANTS_FILE);
    const filtered = applicants.filter((a: any) => a.applicantID !== id);
    if (filtered.length === applicants.length) return res.status(404).json({ error: 'Applicant not found' });

    saveJSON(APPLICANTS_FILE, filtered);
    res.json({ message: 'Deleted' });
  });

  app.get('/api/stats', authenticateToken, (_req: AuthenticatedRequest, res: Response) => {
    const applicants = loadJSON(APPLICANTS_FILE);
    const total = applicants.length;
    const qualified = applicants.filter((a: any) => a.status === 'Qualified').length;
    const forReview = applicants.filter((a: any) => a.status === 'For Review').length;
    const disqualified = applicants.filter((a: any) => a.status === 'Disqualified').length;
    res.json({ total, qualified, forReview, disqualified });
  });

  // ── User management (Admin only) ────────────────────────────────────────────
  app.get('/api/users', authenticateToken, isAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const users = loadUsers().map((u: any) => {
      const { password, ...rest } = u;
      return rest;
    });
    res.json(users);
  });

  app.post('/api/users', authenticateToken, isAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { username, password, role, fullName } = req.body || {};
    if (!isNonEmptyString(username) || !isNonEmptyString(password) || !isNonEmptyString(role) || !isNonEmptyString(fullName)) {
      return res.status(400).json({ error: 'All fields (username, password, role, fullName) are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (role !== 'Admin' && role !== 'Staff') {
      return res.status(400).json({ error: 'Role must be either Admin or Staff.' });
    }

    const users = loadUsers();
    const trimmedUsername = username.trim();
    if (users.find((u: any) => u.username === trimmedUsername)) {
      return res.status(400).json({ error: 'Username already exists.' });
    }

    const newUser = {
      userID: users.length > 0 ? Math.max(...users.map((u: any) => u.userID)) + 1 : 1,
      username: trimmedUsername,
      password: hashPassword(password),
      role,
      fullName: fullName.trim(),
    };
    users.push(newUser);
    saveJSON(USERS_FILE, users);
    const { password: _, ...rest } = newUser;
    res.status(201).json(rest);
  });

  app.delete('/api/users/:id', authenticateToken, isAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid user ID' });
    if (id === 1) return res.status(400).json({ error: 'Primary administrator cannot be deleted.' });

    const users = loadUsers();
    const filtered = users.filter((u: any) => u.userID !== id);
    if (filtered.length === users.length) return res.status(404).json({ error: 'User not found' });

    saveJSON(USERS_FILE, filtered);
    res.json({ message: 'User deleted' });
  });

  app.post('/api/users/:id/reset', authenticateToken, isAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid user ID' });

    const { newPassword } = req.body || {};
    if (!isNonEmptyString(newPassword)) return res.status(400).json({ error: 'New password is required.' });
    if (newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters long.' });

    const users = loadUsers();
    const index = users.findIndex((u: any) => u.userID === id);
    if (index === -1) return res.status(404).json({ error: 'User not found' });

    users[index].password = hashPassword(newPassword);
    saveJSON(USERS_FILE, users);
    res.json({ message: 'Password reset successful' });
  });

  // Unknown API routes return JSON 404 instead of the SPA HTML.
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  // ── Frontend ────────────────────────────────────────────────────────────────
  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
