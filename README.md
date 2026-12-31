<p align="center">
  <img src="frontend/public/logo.svg" alt="Logo JARIAM" width="160">
</p>

<h1 align="center">JARIAM</h1>

<p align="center">
  <strong>Just a Rather Intelligence Application in Management</strong><br>
  Application web de gestion de projets, d'équipes et de stocks.
</p>

<p align="center">
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 20 ou plus"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19"></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-base%20de%20donn%C3%A9es-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-yellow" alt="Licence MIT"></a>
</p>

JARIAM rassemble au même endroit les projets d'une organisation, leurs tâches, les compétences qu'ils demandent et les personnes qui y travaillent. À terme, l'application suivra aussi le matériel et proposera les bonnes personnes pour chaque projet.

> [!WARNING]
> JARIAM est en cours de développement. Utilisez-le en local, pas encore en production.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Technologies](#technologies)
- [Installation](#installation)
- [Configuration](#configuration)
- [Tests](#tests)
- [Structure du projet](#structure-du-projet)
- [API](#api)
- [Feuille de route](#feuille-de-route)
- [Contribuer](#contribuer)
- [Licence](#licence)

## Fonctionnalités

| Fonctionnalité | État |
| --- | --- |
| Connexion par nom d'utilisateur et mot de passe | ✅ Disponible |
| Tableau de bord : projets de l'utilisateur, statut et dates | ✅ Disponible |
| Détail d'un projet : tâches, compétences requises, équipe | ✅ Disponible |
| Interface en français, pages protégées par la connexion | ✅ Disponible |
| Création et modification des projets et des tâches (Admin et Manager) | 🔌 Par l'API |
| Affectation d'une personne à un projet (Admin et Manager) | 🔌 Par l'API |
| Gestion des utilisateurs, avec les rôles Admin, Manager et Employee | 🔌 Par l'API |
| Gestion des compétences, des stocks et des ressources matérielles | 🔌 Par l'API |
| Notifications | 🔌 Par l'API |
| Journal d'audit | 🚧 En cours |
| Pages Profil et Paramètres | 🚧 En cours |
| Alertes de réapprovisionnement | 📅 Prévu |
| Attribution automatique des personnes selon leurs compétences et leur disponibilité | 📅 Prévu |

« Par l'API » signifie que le serveur sait le faire, mais qu'il n'y a pas encore d'écran. « En cours » signifie qu'une partie du code existe, mais que la fonctionnalité n'est pas encore utilisable.

## Technologies

| Partie | Outils |
| --- | --- |
| Interface | React 19, React Router 7, Tailwind CSS 3, Create React App |
| Serveur | Node.js, Express 4, JSON Web Token |
| Base de données | PostgreSQL, Sequelize 6 |
| E-mails | Nodemailer |
| Tests | Jest, Supertest, React Testing Library |

## Installation

### Prérequis

- [Node.js](https://nodejs.org/) 20 ou plus récent, avec npm
- [PostgreSQL](https://www.postgresql.org/download/), démarré en local
- [Git](https://git-scm.com/)

Le serveur et l'interface sont deux applications séparées. Chacune a ses dépendances et se lance dans son propre terminal.

### 1. Récupérer le code

```bash
git clone https://github.com/Syllstars/JARIAM.git
cd JARIAM
```

### 2. Créer la base de données

```bash
psql -h localhost -U postgres -c "CREATE DATABASE jariam_db;"
```

Les tables sont créées automatiquement au premier démarrage du serveur.

### 3. Lancer le serveur

```bash
cd backend
npm ci
```

Créez votre fichier de configuration à partir du modèle :

```bash
cp .env.example .env
```

Renseignez au moins `DB_PASSWORD` et `JWT_SECRET` dans `backend/.env` (voir [Configuration](#configuration)), puis démarrez le serveur :

```bash
npm run dev
```

Le serveur est prêt quand le terminal affiche `Server is running on port 3001`.

### 4. Créer le premier compte

L'application n'a pas de page d'inscription. Dans un autre terminal, depuis le dossier `backend`, lancez `node` puis collez ce code, après avoir remplacé l'e-mail et le mot de passe :

```js
const User = require('./models/user');

User.create({
  username: 'admin',
  email: 'admin@example.com',
  hashed_password: 'votre-mot-de-passe', // haché automatiquement à l'enregistrement
  role: 'Admin',
  first_name: 'Prénom',
  last_name: 'Nom',
}).then(() => console.log('Compte créé'), console.error);
```

Quittez avec `.exit` une fois `Compte créé` affiché.

### 5. Lancer l'interface

Depuis la racine du dépôt :

```bash
cd frontend
npm ci
npm start
```

Ouvrez <http://localhost:3000> et connectez-vous. Le tableau de bord reste vide tant qu'aucun projet n'est rattaché à votre compte.

### 6. Ajouter un projet d'exemple (facultatif)

Comme à l'étape 4, lancez `node` depuis le dossier `backend` et collez ce code. Il crée un projet et une tâche pour le compte `admin` :

```js
const Compte = require('./models/user');
const Projet = require('./models/project');
const Tache = require('./models/tasks');
const Equipe = require('./models/Travaille_sur');

(async () => {
  const { id } = await Compte.findOne({ where: { username: 'admin' } });
  const projet = await Projet.create({
    name: 'Projet de démonstration',
    description: 'Un premier projet pour découvrir JARIAM.',
    start_date: '2027-01-04',
    end_date: '2027-03-31',
    status: 'in progress',
    budget: 1000,
    manager_id: id,
  });
  await Equipe.create({ ID_Users: id, Id_projects: projet.id });
  await Tache.create({
    title: 'Découvrir le tableau de bord',
    description: 'Ouvrir le projet et consulter ses détails.',
    due_date: '2027-01-15',
    project_id: projet.id,
    assigned_to: id,
  });
  console.log('Projet créé');
})().catch(console.error);
```

Rechargez la page pour voir le projet.

Pour rattacher une autre personne à un projet, envoyez `{"userId": 2}` à `POST /api/home/<id du projet>/assign` avec un compte Admin ou Manager.

## Configuration

Le serveur lit sa configuration dans `backend/.env`. Le modèle [`backend/.env.example`](backend/.env.example) contient toutes les variables courantes.

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Oui | Connexion à PostgreSQL |
| `JWT_SECRET` | Oui | Secret aléatoire d'au moins 32 caractères qui signe les jetons de connexion. Sans lui, le serveur refuse de démarrer. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Pour les e-mails | Compte utilisé pour l'envoi |
| `EMAIL_SECURE` | Pour les e-mails | `true` avec le port 465, `false` avec les autres ports |
| `CORS_ORIGIN` | Non | Adresses autorisées à appeler l'API, séparées par des virgules. `http://localhost:3000` par défaut. |
| `EMAIL_FROM` | Non | Expéditeur affiché dans les e-mails |
| `PORT` | Non | Port du serveur, `3001` par défaut. L'interface appelle toujours le port 3001. |

Pour générer un `JWT_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Sans `SMTP_HOST`, `SMTP_USER` et `SMTP_PASSWORD`, l'envoi d'e-mails est désactivé et le reste fonctionne normalement.

Les fichiers `.env` sont ignorés par Git. Ne les publiez jamais : ils contiennent vos mots de passe.

## Tests

```bash
# Serveur, depuis backend/
npm test

# Interface, depuis frontend/
npm test
```

Par défaut, les tests du serveur simulent la base de données. Les tests d'intégration, qui utilisent une vraie base PostgreSQL, ne se lancent qu'avec `RUN_DB_TESTS=1`.

> [!CAUTION]
> Les tests d'intégration suppriment tous les comptes de la base indiquée par `DB_NAME`. Utilisez une base réservée aux tests.

## Structure du projet

```text
JARIAM/
├── backend/
│   ├── .env.example     # Modèle de configuration
│   ├── middleware/      # Authentification, validation, erreurs
│   ├── models/          # Modèles Sequelize
│   ├── routes/          # Routes de l'API
│   ├── services/        # Logique métier
│   ├── tests/
│   ├── utils/
│   ├── db_setup.js      # Connexion à PostgreSQL
│   └── server.js        # Point d'entrée du serveur
├── frontend/
│   ├── public/          # Page HTML, logo, icônes
│   └── src/
│       ├── components/  # Composants réutilisables
│       ├── pages/       # Connexion, tableau de bord
│       ├── styles/
│       ├── tests/
│       └── App.js       # Routes de l'interface
└── .github/             # Intégration continue et modèles d'issues
```

## API

Le serveur répond sur `http://localhost:3001`. `POST /login` renvoie un jeton valable 24 heures, à transmettre ensuite dans l'en-tête `Authorization: Bearer <jeton>`.

| Chemin | Contenu | Accès |
| --- | --- | --- |
| `/login` | Connexion | Public, 10 essais par quart d'heure |
| `/api/home` | Projets et équipes | Lecture : ses propres projets, ou tous pour un Admin ou un Manager. Écriture : Admin, Manager |
| `/api/tasks` | Tâches | Lecture : connecté. Écriture : Admin, Manager. Suppression : Admin |
| `/api/skill` | Compétences | Lecture : connecté. Écriture : Admin |
| `/api/users` | Utilisateurs | Son propre compte, ou tous pour un Admin |
| `/api/stock/items` | Stocks | Admin, Manager. Ajout et suppression : Admin |
| `/api/ressources` | Ressources | Lecture : connecté. Écriture : Admin, Manager |
| `/notifications` | Notifications | Lecture : connecté. Écriture : Admin |
| `/admin/audit` | Journal d'audit, lecture seule pour l'instant | Admin |
## Feuille de route

- **v1.0** : socle de l'application, avec les utilisateurs, les projets, le serveur et l'interface
- **v2.0** : intégration d'API externes et amélioration des performances
- **Plus tard** : attribution automatique des personnes aux projets

## Contribuer

Les contributions sont les bienvenues :

1. Forkez le dépôt et créez une branche : `git checkout -b feature/ma-fonctionnalite`
2. Faites vos modifications et lancez les tests
3. Ouvrez une pull request vers la branche `develop`

Le détail est dans le [guide de contribution](CONTRIBUTING.md). Le [code de conduite](CODE_OF_CONDUCT.md) s'applique à tous les échanges.

- Un bug ou une idée ? [Ouvrez une issue](https://github.com/Syllstars/JARIAM/issues).
- Une faille de sécurité ? Ne la publiez pas : suivez la [politique de sécurité](SECURITY.md).

## Licence

JARIAM est distribué sous [licence MIT](LICENSE). © 2024 Maxime Pontlevoy
