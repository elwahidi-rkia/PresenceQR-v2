import pool from '../../../config/database.js'

const TAUX = `
  SELECT s.id, s.debut,
    (SELECT COUNT(*) FROM presences p WHERE p.seance_id = s.id) AS presents,
    (SELECT COUNT(*) FROM utilisateurs u
      WHERE u.groupe_id = s.groupe_id AND u.role = 'etudiant' AND u.actif) AS effectif
  FROM seances s WHERE s.statut <> 'brouillon'`

export async function tableauDeBord(req, res, next) {
  try {
    const [roles, totaux, global, evolution, seances] = await Promise.all([
      pool.query('SELECT role, COUNT(*)::int AS n FROM utilisateurs WHERE actif GROUP BY role'),
      pool.query(`SELECT (SELECT COUNT(*)::int FROM modules WHERE actif) AS modules,
                         (SELECT COUNT(*)::int FROM groupes WHERE actif) AS groupes`),
      pool.query(`SELECT ROUND(100.0 * SUM(presents) / NULLIF(SUM(effectif), 0))::int AS taux FROM (${TAUX}) t`),
      pool.query(`SELECT to_char(debut, 'DD/MM') AS jour,
          ROUND(100.0 * SUM(presents) / NULLIF(SUM(effectif), 0))::int AS taux
        FROM (${TAUX}) t WHERE debut > NOW() - INTERVAL '28 days' AND debut <= NOW()
        GROUP BY jour, debut::date ORDER BY debut::date`),
      pool.query(`SELECT s.id, m.intitule, s.statut, to_char(s.debut, 'DD/MM · HH24:MI') AS quand
        FROM seances s JOIN modules m ON m.id = s.module_id ORDER BY s.debut DESC LIMIT 4`),
    ])
    res.json({
      nom: req.user.nom,
      roles: Object.fromEntries(roles.rows.map((r) => [r.role, r.n])),
      ...totaux.rows[0],
      taux: global.rows[0].taux,
      evolution: evolution.rows,
      seances: seances.rows,
    })
  } catch (e) { next(e) }
}
