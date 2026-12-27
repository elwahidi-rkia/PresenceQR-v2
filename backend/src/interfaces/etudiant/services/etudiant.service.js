import crypto from "node:crypto";

/**
 * Calcule l'empreinte SHA-256 hexadécimale d'un secret (jeton QR ou code court).
 * Identique à la fonction `hacher` utilisée côté enseignant (seances.routes.js).
 */
export function hacherSecret(valeur) {
  return crypto.createHash("sha256").update(String(valeur)).digest("hex");
}

/**
 * Compare deux empreintes hexadécimales en temps constant pour limiter
 * les attaques par canal auxiliaire (timing attack).
 */
export function comparerHashSecurise(hashA, hashB) {
  if (typeof hashA !== "string" || typeof hashB !== "string") return false;
  const bufA = Buffer.from(hashA, "utf8");
  const bufB = Buffer.from(hashB, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Normalise et valide un code court saisi manuellement (6 caractères hexadécimaux).
 * Retourne le code en majuscules ou null s'il est invalide.
 */
export function normaliserCodeCourt(code) {
  if (typeof code !== "string") return null;
  const propre = code.trim().replace(/\s+/g, "").toUpperCase();
  if (!/^[A-F0-9]{6}$/.test(propre)) return null;
  return propre;
}

/**
 * Valide un identifiant numérique strictement positif.
 */
export function validerIdPositif(valeur) {
  if (typeof valeur !== "string" && typeof valeur !== "number") return null;
  const texte = String(valeur).trim();
  if (!/^\d{1,15}$/.test(texte)) return null;
  const num = Number(texte);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * Détermine si le pointage est "present" ou "retard" à partir de l'heure serveur (P1-F14).
 * À la limite exacte (maintenant === debut + seuil), l'étudiant est encore "present".
 */
export function calculerStatutPresence(
  maintenant,
  dateHeureDebut,
  seuilRetardMinutes = 15,
) {
  const tNow = new Date(maintenant).getTime();
  const tDebut = new Date(dateHeureDebut).getTime();
  const seuil = Math.max(0, Number(seuilRetardMinutes) || 0);
  const limiteRetard = tDebut + seuil * 60 * 1000;
  return tNow <= limiteRetard ? "present" : "retard";
}

/**
 * Vérifie si l'heure serveur est toujours dans la fenêtre autorisée
 * (avant date_heure_fin + délai de grâce, exigence P1-F27).
 */
export function estDansFenetrePointage(
  maintenant,
  dateHeureFin,
  delaiGraceMinutes = 0,
) {
  const tNow = new Date(maintenant).getTime();
  const tFin = new Date(dateHeureFin).getTime();
  const delai = Math.max(0, Number(delaiGraceMinutes) || 0);
  const limiteFin = tFin + delai * 60 * 1000;
  return tNow < limiteFin;
}

/**
 * Vérifie la validité temporelle et cryptographique d'un secret (jeton QR ou code court).
 */
export function verifierSecretValide(
  valeurBrute,
  hashAttendu,
  dateExpiration,
  maintenant = new Date(),
) {
  if (typeof valeurBrute !== "string" || !valeurBrute.trim()) {
    return { valide: false, raison: "Secret manquant." };
  }
  if (!hashAttendu || !dateExpiration) {
    return { valide: false, raison: "Aucun code actif pour cette séance." };
  }
  const tNow = new Date(maintenant).getTime();
  const tExp = new Date(dateExpiration).getTime();
  if (!Number.isFinite(tExp) || tNow >= tExp) {
    return {
      valide: false,
      raison: "Le QR code a expiré. Veuillez rescanner le code affiché.",
    };
  }
  const hashRecu = hacherSecret(valeurBrute.trim());
  if (!comparerHashSecurise(hashRecu, hashAttendu)) {
    return { valide: false, raison: "Le code fourni est invalide." };
  }
  return { valide: true, raison: null };
}

/**
 * Calcule le taux d'assiduité en pourcentage (0 à 100), ou null si aucune séance.
 * Évite toute division par zéro (test L07).
 */
export function calculerTauxAssiduite(nbPresent, nbRetard, nbTotal) {
  const total = Number(nbTotal) || 0;
  if (total <= 0) return null;
  const assidus = Math.max(0, (Number(nbPresent) || 0) + (Number(nbRetard) || 0));
  return Math.min(100, Math.round((100 * assidus) / total));
}

/**
 * Valide et nettoie le motif texte d'une justification d'absence (P1-F24).
 */
export function validerMotifJustification(motif) {
  if (typeof motif !== "string") {
    return { valide: false, motif: "", message: "Le motif est obligatoire." };
  }
  const propre = motif.trim();
  if (propre.length < 5) {
    return {
      valide: false,
      motif: propre,
      message: "Décrivez le motif en au moins 5 caractères.",
    };
  }
  if (propre.length > 1000) {
    return {
      valide: false,
      motif: propre,
      message: "Le motif ne doit pas dépasser 1000 caractères.",
    };
  }
  return { valide: true, motif: propre, message: null };
}
