// src/routes/security.js
//
// NOTE: securityService n'expose pas authenticateUser/authorizeUser.
// La connexion est gérée par /login (routes/auth.js) et l'autorisation par
// le middleware hasRole. Ces routes faisaient doublon et plantaient (500).
// Conservées mais désactivées proprement (501). Candidat à suppression (cat. 4).

const express = require('express');
const router = express.Router();
const { auth, hasRole } = require('../middleware/authentification');

// La connexion réelle est sur POST /login (routes/auth.js)
router.post('/login', (req, res) =>
  res.status(501).json({ message: "Utiliser POST /login pour l'authentification." })
);

// L'autorisation est assurée par le middleware hasRole sur chaque route protégée
router.post('/authorize', auth, hasRole('Admin'), (req, res) =>
  res.status(501).json({ message: "L'autorisation est gérée par le middleware hasRole." })
);

module.exports = router;
