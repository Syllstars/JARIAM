import React from "react";
import { Navigate } from "react-router-dom";

// Le jeton est désormais dans un cookie HttpOnly, illisible côté JS : on ne peut
// plus vérifier son expiration ici. On s'appuie sur la présence de l'identité
// stockée à la connexion ; un jeton expiré est détecté par le 401 de l'API
// (voir apiFetch), qui renvoie alors vers la connexion.
const PrivateRoute = ({ children }) => {
  return localStorage.getItem("user") ? children : <Navigate to="/" replace />;
};

export default PrivateRoute;
