import pool from '../../../config/database.js'

const refus = (message) => Object.assign(new Error(message), { status: 400 })
const h = (fn) => (req, res, next) => fn(req, res).catch((e) => {
  if (e.code === '23505') return res.status(400).json({ message: 'Ce nom existe déjà (peut-être un module supprimé).' })
  return e.status ? res.status(e.status).json({ message: e.message }) : next(e)
})
const id = (v) => {
  if (!/^\d+$/.test(String(v))) throw refus('Identifiant invalide')
  return String(v)
}

export const lister = h(async (req, res) => {
  const [m, e] = await Promise.all([
    pool.query(`SELECT m.id, m.code, m.intitule,
      (SELECT MIN(enseignant_id) FROM enseignant_modules WHERE module_id = m.id) AS enseignant_id,
      ARRAY(SELECT DISTINCT g.nom FROM seances s JOIN groupes g ON g.id = s.groupe_id WHERE s.module_id = m.id) AS groupes,
      (SELECT COUNT(*)::int FROM presences p JOIN seances s ON s.id = p.seance_id WHERE s.module_id = m.id) AS presences,
      (SELECT COUNT(*)::int FROM seances s JOIN utilisateurs u ON u.groupe_id = s.groupe_id AND u.actif AND u.role = 'etudiant'
        WHERE s.module_id = m.id AND s.statut <> 'brouillon') AS attendus
      FROM modules m WHERE m.actif ORDER BY m.id`),
    pool.query("SELECT id, nom FROM utilisateurs WHERE role = 'enseignant' AND actif ORDER BY nom"),
  ])
  res.json({ modules: m.rows, enseignants: e.rows })
})

export const enregistrer = h(async (req, res) => {
  const intitule = String(req.body.intitule ?? '').trim()
  if (!intitule || intitule.length > 150) throw refus('Nom obligatoire (150 caractères maximum)')
  const enseignant = req.body.enseignant_id ? id(req.body.enseignant_id) : null
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const r = req.params.id
      ? await client.query('UPDATE modules SET intitule=$1 WHERE id=$2 AND actif RETURNING id',
        [intitule, id(req.params.id)])
      : await client.query('INSERT INTO modules (intitule) VALUES ($1) RETURNING id', [intitule])
    if (!r.rows[0]) throw refus('Module introuvable')
    const moduleId = r.rows[0].id
    await client.query('DELETE FROM enseignant_modules WHERE module_id=$1', [moduleId])
    if (enseignant) {
      const a = await client.query(`INSERT INTO enseignant_modules (enseignant_id, module_id)
        SELECT id, $2 FROM utilisateurs WHERE id=$1 AND role='enseignant' AND actif`, [enseignant, moduleId])
      if (!a.rowCount) throw refus('Enseignant invalide')
    }
    await client.query('COMMIT')
    res.json({})
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
})

// désactivation : l'historique des séances est conservé
export const supprimer = h(async (req, res) => {
  await pool.query('UPDATE modules SET actif = FALSE WHERE id = $1', [id(req.params.id)])
  res.json({})
})