import express, { Router } from 'express'
import { exigerConnexion } from '../../middlewares/auth.middleware.js'
import { exigerRole } from '../../middlewares/role.middleware.js'
import { tableauDeBord } from './controllers/admin.controller.js'
import * as u from './controllers/utilisateurs.controller.js'

import * as m from './controllers/modules.controller.js'

import * as g from './controllers/groupes.controller.js'

import { rapports } from './controllers/rapports.controller.js'

import { modifierProfil, profil } from './controllers/profil.controller.js'

import { notifications } from './controllers/notifications.controller.js'

import { ecrireCampus, lireCampus } from './controllers/campus.controller.js'

const router = Router()
router.use(exigerConnexion, exigerRole('administrateur'))
router.get('/tableau-de-bord', tableauDeBord)
router.get('/utilisateurs', u.lister)
router.post('/utilisateurs', u.ajouter)
router.patch('/utilisateurs/:id', u.modifier)
router.post('/utilisateurs/:id/reinitialiser', u.reinitialiser)
router.post('/import', express.text({ type: 'text/csv', limit: '500kb' }), u.importer)
router.get('/modules', m.lister)
router.post('/modules', m.enregistrer)
router.put('/modules/:id', m.enregistrer)
router.delete('/modules/:id', m.supprimer)
router.get('/groupes', g.lister)
router.post('/groupes', g.enregistrer)
router.put('/groupes/:id', g.enregistrer)
router.get('/rapports', rapports)
router.get('/profil', profil)
router.patch('/profil', modifierProfil)
router.get('/notifications', notifications)
router.get('/campus', lireCampus)
router.put('/campus', ecrireCampus)
export default router
