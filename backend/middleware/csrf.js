const crypto = require('crypto');

// Parse l'en-tête Cookie en objet { nom: valeur }.
function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  return header.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return acc;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    acc[k] = decodeURIComponent(v);
    return acc;
  }, {});
}

const isProd = () => process.env.NODE_ENV === 'production';

// Options communes des cookies de session.
const cookieBase = () => ({
  sameSite: 'lax',
  secure: isProd(), // en-ligne (HTTPS) uniquement en production ; HTTP possible en local
  path: '/',
});

// Émet un jeton CSRF lisible par le frontend (patron « double-submit cookie »).
function issueCsrfToken(res) {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie('csrfToken', token, { ...cookieBase(), httpOnly: false });
  return token;
}

// Protection CSRF pour les requêtes authentifiées par cookie.
// - Ne s'applique qu'aux méthodes qui modifient l'état.
// - Ignorée s'il n'y a pas de cookie de session `token` : pas de cookie ambiant
//   (connexion, ou client API qui s'authentifie via Bearer) = pas de risque CSRF.
function csrfProtection(req, res, next) {
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  if (!mutating) return next();

  const cookies = parseCookies(req);
  if (!cookies.token) return next(); // pas de session par cookie -> rien à protéger

  const headerToken = req.headers['x-csrf-token'];
  if (!headerToken || headerToken !== cookies.csrfToken) {
    return res.status(403).json({ message: 'Jeton CSRF invalide ou manquant.' });
  }
  return next();
}

module.exports = { parseCookies, issueCsrfToken, csrfProtection, isProd, cookieBase };
