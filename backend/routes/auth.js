// src/backend/routes/auth.js

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Users = require('../models/user'); // Utilisation du modèle Sequelize
const { asyncWrapper } = require('../middleware/errors');


router.post("/login", asyncWrapper(async (req, res) => {

  const { username, password } = req.body;

  // Scope "withSecret" : indispensable pour lire le hash lors de la connexion,
  // car le hash est exclu par défaut du modèle.
  const user = await Users.scope('withSecret').findOne({ where: { username: username } });

  if (!user) {
    return res.status(405).json({ message: "Utilisateur non trouvé" });
  }
  
  const isMatch = await bcrypt.compare(password, user.hashed_password);
  
  if (!isMatch) {
    return res.status(406).json({ message: "Mot de passe incorrect" });
  }
  
  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: 604800 }
  );


  res.status(200).json({ token });
}));


// Route pour se déconnecter
router.post('/logout', asyncWrapper(async (req, res) => {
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
