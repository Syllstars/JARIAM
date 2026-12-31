// src/routes/notifications.js

const express = require('express');
const router = express.Router();
const Notification = require('../models/notification');
const { auth, hasRole } = require('../middleware/authentification');
const { asyncWrapper } = require('../middleware/errors');

// Route pour récupérer ses notifications (l'admin voit tout, l'utilisateur les siennes)
router.get('/', auth, asyncWrapper(async (req, res) => {
  const where = req.user.role === 'Admin' ? {} : { userId: req.user.id };
  const notifications = await Notification.findAll({ where, order: [['createdAt', 'DESC']] });
  res.status(200).json(notifications);
}));

// Route pour récupérer une notification spécifique par son ID
router.get('/:id', auth, asyncWrapper(async (req, res) => {
  const notification = await Notification.findByPk(req.params.id);
  if (!notification) {
    return res.status(404).json({ message: 'Notification not found' });
  }
  if (req.user.role !== 'Admin' && notification.userId !== req.user.id) {
    return res.status(403).json({ message: 'Accès refusé' });
  }
  res.status(200).json(notification);
}));

// Route pour créer une nouvelle notification (réservée aux administrateurs)
router.post('/', auth, hasRole('Admin'), asyncWrapper(async (req, res) => {
  const { userId, message, type } = req.body;
  const newNotification = await Notification.create({ userId, message, type });
  res.status(201).json(newNotification);
}));

// Route pour supprimer une notification (réservée aux administrateurs)
router.delete('/:id', auth, hasRole('Admin'), asyncWrapper(async (req, res) => {
  const deleted = await Notification.destroy({ where: { id: req.params.id } });
  if (!deleted) {
    return res.status(404).json({ message: 'Notification not found to delete' });
  }
  res.status(200).json({ message: 'Notification deleted successfully' });
}));

module.exports = router;
