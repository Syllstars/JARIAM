// Gestionnaire d'erreurs pour les exceptions non capturées
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const isServerError = status >= 500;

  // Journalisation complète côté serveur (stack pour les erreurs 5xx)
  console.error(`[Erreur] ${isServerError ? err.stack || err.message : err.message}`);

  // En production, ne pas divulguer les détails internes d'une erreur 5xx au client.
  const hideDetails = isServerError && process.env.NODE_ENV === 'production';

  res.status(status).json({
    success: false,
    error: {
      message: hideDetails
        ? 'Erreur interne du serveur.'
        : err.message || 'Erreur interne du serveur.',
      code: err.code || (isServerError ? 'INTERNAL_SERVER_ERROR' : 'ERROR'),
      details: hideDetails ? null : err.details || null,
    },
  });
};

// Middleware pour gérer les routes non trouvées
const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    error: {
      message: 'Ressource non trouvée.',
      code: 'NOT_FOUND',
    },
  });
};

// Fonction utilitaire pour générer des erreurs personnalisées
class CustomError extends Error {
  constructor(message, status = 500, code = 'CUSTOM_ERROR', details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Erreurs applicatives typées (portent un status HTTP pour errorHandler)
class ValidationError extends CustomError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

class UnauthorizedError extends CustomError {
  constructor(message = 'Non authentifié') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

class ForbiddenError extends CustomError {
  constructor(message = 'Accès refusé') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

class NotFoundError extends CustomError {
  constructor(message = 'Ressource non trouvée') {
    super(message, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

// Middleware pour capturer les erreurs de validation
const validationErrorHandler = (err, req, res, next) => {
  if (err.name == 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Erreur de validation des données.',
        code: 'VALIDATION_ERROR',
        details: err.errors || null,
      },
    });
  }
  next(err); // Si ce n'est pas une erreur de validation, passer au prochain middleware
};

// Middleware pour simplifier la gestion des erreurs dans les routes asynchrones
const asyncWrapper = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};


module.exports = {
  errorHandler,
  notFoundHandler,
  CustomError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  validationErrorHandler,
  asyncWrapper,
};
