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
    pool.query(`SELECT m.id_module AS id, m.code_module AS code, m.nom_module AS intitule,
      (SELECT MIN(id_enseignant) FROM enseignant_modules WHERE id_module = m.id_module) AS enseignant_id,
      ARRAY(SELECT DISTINCT g.nom_groupe FROM seances s JOIN groupes g ON g.id_groupe = s.id_groupe WHERE s.id_module = m.id_module) AS groupes,
      (SELECT COUNT(*)::int FROM presences p JOIN seances s ON s.id_session = p.id_session WHERE s.id_module = m.id_module) AS presences,
      (SELECT COUNT(*)::int FROM seances s JOIN utilisateurs u ON u.id_groupe = s.id_groupe AND u.est_actif AND u.role = 'etudiant'
        WHERE s.id_module = m.id_module AND s.statut <> 'brouillon') AS attendus
      FROM modules m WHERE m.est_actif ORDER BY m.id_module`),
    pool.query("SELECT id_utilisateur AS id, nom FROM utilisateurs WHERE role = 'enseignant' AND est_actif ORDER BY nom"),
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
      ? await client.query('UPDATE modules SET nom_module=$1 WHERE id_module=$2 AND est_actif RETURNING id_module AS id',
        [intitule, id(req.params.id)])
      : await client.query('INSERT INTO modules (nom_module) VALUES ($1) RETURNING id_module AS id', [intitule])
    if (!r.rows[0]) throw refus('Module introuvable')
    const moduleId = r.rows[0].id
    await client.query('DELETE FROM enseignant_modules WHERE id_module=$1', [moduleId])
    if (enseignant) {
      const a = await client.query(`INSERT INTO enseignant_modules (id_enseignant, id_module)
        SELECT id_utilisateur, $2 FROM utilisateurs WHERE id_utilisateur=$1 AND role='enseignant' AND est_actif`, [enseignant, moduleId])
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
  await pool.query('UPDATE modules SET est_actif = FALSE WHERE id_module = $1', [id(req.params.id)])
  res.json({})
})
