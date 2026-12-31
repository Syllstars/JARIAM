const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { parseCookies } = require("./csrf");

// Middleware d'authentification.
// Le token est lu dans le cookie HttpOnly `token` (navigateur) ou, à défaut,
// dans l'en-tête Authorization: Bearer (clients API, tests).
const auth = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const cookies = parseCookies(req);
  const token = (authHeader ? authHeader.replace("Bearer ", "").trim() : "") || cookies.token;

  if (!token) {
    return res.status(401).json({ error: "Accès refusé. Aucun token fourni." });
  }

  try {
    // Vérification du token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Vérification que l'utilisateur existe en base de données
    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ error: "Utilisateur non authentifié." });
    }

    // Un compte désactivé après l'émission du token ne doit plus être accepté (faille n°8).
    if (user.status === 'inactive') {
      return res.status(403).json({ error: "Compte désactivé." });
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: "Token invalide ou expiré." });
  }
};


// Middleware de gestion des rôles.
// Accepte un ou plusieurs rôles : hasRole("Admin"), hasRole("Admin", "Manager")
// ou hasRole(["Admin", "Manager"]). Le rôle est relu en base, jamais pris dans le token.
const hasRole = (...roles) => {
  const allowed = roles.flat();
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Utilisateur non authentifié." });
      }

      const user = await User.findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "Utilisateur non trouvé." });
      }

      if (!allowed.includes(user.role)) {
        return res.status(403).json({ error: "Accès interdit. Rôle insuffisant." });
      }

      next();
    } catch (err) {
      console.error("Erreur lors de la vérification du rôle:", err);
      res.status(500).json({ error: "Erreur interne du serveur." });
    }
  };
};

module.exports = {
  auth,
  hasRole,
};
