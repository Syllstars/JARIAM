const { DataTypes } = require('sequelize');
const sequelize = require('../db_setup'); // Import de l'instance Sequelize
const User = require('./user'); // Import du modèle User
const Project = require('./project'); // Import du modèle Project

// Table de liaison utilisateurs <-> projets (« travaille sur »).
// Clé primaire composite (ID_Users, Id_projects) : ID_Users ne doit PAS être
// auto-incrémenté, c'est l'identifiant réel de l'utilisateur affecté.
const Travaille_sur = sequelize.define('Travaille_surs', {
    ID_Users: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      field: "ID_Users"
    },
    Id_projects: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
    }
  }, {
    timestamps: true // Active `createdAt` et `updatedAt`
  });

module.exports = Travaille_sur;
