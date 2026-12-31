// src/routes/logs.js
//
// NOTE: logService est un logger Winston (fichiers), pas un stockage interrogeable.
// Il n'existe pas de modèle "Log" en base : ces routes CRUD n'ont aucun backing.
// Pour consulter les journaux applicatifs persistés, utiliser /admin/audit.
// Routes conservées mais désactivées proprement (501) plutôt que de planter (500).
// Candidat à suppression (voir audit catégorie 4).

const express = require('express');
const router = express.Router();
const { auth, hasRole } = require('../middleware/authentification');

const notImplemented = (req, res) =>
  res.status(501).json({
    message: "Route non implémentée. Utiliser /admin/audit pour les journaux persistés.",
  });

router.get('/', auth, hasRole('Admin'), notImplemented);
router.get('/:id', auth, hasRole('Admin'), notImplemented);
router.post('/', auth, hasRole('Admin'), notImplemented);
router.delete('/:id', auth, hasRole('Admin'), notImplemented);

module.exports = router;
