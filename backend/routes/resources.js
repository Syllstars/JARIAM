// src/routes/resources.js

const express = require('express');
const router = express.Router();
const Resource = require('../models/resource');
const {
  getAllResources,
  addResource,
  updateResource,
  deleteResource,
} = require('../services/resourceService');
const { auth, hasRole } = require('../middleware/authentification');
const { asyncWrapper } = require('../middleware/errors');

// Route pour récupérer toutes les ressources
router.get('/', auth, asyncWrapper(async (req, res) => {
  const resources = await getAllResources();
  res.status(200).json(resources);
}));

// Route pour récupérer une ressource spécifique par son ID
router.get('/:id', auth, asyncWrapper(async (req, res) => {
  const resource = await Resource.findByPk(req.params.id);
  if (!resource) {
    return res.status(404).json({ message: 'Resource not found' });
  }
  res.status(200).json(resource);
}));

// Route pour créer une nouvelle ressource
router.post('/', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const newResource = await addResource(req.body);
  res.status(201).json(newResource);
}));

// Route pour mettre à jour une ressource existante
router.put('/:id', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const updatedResource = await updateResource(req.params.id, req.body);
  if (!updatedResource) {
    return res.status(404).json({ message: 'Resource not found to update' });
  }
  res.status(200).json(updatedResource);
}));

// Route pour supprimer une ressource
router.delete('/:id', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  // deleteResource lève une erreur si la ressource est introuvable (gérée par errorHandler)
  await deleteResource(req.params.id);
  res.status(200).json({ message: 'Resource deleted successfully' });
}));

module.exports = router;
