import pool from "../../../config/database.js";
import {
  calculerStatutPresence,
  calculerTauxAssiduite,
  estDansFenetrePointage,
  hacherSecret,
  normaliserCodeCourt,
  validerIdPositif,
  validerMotifJustification,
  verifierSecretValide,
} from "../services/etudiant.service.js";

/**
 * Retourne le profil en lecture seule de l'étudiant connecté (P1-F05, P1-S06).
 * Aucune donnée sensible (mot_de_passe_hash) n'est renvoyée.
 */
export async function profil(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT u.id_utilisateur AS id,
              u.nom,
              u.email,
              u.role,
              u.date_creation,
              g.id_groupe,
              g.code_groupe,
              g.nom_groupe
       FROM utilisateurs u
       LEFT JOIN groupes g ON g.id_groupe = u.id_groupe
       WHERE u.id_utilisateur = $1`,
      [req.user.id_utilisateur],
    );
    const u = rows[0];
    if (!u) return res.status(404).json({ message: "Profil introuvable." });

    res.json({
      id: u.id,
      nom: u.nom,
      email: u.email,
      role: u.role,
      dateCreation: u.date_creation,
      groupe: u.id_groupe
        ? { id: u.id_groupe, code: u.code_groupe, nom: u.nom_groupe }
        : null,
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Tableau de bord de l'étudiant connecté :
 * - résumé personnel et groupe
 * - compteurs d'assiduité (sans aucun score IA, conformément à P1-I14)
 * - séances actuellement ouvertes de son groupe
 * - évolution sur 28 jours
 * - dernières activités (présences / absences)
 */
export async function tableauDeBord(req, res, next) {
  try {
    const idEtudiant = req.user.id_utilisateur;
    const idGroupe = req.user.id_groupe;

    const [groupeRes, statsRes, ouvertesRes, evolutionRes, recentesRes, justifRes] =
      await Promise.all([
        pool.query(
          `SELECT id_groupe AS id, code_groupe AS code, nom_groupe AS nom
           FROM groupes WHERE id_groupe = $1`,
          [idGroupe],
        ),
        pool.query(
          `SELECT
             COUNT(*) FILTER (WHERE p.id_presence IS NOT NULL AND p.statut = 'present')::int AS presents,
             COUNT(*) FILTER (WHERE p.id_presence IS NOT NULL AND p.statut = 'retard')::int AS retards,
             COUNT(*) FILTER (WHERE p.id_presence IS NULL AND s.statut <> 'brouillon'
               AND (s.statut = 'cloturee' OR NOW() >= s.date_heure_fin + make_interval(mins => s.delai_grace_minutes)))::int AS absences,
             COUNT(*) FILTER (WHERE p.id_presence IS NOT NULL OR s.statut = 'cloturee'
               OR (s.statut = 'ouverte' AND NOW() >= s.date_heure_fin + make_interval(mins => s.delai_grace_minutes)))::int AS total
           FROM seances s
           LEFT JOIN presences p
             ON p.id_session = s.id_session AND p.id_etudiant = $1
           WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'`,
          [idEtudiant, idGroupe],
        ),
        pool.query(
          `SELECT s.id_session AS id,
                  s.nom_session AS nom,
                  m.nom_module AS module,
                  m.code_module AS code_module,
                  u.nom AS enseignant,
                  s.date_heure_debut AS debut,
                  s.date_heure_fin AS fin,
                  s.delai_grace_minutes AS delai_grace,
                  p.statut AS statut_presence,
                  p.date_heure_pointage AS heure_pointage
           FROM seances s
           JOIN modules m ON m.id_module = s.id_module
           JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
           LEFT JOIN presences p
             ON p.id_session = s.id_session AND p.id_etudiant = $1
           WHERE s.id_groupe = $2
             AND s.statut = 'ouverte'
             AND NOW() < s.date_heure_fin + make_interval(mins => s.delai_grace_minutes)
           ORDER BY s.date_heure_debut ASC`,
          [idEtudiant, idGroupe],
        ),
        pool.query(
          `SELECT to_char(s.date_heure_debut, 'DD/MM') AS jour,
                  ROUND(100.0 * COUNT(p.id_presence) / NULLIF(COUNT(*), 0))::int AS taux
           FROM seances s
           LEFT JOIN presences p
             ON p.id_session = s.id_session AND p.id_etudiant = $1
           WHERE s.id_groupe = $2
             AND s.statut <> 'brouillon'
             AND s.date_heure_debut > NOW() - INTERVAL '28 days'
             AND s.date_heure_debut <= NOW()
           GROUP BY jour, s.date_heure_debut::date
           ORDER BY s.date_heure_debut::date`,
          [idEtudiant, idGroupe],
        ),
        pool.query(
          `SELECT s.id_session AS id,
                  s.nom_session AS nom,
                  m.nom_module AS module,
                  s.statut AS statut_seance,
                  to_char(s.date_heure_debut, 'DD/MM · HH24:MI') AS quand,
                  p.statut AS statut_presence,
                  p.date_heure_pointage AS heure_pointage,
                  j.statut AS statut_justification,
                  (s.statut = 'ouverte' AND NOW() < s.date_heure_fin + make_interval(mins => s.delai_grace_minutes)) AS en_cours
           FROM seances s
           JOIN modules m ON m.id_module = s.id_module
           LEFT JOIN presences p
             ON p.id_session = s.id_session AND p.id_etudiant = $1
           LEFT JOIN justifications j
             ON j.id_session = s.id_session AND j.id_etudiant = $1
           WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'
           ORDER BY s.date_heure_debut DESC
           LIMIT 5`,
          [idEtudiant, idGroupe],
        ),
        pool.query(
          `SELECT
             COUNT(*) FILTER (WHERE statut = 'en_attente')::int AS en_attente,
             COUNT(*) FILTER (WHERE statut = 'acceptee')::int AS acceptees,
             COUNT(*) FILTER (WHERE statut = 'refusee')::int AS refusees
           FROM justifications
           WHERE id_etudiant = $1`,
          [idEtudiant],
        ),
      ]);

    const stats = statsRes.rows[0] ?? {
      presents: 0,
      retards: 0,
      absences: 0,
      total: 0,
    };

    res.json({
      nom: req.user.nom,
      email: req.user.email,
      groupe: groupeRes.rows[0] ?? null,
      taux: calculerTauxAssiduite(stats.presents, stats.retards, stats.total),
      stats: {
        ...stats,
        justificationsEnAttente: justifRes.rows[0]?.en_attente ?? 0,
        justificationsAcceptees: justifRes.rows[0]?.acceptees ?? 0,
        justificationsRefusees: justifRes.rows[0]?.refusees ?? 0,
      },
      seancesOuvertes: ouvertesRes.rows,
      evolution: evolutionRes.rows,
      recentes: recentesRes.rows.map((r) => ({
        ...r,
        etat: r.statut_presence ?? (r.en_cours ? "en_cours" : "absent"),
      })),
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Informations d'une séance pour l'écran de pointage (/pointage/:id?t=...).
 * Vérifie que la séance appartient au groupe de l'étudiant.
 * Ne renvoie JAMAIS les empreintes stockées dans seance_secrets.
 */
export async function detailSeancePointage(req, res, next) {
  try {
    const idSession = validerIdPositif(req.params.id);
    if (!idSession) {
      return res.status(404).json({ message: "Séance introuvable." });
    }
    const idEtudiant = req.user.id_utilisateur;
    const idGroupe = req.user.id_groupe;
    const jeton = typeof req.query.t === "string" ? req.query.t.trim() : "";

    const { rows } = await pool.query(
      `SELECT s.id_session AS id,
              s.id_groupe,
              s.nom_session AS nom,
              s.statut,
              s.date_heure_debut AS debut,
              s.date_heure_fin AS fin,
              s.delai_grace_minutes AS delai_grace,
              s.seuil_retard_minutes AS seuil_retard,
              m.nom_module AS module,
              m.code_module AS code_module,
              g.nom_groupe AS groupe,
              u.nom AS enseignant,
              NOW() AS maintenant,
              p.id_presence,
              p.statut AS statut_presence,
              p.date_heure_pointage AS heure_pointage,
              p.origine AS origine_presence,
              ss.jeton_qr_hash,
              ss.date_expiration
       FROM seances s
       JOIN modules m ON m.id_module = s.id_module
       JOIN groupes g ON g.id_groupe = s.id_groupe
       JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
       LEFT JOIN presences p
         ON p.id_session = s.id_session AND p.id_etudiant = $2
       LEFT JOIN seance_secrets ss
         ON ss.id_session = s.id_session
       WHERE s.id_session = $1`,
      [idSession, idEtudiant],
    );

    const s = rows[0];
    if (!s || s.statut === "brouillon") {
      return res.status(404).json({ message: "Séance introuvable." });
    }
    if (!idGroupe || String(s.id_groupe) !== String(idGroupe)) {
      return res.status(403).json({
        message: "Cette séance ne correspond pas à votre groupe.",
      });
    }

    const dansFenetre = estDansFenetrePointage(
      s.maintenant,
      s.fin,
      s.delai_grace,
    );
    const ouverte = s.statut === "ouverte" && dansFenetre;

    let jetonValide = null;
    let jetonMessage = null;
    if (jeton) {
      const check = verifierSecretValide(
        jeton,
        s.jeton_qr_hash,
        s.date_expiration,
        s.maintenant,
      );
      jetonValide = check.valide;
      jetonMessage = check.raison;
    }

    const dejaPointee = Boolean(s.id_presence);
    let raisonBlocage = null;
    if (dejaPointee) {
      raisonBlocage = "Vous avez déjà pointé pour cette séance.";
    } else if (s.statut !== "ouverte") {
      raisonBlocage = "Cette séance est clôturée. Le pointage n’est plus possible.";
    } else if (!dansFenetre) {
      raisonBlocage =
        "La plage horaire de cette séance (délai de grâce compris) est dépassée.";
    } else if (jeton && !jetonValide) {
      raisonBlocage = jetonMessage;
    }

    res.json({
      id: s.id,
      nom: s.nom,
      module: s.module,
      codeModule: s.code_module,
      groupe: s.groupe,
      enseignant: s.enseignant,
      statut: s.statut,
      debut: s.debut,
      fin: s.fin,
      delaiGrace: s.delai_grace,
      seuilRetard: s.seuil_retard,
      ouverte,
      dejaPointee,
      presence: dejaPointee
        ? {
            statut: s.statut_presence,
            heurePointage: s.heure_pointage,
            origine: s.origine_presence,
          }
        : null,
      jetonValide,
      raisonBlocage,
      statutPrevu: ouverte
        ? calculerStatutPresence(s.maintenant, s.debut, s.seuil_retard)
        : null,
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Vérifie un code court saisi manuellement (P1-F22) avant confirmation.
 * Protégé par le limiteur de débit côté serveur (P1-S16).
 */
export async function verifierCodeCourt(req, res, next) {
  try {
    const code = normaliserCodeCourt(req.body?.codeCourt ?? req.body?.code_court);
    if (!code) {
      return res.status(400).json({
        message: "Saisissez un code de séance valide (6 caractères hexadécimaux).",
      });
    }

    const hashCode = hacherSecret(code);
    const idEtudiant = req.user.id_utilisateur;
    const idGroupe = req.user.id_groupe;

    const { rows } = await pool.query(
      `SELECT s.id_session AS id,
              s.id_groupe,
              s.nom_session AS nom,
              s.statut,
              s.date_heure_debut AS debut,
              s.date_heure_fin AS fin,
              s.delai_grace_minutes AS delai_grace,
              s.seuil_retard_minutes AS seuil_retard,
              m.nom_module AS module,
              m.code_module AS code_module,
              g.nom_groupe AS groupe,
              u.nom AS enseignant,
              NOW() AS maintenant,
              ss.date_expiration,
              p.id_presence,
              p.statut AS statut_presence,
              p.date_heure_pointage AS heure_pointage
       FROM seance_secrets ss
       JOIN seances s ON s.id_session = ss.id_session
       JOIN modules m ON m.id_module = s.id_module
       JOIN groupes g ON g.id_groupe = s.id_groupe
       JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
       LEFT JOIN presences p
         ON p.id_session = s.id_session AND p.id_etudiant = $2
       WHERE ss.code_court_hash = $1
         AND ss.date_expiration > NOW()`,
      [hashCode, idEtudiant],
    );

    const s = rows[0];
    if (!s || new Date(s.maintenant).getTime() >= new Date(s.date_expiration).getTime()) {
      return res.status(404).json({
        message: "Code de séance invalide ou expiré.",
      });
    }
    if (!idGroupe || String(s.id_groupe) !== String(idGroupe)) {
      return res.status(403).json({
        message: "Cette séance ne correspond pas à votre groupe.",
      });
    }

    const dansFenetre = estDansFenetrePointage(
      s.maintenant,
      s.fin,
      s.delai_grace,
    );
    const ouverte = s.statut === "ouverte" && dansFenetre;
    const dejaPointee = Boolean(s.id_presence);

    let raisonBlocage = null;
    if (dejaPointee) {
      raisonBlocage = "Vous avez déjà pointé pour cette séance.";
    } else if (s.statut !== "ouverte") {
      raisonBlocage = "Cette séance est clôturée.";
    } else if (!dansFenetre) {
      raisonBlocage =
        "La plage horaire de cette séance (délai de grâce compris) est dépassée.";
    }

    res.json({
      id: s.id,
      nom: s.nom,
      module: s.module,
      codeModule: s.code_module,
      groupe: s.groupe,
      enseignant: s.enseignant,
      statut: s.statut,
      debut: s.debut,
      fin: s.fin,
      ouverte,
      dejaPointee,
      presence: dejaPointee
        ? {
            statut: s.statut_presence,
            heurePointage: s.heure_pointage,
          }
        : null,
      raisonBlocage,
      statutPrevu: ouverte
        ? calculerStatutPresence(s.maintenant, s.debut, s.seuil_retard)
        : null,
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Enregistre la présence de l'étudiant connecté (P1-F11, P1-F12, P1-F22, P1-S02, P1-S03, P1-S08).
 * - L'identité vient EXCLUSIVEMENT de req.user.id_utilisateur (jamais du body).
 * - L'horodatage est EXCLUSIVEMENT l'heure du serveur PostgreSQL (CURRENT_TIMESTAMP).
 * - Tout champ client comme date_heure_pointage, id_etudiant ou statut est ignoré.
 */
export async function pointer(req, res, next) {
  const body = req.body ?? {};
  const idEtudiant = req.user.id_utilisateur;
  const idGroupe = req.user.id_groupe;

  const jetonBrut = typeof body.jeton === "string" ? body.jeton.trim() : "";
  const codeBrut =
    typeof body.codeCourt === "string"
      ? body.codeCourt
      : typeof body.code_court === "string"
        ? body.code_court
        : "";

  const modeQr = Boolean(jetonBrut);
  const modeCode = !modeQr && Boolean(codeBrut.trim());

  if (!modeQr && !modeCode) {
    return res.status(400).json({
      message: "Fournissez un jeton QR ou un code court de séance.",
    });
  }

  let idSession = null;
  let codeNormalise = null;
  if (modeQr) {
    idSession = validerIdPositif(body.idSession ?? body.id_session);
    if (!idSession) {
      return res.status(400).json({ message: "Identifiant de séance invalide." });
    }
  } else {
    codeNormalise = normaliserCodeCourt(codeBrut);
    if (!codeNormalise) {
      return res.status(400).json({
        message: "Saisissez un code de séance valide (6 caractères hexadécimaux).",
      });
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let seance;
    if (modeQr) {
      const { rows } = await client.query(
        `SELECT s.id_session,
                s.id_groupe,
                s.nom_session,
                s.statut,
                s.date_heure_debut,
                s.date_heure_fin,
                s.delai_grace_minutes,
                s.seuil_retard_minutes,
                m.nom_module,
                ss.jeton_qr_hash,
                ss.date_expiration,
                CURRENT_TIMESTAMP AS maintenant
         FROM seances s
         JOIN modules m ON m.id_module = s.id_module
         LEFT JOIN seance_secrets ss ON ss.id_session = s.id_session
         WHERE s.id_session = $1
         FOR SHARE OF s`,
        [idSession],
      );
      seance = rows[0];
    } else {
      const hashCode = hacherSecret(codeNormalise);
      const { rows } = await client.query(
        `SELECT s.id_session,
                s.id_groupe,
                s.nom_session,
                s.statut,
                s.date_heure_debut,
                s.date_heure_fin,
                s.delai_grace_minutes,
                s.seuil_retard_minutes,
                m.nom_module,
                ss.code_court_hash,
                ss.date_expiration,
                CURRENT_TIMESTAMP AS maintenant
         FROM seance_secrets ss
         JOIN seances s ON s.id_session = ss.id_session
         JOIN modules m ON m.id_module = s.id_module
         WHERE ss.code_court_hash = $1
           AND ss.date_expiration > CURRENT_TIMESTAMP
         FOR SHARE OF s`,
        [hashCode],
      );
      seance = rows[0];
    }

    if (!seance || seance.statut === "brouillon") {
      await client.query("ROLLBACK");
      return res.status(404).json({
        message: modeCode
          ? "Code de séance invalide ou expiré."
          : "Séance introuvable.",
      });
    }

    if (!idGroupe || String(seance.id_groupe) !== String(idGroupe)) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message: "Vous ne pouvez pointer que pour les séances de votre groupe.",
      });
    }

    // Contrôle du secret (jeton QR ou code court) et de sa date d'expiration (P1-S08)
    const secretCheck = modeQr
      ? verifierSecretValide(
          jetonBrut,
          seance.jeton_qr_hash,
          seance.date_expiration,
          seance.maintenant,
        )
      : verifierSecretValide(
          codeNormalise,
          seance.code_court_hash,
          seance.date_expiration,
          seance.maintenant,
        );

    if (!secretCheck.valide) {
      await client.query("ROLLBACK");
      return res.status(403).json({ message: secretCheck.raison });
    }

    // Contrôle de l'état de la séance (P1-F07 / P1-F11)
    if (seance.statut !== "ouverte") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Cette séance est clôturée. Le pointage n’est plus accepté.",
      });
    }

    // Contrôle de la clôture automatique / délai de grâce (P1-F27 / RC-32)
    if (
      !estDansFenetrePointage(
        seance.maintenant,
        seance.date_heure_fin,
        seance.delai_grace_minutes,
      )
    ) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message:
          "Le délai de grâce de cette séance est dépassé. Le pointage n’est plus accepté.",
      });
    }

    // Vérification unicité explicite (P1-F11 / RC-10)
    const deja = await client.query(
      `SELECT id_presence FROM presences
       WHERE id_session = $1 AND id_etudiant = $2`,
      [seance.id_session, idEtudiant],
    );
    if (deja.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Vous avez déjà pointé pour cette séance.",
      });
    }

    const statut = calculerStatutPresence(
      seance.maintenant,
      seance.date_heure_debut,
      seance.seuil_retard_minutes,
    );
    const origine = modeQr ? "qr" : "code_court";

    const { rows: inserted } = await client.query(
      `INSERT INTO presences (id_session, id_etudiant, date_heure_pointage, statut, origine, id_auteur)
       VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4, $2)
       RETURNING id_presence AS id, id_session, date_heure_pointage AS heure_pointage, statut, origine`,
      [seance.id_session, idEtudiant, statut, origine],
    );

    await client.query("COMMIT");

    res.status(201).json({
      message:
        statut === "present"
          ? "Présence enregistrée avec succès."
          : "Présence enregistrée (en retard).",
      presence: inserted[0],
      seance: {
        id: seance.id_session,
        nom: seance.nom_session,
        module: seance.nom_module,
      },
    });
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    // Violation de contrainte unique (deux requêtes simultanées, L04 / RC-10)
    if (e?.code === "23505") {
      return res.status(409).json({
        message: "Vous avez déjà pointé pour cette séance.",
      });
    }
    next(e);
  } finally {
    client.release();
  }
}

