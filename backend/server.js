// server.js
const express = require('express');
const app = express();

// Ne pas divulguer la stack technique (en-tête X-Powered-By: Express)
app.disable('x-powered-by');

const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// --- Secret JWT obligatoire ---
// En test, on génère un secret éphémère pour que la suite tourne sans .env.
// Hors test, le serveur refuse de démarrer sans un secret d'au moins 32 caractères.
if (process.env.NODE_ENV === 'test' && !process.env.JWT_SECRET) {
  process.env.JWT_SECRET = require('crypto').randomBytes(32).toString('hex');
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET manquant ou trop court (au moins 32 caractères requis).');
  process.exit(1);
}

const { errorHandler, notFoundHandler, validationErrorHandler } = require('./middleware/errors');

const port = process.env.PORT || 3001;

const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Importation des routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const projectRoutes = require('./routes/projects');
const notificationRoutes = require('./routes/notifications');
const ressourcesroute = require('./routes/resources');
const skillsroute = require('./routes/skills');
const stocksroute = require('./routes/stock');
const auditsroute = require('./routes/audit');
const logsroute = require('./routes/logs');
const securityroutes = require('./routes/security');
const taskroutes = require('./routes/tasks');


// Base de données (Sequelize)
const sequelize = require('./db_setup');

// --- Middleware de configuration ---

// En-têtes HTTP de sécurité (nosniff, anti-clickjacking, HSTS, etc.)
app.use(helmet());

// Parser le JSON
app.use(express.json());

// Middleware CORS. L'origine autorisée est configurable par environnement
// (CORS_ORIGIN, séparée par des virgules) ; par défaut le frontend local.
// Toutes les méthodes utilisées par l'API doivent être autorisées, sinon les
// requêtes PUT/DELETE échouent au preflight CORS côté navigateur.
const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : 'http://localhost:3000';
app.use(cors({
  origin: corsOrigin,
  credentials: true, // nécessaire pour que le navigateur envoie le cookie de session
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

// Rate limiting global (placé avant les routes)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,                  // 100 requêtes par IP et par fenêtre
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Trop de requêtes depuis cette IP, réessayez dans 15 minutes.',
});
app.use(limiter);

// Rate limiting strict sur la connexion (anti brute-force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,                   // 10 tentatives de connexion par IP et par fenêtre
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Trop de tentatives de connexion, réessayez dans 15 minutes.',
});
app.use('/login', authLimiter);

// Protection CSRF (double-submit) : n'agit que sur les requêtes authentifiées
// par cookie de session (faille n°11). Placée avant les routes.
const { csrfProtection } = require('./middleware/csrf');
app.use(csrfProtection);

// --- Configuration du logger avec Morgan ---

// Vérifier/créer le dossier de logs
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// Logger sur la console en mode 'dev'
app.use(morgan('dev'));

// Logger dans le fichier 'access.log' en mode 'combined'
const logStream = fs.createWriteStream(path.join(logsDir, 'access.log'), { flags: 'a' });
app.use(morgan('combined', { stream: logStream }));

// --- Déclaration des routes ---

app.use('', authRoutes);
app.use('/api/home', projectRoutes);
app.use('/api/users', userRoutes);
app.use('/notifications', notificationRoutes);
app.use('/api/ressources', ressourcesroute);
app.use('/api/skill', skillsroute);
app.use('/api/stock', stocksroute);
app.use('/admin/audit', auditsroute);
app.use('/admin/logs', logsroute);
app.use('/admin/security', securityroutes);
app.use('/api/tasks', taskroutes);

// --- Middleware de gestion des erreurs ---

app.use(validationErrorHandler);
app.use(notFoundHandler);
app.use(errorHandler);

// --- Connexion à la base de données et démarrage du serveur ---
// En environnement de test, on NE lance PAS cette chaîne : les tests gèrent
// eux-mêmes le cycle de vie de la base (sync/seed/close). Sinon la connexion et
// la synchronisation automatiques entrent en concurrence avec celles des tests
// (double sync → « duplicate key pg_type », ou « getConnection after closed »).
if (process.env.NODE_ENV !== 'test') {
  sequelize.authenticate()
    .then(() => {
      console.log('Connection to the database has been established successfully.');

      // Synchronisation Sequelize pour assurer que la base est à jour
      return sequelize.sync();
    })
    .then(() => {
      console.log('Database synchronized successfully.');
      app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
      });
    })
    .catch(err => {
      console.error('Unable to connect to the database:', err);
    });
}

module.exports = app;
