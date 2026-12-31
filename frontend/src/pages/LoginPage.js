import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import "../styles/styles.css";

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await apiFetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        // 401 = identifiants invalides, 403 = compte désactivé, 429 = trop de tentatives
        let message = "Identifiant ou mot de passe incorrect.";
        if (response.status === 429) {
          message = "Trop de tentatives. Réessayez dans quelques minutes.";
        } else if (response.status === 403) {
          message = "Ce compte est désactivé.";
        }
        setError(message);
        return;
      }

      const data = await response.json();
      // Le jeton reste dans le cookie HttpOnly ; on ne garde en localStorage que
      // l'identité (non secrète) pour afficher l'utilisateur et protéger les routes.
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/dashboard");
    } catch (err) {
      setError("Impossible de contacter le serveur. Réessayez plus tard.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2 className="login-title">Connexion</h2>
        <form onSubmit={handleSubmit}>
          <label htmlFor="username" className="sr-only">Nom d'utilisateur</label>
          <input
            id="username"
            name="username"
            type="text"
            placeholder="Nom d'utilisateur"
            className="input-field"
            autoComplete="username"
            aria-label="Nom d'utilisateur"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <label htmlFor="password" className="sr-only">Mot de passe</label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="Mot de passe"
            className="input-field"
            autoComplete="current-password"
            aria-label="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="button" disabled={loading}>
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
