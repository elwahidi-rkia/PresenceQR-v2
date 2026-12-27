import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { exigerConnexion } from "../../middlewares/auth.middleware.js";
import { exigerRole } from "../../middlewares/role.middleware.js";
import * as c from "./controllers/etudiant.controller.js";

const router = Router();

// Toutes les routes étudiant exigent une session active avec rôle "etudiant" (P1-S01, P1-F04)
router.use(exigerConnexion, exigerRole("etudiant"));

// Limitation de débit sur la saisie du code court et les tentatives de pointage échouées (P1-S16, RC-22)
const limiteCodeCourt = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => `etudiant:${req.user.id_utilisateur}`,
  message: {
    message: "Trop de tentatives. Réessayez dans 15 minutes.",
  },
});

// Tableau de bord et profil (lecture seule — P1-F05, P1-S06)
router.get("/tableau-de-bord", c.tableauDeBord);
router.get("/profil", c.profil);

// Pointage par QR code ou code court (P1-F10, P1-F11, P1-F12, P1-F22, P1-S02, P1-S03, P1-S08)
router.get("/pointage/:id", c.detailSeancePointage);
router.post("/code-court/verifier", limiteCodeCourt, c.verifierCodeCourt);
router.post("/pointage", limiteCodeCourt, c.pointer);

// Historique personnel (lecture seule — P1-F18, P1-S04, P1-S07)
router.get("/historique", c.historique);
router.get("/presences/:id", c.lirePresence);

// Justifications d'absence (texte uniquement — P1-F24, RC-30)
router.get("/justifications", c.listerJustifications);
router.get("/justifications/:id", c.lireJustification);
router.post("/justifications", c.deposerJustification);

export default router;