/**
 * Historique personnel de présences et absences de l'étudiant (P1-F18, P1-S07).
 * Filtres optionnels : ?module=<id_module>&statut=<present|retard|absent>
 */
export async function historique(req, res, next) {
  try {
    const idEtudiant = req.user.id_utilisateur;
    const idGroupe = req.user.id_groupe;
    const moduleFiltre = req.query.module ? validerIdPositif(req.query.module) : null;
    const statutFiltre =
      typeof req.query.statut === "string" ? req.query.statut.trim() : "";

    const [modulesRes, lignesRes] = await Promise.all([
      pool.query(
        `SELECT DISTINCT m.id_module AS id, m.code_module AS code, m.nom_module AS nom
         FROM seances s
         JOIN modules m ON m.id_module = s.id_module
         WHERE s.id_groupe = $1 AND s.statut <> 'brouillon'
         ORDER BY m.nom_module`,
        [idGroupe],
      ),
      pool.query(
        `SELECT s.id_session AS id_session,
                s.nom_session AS nom_session,
                s.id_module,
                m.code_module,
                m.nom_module AS module,
                u.nom AS enseignant,
                s.date_heure_debut AS debut,
                s.date_heure_fin AS fin,
                s.statut AS statut_seance,
                p.id_presence,
                p.date_heure_pointage AS heure_pointage,
                p.statut AS statut_presence,
                p.origine,
                j.id_justification,
                j.statut AS statut_justification,
                j.commentaire_enseignant
         FROM seances s
         JOIN modules m ON m.id_module = s.id_module
         JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
         LEFT JOIN presences p
           ON p.id_session = s.id_session AND p.id_etudiant = $1
         LEFT JOIN justifications j
           ON j.id_session = s.id_session AND j.id_etudiant = $1
         WHERE s.id_groupe = $2
           AND s.statut <> 'brouillon'
           AND (p.id_presence IS NOT NULL
                OR s.statut = 'cloturee'
                OR NOW() >= s.date_heure_fin + make_interval(mins => s.delai_grace_minutes))
         ORDER BY s.date_heure_debut DESC`,
        [idEtudiant, idGroupe],
      ),
    ]);

    const toutes = lignesRes.rows.map((r) => ({
      idSession: r.id_session,
      idPresence: r.id_presence,
      nomSession: r.nom_session,
      idModule: r.id_module,
      codeModule: r.code_module,
      module: r.module,
      enseignant: r.enseignant,
      debut: r.debut,
      fin: r.fin,
      heurePointage: r.heure_pointage,
      origine: r.origine,
      statut: r.statut_presence ?? "absent",
      justification: r.id_justification
        ? {
            id: r.id_justification,
            statut: r.statut_justification,
            commentaire: r.commentaire_enseignant,
          }
        : null,
    }));

    const presents = toutes.filter((r) => r.statut === "present").length;
    const retards = toutes.filter((r) => r.statut === "retard").length;
    const absences = toutes.filter((r) => r.statut === "absent").length;
    const total = toutes.length;

    const filtrees = toutes.filter((r) => {
      if (moduleFiltre && Number(r.idModule) !== moduleFiltre) return false;
      if (
        ["present", "retard", "absent"].includes(statutFiltre) &&
        r.statut !== statutFiltre
      ) {
        return false;
      }
      return true;
    });

    res.json({
      modules: modulesRes.rows,
      resume: {
        total,
        presents,
        retards,
        absences,
        taux: calculerTauxAssiduite(presents, retards, total),
      },
      historique: filtrees,
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Lecture unitaire d'une présence (P1-S07 / RC-15).
 * Refuse l'accès si la présence appartient à un autre étudiant (404).
 */
export async function lirePresence(req, res, next) {
  try {
    const idPresence = validerIdPositif(req.params.id);
    if (!idPresence) {
      return res.status(404).json({ message: "Présence introuvable." });
    }
    const { rows } = await pool.query(
      `SELECT p.id_presence AS id,
              p.id_session,
              p.date_heure_pointage AS heure_pointage,
              p.statut,
              p.origine,
              s.nom_session AS nom_session,
              s.date_heure_debut AS debut,
              s.date_heure_fin AS fin,
              m.nom_module AS module
       FROM presences p
       JOIN seances s ON s.id_session = p.id_session
       JOIN modules m ON m.id_module = s.id_module
       WHERE p.id_presence = $1 AND p.id_etudiant = $2`,
      [idPresence, req.user.id_utilisateur],
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "Présence introuvable." });
    }
    res.json(rows[0]);
  } catch (e) {
    next(e);
  }
}

/**
 * Liste des justifications déposées par l'étudiant et de ses absences
 * pouvant encore faire l'objet d'une justification (P1-F24).
 */
export async function listerJustifications(req, res, next) {
  try {
    const idEtudiant = req.user.id_utilisateur;
    const idGroupe = req.user.id_groupe;

    const [justifRes, absencesRes] = await Promise.all([
      pool.query(
        `SELECT j.id_justification AS id,
                j.id_session,
                j.motif,
                j.statut,
                j.commentaire_enseignant AS commentaire,
                j.date_depot AS date_depot,
                j.date_traitement AS date_traitement,
                s.nom_session AS nom_session,
                s.date_heure_debut AS debut,
                s.date_heure_fin AS fin,
                m.nom_module AS module,
                u.nom AS enseignant
         FROM justifications j
         JOIN seances s ON s.id_session = j.id_session
         JOIN modules m ON m.id_module = s.id_module
         JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
         WHERE j.id_etudiant = $1
         ORDER BY j.date_depot DESC`,
        [idEtudiant],
      ),
      pool.query(
        `SELECT s.id_session AS id,
                s.nom_session AS nom,
                s.date_heure_debut AS debut,
                s.date_heure_fin AS fin,
                m.nom_module AS module,
                u.nom AS enseignant
         FROM seances s
         JOIN modules m ON m.id_module = s.id_module
         JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
         LEFT JOIN presences p
           ON p.id_session = s.id_session AND p.id_etudiant = $1
         LEFT JOIN justifications j
           ON j.id_session = s.id_session AND j.id_etudiant = $1
         WHERE s.id_groupe = $2
           AND s.statut <> 'brouillon'
           AND (s.statut = 'cloturee'
                OR NOW() >= s.date_heure_fin + make_interval(mins => s.delai_grace_minutes))
           AND p.id_presence IS NULL
           AND j.id_justification IS NULL
         ORDER BY s.date_heure_debut DESC`,
        [idEtudiant, idGroupe],
      ),
    ]);

    res.json({
      justifications: justifRes.rows,
      absencesAJustifier: absencesRes.rows,
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Lecture unitaire d'une justification (RC-30).
 * Un étudiant ne peut jamais lire la justification d'un autre étudiant.
 */
export async function lireJustification(req, res, next) {
  try {
    const idJustification = validerIdPositif(req.params.id);
    if (!idJustification) {
      return res.status(404).json({ message: "Justification introuvable." });
    }
    const { rows } = await pool.query(
      `SELECT j.id_justification AS id,
              j.id_session,
              j.motif,
              j.statut,
              j.commentaire_enseignant AS commentaire,
              j.date_depot,
              j.date_traitement,
              s.nom_session AS nom_session,
              s.date_heure_debut AS debut,
              m.nom_module AS module
       FROM justifications j
       JOIN seances s ON s.id_session = j.id_session
       JOIN modules m ON m.id_module = s.id_module
       WHERE j.id_justification = $1 AND j.id_etudiant = $2`,
      [idJustification, req.user.id_utilisateur],
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "Justification introuvable." });
    }
    res.json(rows[0]);
  } catch (e) {
    next(e);
  }
}

/**
 * Dépôt d'une justification d'absence en texte (P1-F24).
 * L'identité vient exclusivement de req.user.id_utilisateur.
 * Vérifie que la séance appartient au groupe, est terminée/clôturée,
 * qu'aucune présence n'existe et qu'aucune justification n'a déjà été déposée.
 */
export async function deposerJustification(req, res, next) {
  try {
    const idSession = validerIdPositif(req.body?.idSession ?? req.body?.id_session);
    if (!idSession) {
      return res.status(400).json({ message: "Sélectionnez une séance valide." });
    }

    const validation = validerMotifJustification(req.body?.motif);
    if (!validation.valide) {
      return res.status(400).json({ message: validation.message });
    }

    const idEtudiant = req.user.id_utilisateur;
    const idGroupe = req.user.id_groupe;

    const { rows: seances } = await pool.query(
      `SELECT s.id_session,
              s.id_groupe,
              s.statut,
              s.date_heure_fin,
              s.delai_grace_minutes,
              CURRENT_TIMESTAMP AS maintenant,
              p.id_presence,
              j.id_justification
       FROM seances s
       LEFT JOIN presences p
         ON p.id_session = s.id_session AND p.id_etudiant = $2
       LEFT JOIN justifications j
         ON j.id_session = s.id_session AND j.id_etudiant = $2
       WHERE s.id_session = $1`,
      [idSession, idEtudiant],
    );

    const s = seances[0];
    if (!s || s.statut === "brouillon") {
      return res.status(404).json({ message: "Séance introuvable." });
    }
    if (!idGroupe || String(s.id_groupe) !== String(idGroupe)) {
      return res.status(403).json({
        message: "Vous ne pouvez justifier qu’une absence de votre groupe.",
      });
    }
    const terminee =
      s.statut === "cloturee" ||
      !estDansFenetrePointage(
        s.maintenant,
        s.date_heure_fin,
        s.delai_grace_minutes,
      );
    if (!terminee) {
      return res.status(409).json({
        message:
          "Vous ne pouvez déposer une justification qu’après la clôture de la séance.",
      });
    }
    if (s.id_presence) {
      return res.status(409).json({
        message: "Vous êtes déjà enregistré comme présent pour cette séance.",
      });
    }
    if (s.id_justification) {
      return res.status(409).json({
        message: "Une justification a déjà été déposée pour cette séance.",
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO justifications (id_session, id_etudiant, motif, statut, date_depot)
       VALUES ($1, $2, $3, 'en_attente', CURRENT_TIMESTAMP)
       RETURNING id_justification AS id, id_session, motif, statut, date_depot`,
      [idSession, idEtudiant, validation.motif],
    );

    res.status(201).json({
      message: "Votre justification a été transmise à l’enseignant.",
      justification: rows[0],
    });
  } catch (e) {
    if (e?.code === "23505") {
      return res.status(409).json({
        message: "Une justification a déjà été déposée pour cette séance.",
      });
    }
    next(e);
  }
}
