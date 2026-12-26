import pool from '../../../config/database.js'

// Une ligne par étudiant attendu et par séance terminée.
// Attendu = étudiant actif du groupe, ou étudiant ayant pointé (même s'il a changé de groupe).
const SQL = `
  SELECT s.id AS seance, to_char(s.debut, 'YYYY-MM-DD HH24:MI') AS debut, m.intitule AS module,
    g.nom AS groupe, e.nom AS enseignant, u.nom AS etudiant, u.email,
    COALESCE(p.statut, 'absent') AS statut, to_char(p.heure_serveur, 'HH24:MI:SS') AS heure
  FROM seances s
  JOIN modules m ON m.id = s.module_id
  JOIN groupes g ON g.id = s.groupe_id
  JOIN utilisateurs e ON e.id = s.enseignant_id
  JOIN utilisateurs u ON (u.groupe_id = s.groupe_id AND u.role = 'etudiant' AND u.actif)
    OR u.id IN (SELECT etudiant_id FROM presences WHERE seance_id = s.id)
  LEFT JOIN presences p ON p.seance_id = s.id AND p.etudiant_id = u.id
  WHERE s.statut = 'cloturee'
    OR (s.statut = 'ouverte' AND s.fin + make_interval(mins => s.delai_grace_minutes) < NOW())
  ORDER BY s.debut DESC, u.nom`

export async function rapports(req, res, next) {
  try {
    res.json((await pool.query(SQL)).rows)
  } catch (e) { next(e) }
}
