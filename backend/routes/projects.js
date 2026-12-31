// src/routes/projects.js

const express = require('express');
const router = express.Router();
const projectService = require('../services/projectService');
const User = require('../models/user');

const { auth, hasRole } = require('../middleware/authentification');
const { asyncWrapper } = require('../middleware/errors');

// Champs qu'un client est autorisé à définir sur un projet.
// Empêche l'affectation en masse (budget négatif, manager_id, createdAt, etc.).
const PROJECT_FIELDS = ['name', 'description', 'start_date', 'end_date', 'status', 'budget', 'priority', 'manager_id'];
const pickProjectFields = (body) =>
  Object.fromEntries(PROJECT_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Le rôle est relu en base (jamais pris dans le token) pour décider d'un accès élargi.
const isPrivileged = async (userId) => {
  const u = await User.findByPk(userId);
  return Boolean(u) && ['Admin', 'Manager'].includes(u.role);
};

// Route pour récupérer tous les projets (réservée aux Admin/Manager).
// Un employé passe par /user-projects, qui ne renvoie que ses projets (faille n°9).
router.get('/', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const projects = await projectService.getProjects();
  res.status(200).json(projects);
}));


// Route pour récupérer les projets assignés à l'utilisateur connecté
router.get('/user-projects', auth, asyncWrapper(async (req, res) => {
  const userId = req.user.id; // Récupérer l'ID de l'utilisateur connecté (via le token JWT)
  const projects = await projectService.getProjectsByUser(userId);
  res.status(200).json(projects);
}));

// Route pour récupérer tous les utilisateurs assignés aux projets d'un utilisateur donné.
// Un employé ne peut interroger que lui-même ; Admin/Manager peuvent interroger n'importe qui (faille n°9).
router.get('/user-projects/:userId/users', auth, asyncWrapper(async (req, res) => {
  const targetId = String(req.params.userId);

  if (targetId !== String(req.user.id) && !(await isPrivileged(req.user.id))) {
    return res.status(403).json({ message: "Accès interdit." });
  }

  const projects = await projectService.getProjectsByUser(targetId);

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

// Affecter manuellement un utilisateur à un projet (Admin ou Manager).
router.post('/:id/assign', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ message: "userId requis." });
  }
  const project = await projectService.getProjectById(req.params.id);
  if (!project) {
    return res.status(404).json({ message: "Projet introuvable." });
  }
  const user = await User.findByPk(userId);
  if (!user) {
    return res.status(404).json({ message: "Utilisateur introuvable." });
  }
  const created = await projectService.assignUserToProject(userId, req.params.id);
  return res.status(created ? 201 : 200).json({
    message: created ? "Utilisateur affecté au projet." : "Utilisateur déjà affecté à ce projet.",
  });
}));

// Retirer l'affectation d'un utilisateur à un projet (Admin ou Manager).
router.delete('/:id/assign/:userId', auth, hasRole('Admin', 'Manager'), asyncWrapper(async (req, res) => {
  const removed = await projectService.unassignUserFromProject(req.params.userId, req.params.id);
  if (!removed) {
    return res.status(404).json({ message: "Affectation introuvable." });
  }
  res.status(200).json({ message: "Affectation retirée." });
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

// Route pour récupérer un projet spécifique par son ID.
// Un employé ne peut lire qu'un projet auquel il est affecté (faille n°9).
router.get('/:id', auth, asyncWrapper(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id);
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  if (!(await isPrivileged(req.user.id))) {
    const member = await projectService.isUserOnProject(req.user.id, req.params.id);
    if (!member) {
      return res.status(403).json({ message: "Accès interdit à ce projet." });
    }
  }
  res.status(200).json(project);
}));


module.exports = router;
