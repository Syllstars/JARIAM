// src/routes/projects.js

const express = require('express');
const router = express.Router();
const projectService = require('../services/projectService');

const { auth, hasRole } = require('../middleware/authentification');
const { asyncWrapper } = require('../middleware/errors');

// Champs qu'un client est autorisé à définir sur un projet.
// Empêche l'affectation en masse (budget négatif, manager_id, createdAt, etc.).
const PROJECT_FIELDS = ['name', 'description', 'start_date', 'end_date', 'status', 'budget', 'priority', 'manager_id'];
const pickProjectFields = (body) =>
  Object.fromEntries(PROJECT_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Route pour récupérer tous les projets
router.get('/', auth, asyncWrapper(async (req, res) => {
  const projects = await projectService.getProjects();
  res.status(200).json(projects);
}));


// Route pour récupérer les projets assignés à l'utilisateur connecté
router.get('/user-projects', auth, asyncWrapper(async (req, res) => {
  const userId = req.user.id; // Récupérer l'ID de l'utilisateur connecté (via le token JWT)
  const projects = await projectService.getProjectsByUser(userId);
  res.status(200).json(projects);
}));

// Route pour récupérer tous les utilisateurs assignés aux projets d'un utilisateur donné
router.get('/user-projects/:userId/users', auth, asyncWrapper(async (req, res) => {
  const userId = req.params.userId;

  const projects = await projectService.getProjectsByUser(userId);

  if (!projects.length) {
    return res.status(404).json({ message: "Aucun projet trouvé pour cet utilisateur." });
  }

  const projectsWithUsers = await Promise.all(projects.map(async (project) => {
    const users = await projectService.getUsersByProject(project.id);
    return {
      projectId: project.id,
      projectName: project.name,
      users
    };
  }));

  res.status(200).json(projectsWithUsers);
}));



// Route pour créer un nouveau projet (Admin ou Manager)
router.post('/new', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const data = pickProjectFields(req.body);

  if (!data.name || !data.description || !data.start_date || !data.end_date || !data.manager_id) {
    return res.status(400).json({ message: "Tous les champs obligatoires doivent être remplis" });
  }
  const newProject = await projectService.createProject(data);
  res.status(201).json(newProject);
}));

// Route pour mettre à jour un projet existant (Admin ou Manager)
router.put('/:id', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const updatedProject = await projectService.updateProject(req.params.id, pickProjectFields(req.body));
  if (!updatedProject) {
    return res.status(404).json({ message: 'Project not found to update' });
  }
  res.status(200).json(updatedProject);
}));

// Route pour supprimer un projet (Admin ou Manager)
router.delete('/:id', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const deletedProject = await projectService.deleteProject(req.params.id);
  if (!deletedProject) {
    return res.status(404).json({ message: 'Project not found to delete' });
  }
  res.status(200).json({ message: 'Project deleted successfully' });
}));

// Route pour récupérer un projet spécifique par son ID
router.get('/:id', auth, asyncWrapper(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id);
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  res.status(200).json(project);
}));


module.exports = router;
