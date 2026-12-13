const Settings = require("../models/Settings");

const currentYear = () => String(new Date().getFullYear());

let cachedDefault = null;
let cachedAt = 0;
const CACHE_MS = 15_000;

async function readDefaultSession() {
  const now = Date.now();
  if (cachedDefault && now - cachedAt < CACHE_MS) return cachedDefault;
  try {
    const settings = await Settings.getSettings();
    cachedDefault =
      String(settings?.currentSession || currentYear()).trim() || currentYear();
    cachedAt = now;
  } catch {
    cachedDefault = cachedDefault || currentYear();
  }
  return cachedDefault;
}

// Resolves the active academic session for the request so every controller can
// scope reads/writes consistently. Priority:
//   1. x-academic-session header (set by the client sidebar selector)
//   2. academicSession / session query param
//   3. academicSession / session body field
//   4. Settings.currentSession (global default)
async function sessionContext(req, res, next) {
  try {
    const header = req.get("x-academic-session");
    const query = req.query && (req.query.academicSession || req.query.session);
    const body = req.body && (req.body.academicSession || req.body.session);
    let active = header || query || body;
    if (!active) active = await readDefaultSession();
    req.activeSession = String(active).trim() || currentYear();
  } catch {
    req.activeSession = currentYear();
  }
  next();
}

module.exports = sessionContext;
module.exports.readDefaultSession = readDefaultSession;
