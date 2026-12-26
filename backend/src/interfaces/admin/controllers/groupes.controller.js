import pool from '../../../config/database.js'

const refus = (message) => Object.assign(new Error(message), { status: 400 })
const h = (fn) => (req, res, next) => fn(req, res).catch((e) => {
  if (e.code === '23505') return res.status(400).json({ message: 'Ce nom de groupe existe déjà.' })
  return e.status ? res.status(e.status).json({ message: e.message }) : next(e)
})
const id = (v) => {
  if (!/^\d+$/.test(String(v))) throw refus('Identifiant invalide')
  return String(v)
}

export const lister = h(async (req, res) => {
  const [g, e] = await Promise.all([
    pool.query(`SELECT g.id, g.code, g.nom,
      (SELECT COUNT(*)::int FROM presences p JOIN seances s ON s.id = p.seance_id WHERE s.groupe_id = g.id) AS presences,
      (SELECT COUNT(*)::int FROM seances s JOIN utilisateurs u ON u.groupe_id = s.groupe_id AND u.actif AND u.role = 'etudiant'
        WHERE s.groupe_id = g.id AND s.statut <> 'brouillon') AS attendus
      FROM groupes g WHERE g.actif ORDER BY g.id`),
    pool.query("SELECT id, nom, email, groupe_id FROM utilisateurs WHERE role = 'etudiant' AND actif ORDER BY nom"),
  ])
  res.json({ groupes: g.rows, etudiants: e.rows })
})

export const enregistrer = h(async (req, res) => {
  const nom = String(req.body.nom ?? '').trim()
  if (!nom || nom.length > 100) throw refus('Nom obligatoire (100 caractères maximum)')
  const membres = (Array.isArray(req.body.membres) ? req.body.membres : []).map(id)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const r = req.params.id
      ? await client.query('UPDATE groupes SET nom=$1 WHERE id=$2 AND actif RETURNING id', [nom, id(req.params.id)])
      : await client.query('INSERT INTO groupes (nom) VALUES ($1) RETURNING id', [nom])
    if (!r.rows[0]) throw refus('Groupe introuvable')
    await client.query("UPDATE utilisateurs SET groupe_id=$1 WHERE id = ANY($2::bigint[]) AND role='etudiant' AND actif",
      [r.rows[0].id, membres])
    await client.query('COMMIT')
    res.json({})
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
})
