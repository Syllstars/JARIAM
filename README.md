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
| Création et modification des projets et des tâches (Admin et Manager) | ✅ Disponible par l'API, pas encore dans l'interface |
| Gestion des compétences | 🚧 En cours |
| Gestion des utilisateurs et des rôles (Admin, Manager, Employee) | 🚧 En cours |
| Gestion des stocks et des ressources matérielles | 🚧 En cours |
| Notifications et journal d'audit | 🚧 En cours |
| Alertes de réapprovisionnement | 📅 Prévu |
| Attribution automatique des personnes selon leurs compétences et leur disponibilité | 📅 Prévu |

« En cours » signifie qu'une partie du code existe, mais que la fonctionnalité n'est pas encore utilisable de bout en bout.

## Technologies

| Partie | Outils |
| --- | --- |
| Interface | React 19, React Router 7, Create React App |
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
npm install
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
npm install
```

Créez le fichier `frontend/.env` avec cette ligne. Sans elle, la compilation échoue sur l'erreur ESLint `"jest/globals" is unknown` :

```env
DISABLE_ESLINT_PLUGIN=true
```

```bash
npm start
```

Ouvrez <http://localhost:3000> et connectez-vous. Le tableau de bord reste vide tant qu'aucun projet n'est rattaché à votre compte.

## Configuration

Le serveur lit sa configuration dans `backend/.env`. Le modèle [`backend/.env.example`](backend/.env.example) contient toutes les variables courantes.

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Oui | Connexion à PostgreSQL |
| `JWT_SECRET` | Oui | Secret aléatoire d'au moins 32 caractères qui signe les jetons de connexion. Sans lui, le serveur refuse de démarrer. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Pour les e-mails | Compte utilisé pour l'envoi |
| `EMAIL_SECURE` | Pour les e-mails | `true` avec le port 465, `false` avec les autres ports |
| `EMAIL_FROM` | Non | Expéditeur affiché dans les e-mails |
| `PORT` | Non | Port du serveur, `3001` par défaut. L'interface appelle toujours le port 3001. |

Pour générer un `JWT_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Sans configuration SMTP valide, le serveur affiche une erreur d'e-mail au démarrage mais fonctionne normalement.

Les fichiers `.env` sont ignorés par Git. Ne les publiez jamais : ils contiennent vos mots de passe.

## Tests

```bash
# Serveur, depuis backend/
npm test -- --forceExit

# Interface, depuis frontend/
npm test
```

Les tests du serveur simulent la base de données : PostgreSQL n'est pas nécessaire pour les lancer.

## Structure du projet

```text
JARIAM/
├── backend/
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

Le serveur répond sur `http://localhost:3001`. `POST /login` renvoie un jeton valable 7 jours, à transmettre ensuite dans l'en-tête `Authorization: Bearer <jeton>`.

| Chemin | Contenu | État |
| --- | --- | --- |
| `/login` | Connexion | ✅ |
| `/api/home` | Projets et équipes | ✅ |
| `/api/tasks` | Tâches | ✅ |
| `/api/skill` | Compétences | ✅ Lecture |
| `/api/users` | Utilisateurs | 🚧 |
| `/api/ressources` | Ressources | 🚧 |
| `/api/stock` | Stocks | 🚧 |
| `/notifications` | Notifications | 🚧 |
| `/admin` | Audit, journaux, sécurité | 🚧 |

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
