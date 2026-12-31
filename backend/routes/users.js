// src/routes/users.js

const express = require('express');
const router = express.Router();
const User = require('../models/user');
const { auth, hasRole } = require('../middleware/authentification');
const { createUser, getAllUsers, getUserById, updateUser, deleteUser } = require('../services/userService');
const { validateUser, validateUserUpdate } = require('../middleware/dataProcessing');
const { asyncWrapper } = require('../middleware/errors');

// Autorise l'accès si l'utilisateur agit sur son propre compte ou s'il est Admin.
// Le rôle est relu en base (jamais pris dans le token) pour résister à un jeton forgé.
const selfOrAdmin = asyncWrapper(async (req, res, next) => {
  const me = await User.findByPk(req.user.id);
  if (!me) {
    return res.status(401).json({ error: 'Utilisateur non authentifié.' });
  }
  if (String(me.id) === String(req.params.id) || me.role === 'Admin') {
    req.me = me;
    return next();
  }
  return res.status(403).json({ message: 'Accès interdit.' });
});

// Route pour récupérer tous les utilisateurs (Admin uniquement)
router.get('/', auth, hasRole('Admin'), asyncWrapper(async (req, res) => {
  const users = await getAllUsers();
  res.status(200).json(users);
}));

// Route pour récupérer un utilisateur par son ID (soi-même ou Admin)
router.get('/:id', auth, selfOrAdmin, asyncWrapper(async (req, res) => {
  const user = await getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.status(200).json(user);
}));

// Route pour créer un nouvel utilisateur (Admin uniquement)
router.post('/create', auth, hasRole('Admin'), validateUser, asyncWrapper(async (req, res) => {
  const newUser = await createUser(req.body);
  res.status(201).json(newUser);
}));

// Route pour mettre à jour un utilisateur (soi-même ou Admin)
router.put('/:id', auth, selfOrAdmin, validateUserUpdate, asyncWrapper(async (req, res) => {
  // Un utilisateur non-admin ne peut pas changer son propre rôle ni son statut.
  if (req.me.role !== 'Admin') {
    delete req.body.role;
    delete req.body.status;
  }
  const updatedUser = await updateUser(req.params.id, req.body);
  if (!updatedUser) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.status(200).json(updatedUser);
}));

// Route pour supprimer un utilisateur (Admin uniquement)
router.delete('/:id', auth, hasRole('Admin'), asyncWrapper(async (req, res) => {
  const deletedUser = await deleteUser(req.params.id);
  if (!deletedUser) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.status(204).send();
}));

module.exports = router;
