// src/backend/routes/auth.js

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Users = require('../models/user'); // Utilisation du modèle Sequelize
const { asyncWrapper } = require('../middleware/errors');
const { issueCsrfToken, cookieBase } = require('../middleware/csrf');

// Hash factice : on compare toujours un mot de passe à un hash, même quand le
// pseudo n'existe pas, pour que le temps de réponse ne révèle pas son existence
// (faille n°7, partie « timing »).
const DUMMY_HASH = bcrypt.hashSync('indisponible', 10);

// Durée de vie de l'access token : 24 h au lieu de 7 jours (faille n°8).
const TOKEN_TTL = 24 * 60 * 60;


router.post("/login", asyncWrapper(async (req, res) => {

  const { username, password } = req.body;

  // Scope "withSecret" : indispensable pour lire le hash lors de la connexion,
  // car le hash est exclu par défaut du modèle.
  const user = await Users.scope('withSecret').findOne({ where: { username: username } });

  // Comparaison systématique (même sans utilisateur) pour un temps constant.
  const isMatch = await bcrypt.compare(
    password || '',
    user ? user.hashed_password : DUMMY_HASH
  );

  // Réponse 401 unique : ne distingue pas « pseudo inconnu » de
  // « mot de passe incorrect », pour empêcher l'énumération des comptes (faille n°7).
  if (!user || !isMatch) {
    return res.status(401).json({ message: "Identifiants invalides" });
  }

  // Compte désactivé : refuser la connexion (faille n°8).
  if (user.status === 'inactive') {
    return res.status(403).json({ message: "Compte désactivé" });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );

  // Session navigateur : le jeton part dans un cookie HttpOnly (illisible par le
  // JavaScript, donc à l'abri d'un vol par XSS — faille n°11). Un cookie CSRF
  // lisible accompagne la session (double-submit).
  res.cookie('token', token, { ...cookieBase(), httpOnly: true, maxAge: TOKEN_TTL * 1000 });
  issueCsrfToken(res);

  // Le jeton reste aussi dans le corps pour les clients API/tests (le navigateur,
  // lui, s'appuie sur le cookie). `user` permet au frontend de connaître l'identité
  // sans lire le jeton.
  res.status(200).json({
    token,
    user: { id: user.id, username: user.username, role: user.role },
  });
}));


// Route pour se déconnecter.
// ponytail: révocation serveur non implémentée (JWT sans état). Le token reste
// techniquement valable jusqu'à expiration (24 h). Pour une vraie révocation à
// la déconnexion, ajouter un `token_valid_after` par utilisateur (ou une liste
// de révocation) vérifié dans le middleware auth.
router.post('/logout', asyncWrapper(async (req, res) => {
  // Suppression des cookies de session côté navigateur.
  res.clearCookie('token', { ...cookieBase(), httpOnly: true });
  res.clearCookie('csrfToken', { ...cookieBase(), httpOnly: false });
  res.status(200).json({ message: 'Successfully logged out' });
}));

// Route pour rafraîchir le token
// NOTE: aucun mécanisme de refresh token n'est implémenté (login n'émet qu'un
// access token). Route conservée mais désactivée proprement (501) plutôt que
// de renvoyer un 500 trompeur. À implémenter en cat. 3 (cycle de vie des tokens).
router.post('/refresh', (req, res) => {
  res.status(501).json({ message: "Rafraîchissement de token non implémenté." });
});

module.exports = router;
