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
    pool.query(`SELECT g.id_groupe AS id, g.code_groupe AS code, g.nom_groupe AS nom,
      (SELECT COUNT(*)::int FROM presences p JOIN seances s ON s.id_session = p.id_session WHERE s.id_groupe = g.id_groupe) AS presences,
      (SELECT COUNT(*)::int FROM seances s JOIN utilisateurs u ON u.id_groupe = s.id_groupe AND u.est_actif AND u.role = 'etudiant'
        WHERE s.id_groupe = g.id_groupe AND s.statut <> 'brouillon') AS attendus
      FROM groupes g WHERE g.est_actif ORDER BY g.id_groupe`),
    pool.query("SELECT id_utilisateur AS id, nom, email, id_groupe AS groupe_id FROM utilisateurs WHERE role = 'etudiant' AND est_actif ORDER BY nom"),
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
      ? await client.query('UPDATE groupes SET nom_groupe=$1 WHERE id_groupe=$2 AND est_actif RETURNING id_groupe AS id', [nom, id(req.params.id)])
      : await client.query('INSERT INTO groupes (nom_groupe) VALUES ($1) RETURNING id_groupe AS id', [nom])
    if (!r.rows[0]) throw refus('Groupe introuvable')
    await client.query("UPDATE utilisateurs SET id_groupe=$1 WHERE id_utilisateur = ANY($2::bigint[]) AND role='etudiant' AND est_actif",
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
