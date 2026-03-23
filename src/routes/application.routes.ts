import { Router } from 'express';
import { applicationController } from '@/controllers/application.controller';
import { authenticate } from '@/middlewares/authenticate';
import { validate } from '@/middlewares/validate';
import {
    createApplicationSchema,
    updateApplicationSchema,
    updateStatusSchema,
    getApplicationsSchema,
    applicationIdSchema,
    createNoteSchema,
    createContactSchema,
} from '@/validators/application.validator';

const router = Router();

// All application routes require authentication
router.use(authenticate);

// ── Stats (before /:id to avoid route conflict) ──────────────────────────────
router.get('/stats', applicationController.getStats);

// ── Core CRUD ─────────────────────────────────────────────────────────────────
router.get('/', validate(getApplicationsSchema), applicationController.findMany);
router.post('/', validate(createApplicationSchema), applicationController.create);
router.get('/:id', validate(applicationIdSchema), applicationController.findById);
router.patch('/:id', validate(updateApplicationSchema), applicationController.update);
router.delete('/:id', validate(applicationIdSchema), applicationController.delete);

// ── Status transition ─────────────────────────────────────────────────────────
router.patch('/:id/status', validate(updateStatusSchema), applicationController.updateStatus);

// ── Favorite toggle ───────────────────────────────────────────────────────────
router.patch('/:id/favorite', validate(applicationIdSchema), applicationController.toggleFavorite);

// ── Notes ─────────────────────────────────────────────────────────────────────
router.post('/:id/notes', validate(createNoteSchema), applicationController.addNote);
router.delete('/:id/notes/:noteId', applicationController.deleteNote);

// ── Contacts ──────────────────────────────────────────────────────────────────
router.post('/:id/contacts', validate(createContactSchema), applicationController.addContact);
router.delete('/:id/contacts/:contactId', applicationController.deleteContact);

export { router as applicationRoutes };