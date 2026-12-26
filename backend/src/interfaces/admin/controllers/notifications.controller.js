import pool from '../../../config/database.js'

const FIN = 's.fin + make_interval(mins => s.delai_grace_minutes)'

export async function notifications(req, res, next) {
  try {
    // séances en cours, et séances terminées depuis moins de 24 h (récapitulatif)
    const { rows } = await pool.query(`SELECT s.id, m.intitule AS module, g.nom AS groupe,
        (s.statut = 'ouverte' AND ${FIN} >= NOW()) AS en_cours,
        (SELECT COUNT(*)::int FROM presences p WHERE p.seance_id = s.id) AS presents
      FROM seances s JOIN modules m ON m.id = s.module_id JOIN groupes g ON g.id = s.groupe_id
      WHERE (s.statut = 'ouverte' AND ${FIN} >= NOW())
        OR (s.statut <> 'brouillon' AND s.fin BETWEEN NOW() - INTERVAL '1 day' AND NOW())
      ORDER BY s.debut DESC`)
    res.json(rows)
  } catch (e) { next(e) }
}
