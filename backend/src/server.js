import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import healthRoutes from "./routes/health.routes.js";
import seancesRoutes from "./routes/seances.routes.js";
import brancherAuth from "./auth/auth.setup.js";
import etudiantRoutes from "./interfaces/etudiant/etudiant.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");

app.use(
  cors({
    origin: process.env.URL_APP || "http://localhost:5173",
    credentials: true,
  }),
);
brancherAuth(app); // ajoute le login (et la lecture du JSON)

// Enregistrement des routes
app.use("/api/health", healthRoutes);
app.use("/api/seances", seancesRoutes);
app.use("/api/etudiant", etudiantRoutes);

// Gestionnaire d'erreurs global (ne renvoie jamais de trace technique en clair)
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON invalide." });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ message: "Requête trop volumineuse." });
  }
  console.error(err);
  res.status(500).json({ message: "Erreur interne du serveur." });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
