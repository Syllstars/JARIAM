// Client HTTP de l'app : la session vit dans un cookie HttpOnly (hors de portée
// du JavaScript, donc à l'abri du vol par XSS — faille n°11). On n'envoie plus
// le jeton en en-tête Authorization ; le navigateur joint le cookie de lui-même.

export const API_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

// Lit le cookie CSRF (non-HttpOnly) déposé à la connexion.
function csrfToken() {
  const match = document.cookie
    .split("; ")
    .find((c) => c.startsWith("csrfToken="));
  return match ? match.split("=")[1] : "";
}

// fetch authentifié : joint le cookie de session et, pour les requêtes qui
// modifient l'état, l'en-tête CSRF (double-submit). Sur 401, la session a
// expiré : on nettoie et on renvoie vers la connexion.
export async function apiFetch(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = { ...(options.headers || {}) };
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    headers["X-CSRF-Token"] = csrfToken();
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem("user");
    if (window.location.pathname !== "/") window.location.href = "/";
  }
  return response;
}
