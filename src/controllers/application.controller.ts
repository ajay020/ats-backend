import type { Request, Response, NextFunction } from 'express';
import { applicationService } from '@/services/application.service';
import { sendSuccess, sendCreated, sendNoContent } from '@/utils/response';
import type {
    CreateApplicationInput,
    UpdateApplicationInput,
    UpdateStatusInput,
    GetApplicationsQuery,
    CreateNoteInput,
    CreateContactInput,
} from '@/validators/application.validator';

export const applicationController = {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const application = await applicationService.create(
                req.user!.id,
                req.body as CreateApplicationInput,
            );
            sendCreated(res, application, 'Application created');
        } catch (error) { next(error); }
    },

    async findMany(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { data, meta } = await applicationService.findMany(
                req.user!.id,
                req.query as unknown as GetApplicationsQuery,
            );
            sendSuccess(res, data, 'Applications fetched', 200, meta);
        } catch (error) { next(error); }
    },

    async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const application = await applicationService.findById(req.params.id, req.user!.id);
            sendSuccess(res, application, 'Application fetched');
        } catch (error) { next(error); }
    },

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const application = await applicationService.update(
                req.params.id,
                req.user!.id,
                req.body as UpdateApplicationInput,
            );
            sendSuccess(res, application, 'Application updated');
        } catch (error) { next(error); }
    },

    async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const application = await applicationService.updateStatus(
                req.params.id,
                req.user!.id,
                req.body as UpdateStatusInput,
            );
            sendSuccess(res, application, 'Status updated');
        } catch (error) { next(error); }
    },

    async toggleFavorite(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await applicationService.toggleFavorite(req.params.id, req.user!.id);
            sendSuccess(res, result, 'Favorite toggled');
        } catch (error) { next(error); }
    },

    async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await applicationService.delete(req.params.id, req.user!.id);
            sendNoContent(res);
        } catch (error) { next(error); }
    },

    async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const stats = await applicationService.getStats(req.user!.id);
            sendSuccess(res, stats, 'Stats fetched');
        } catch (error) { next(error); }
    },

    async addNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const note = await applicationService.addNote(
                req.params.id,
                req.user!.id,
                req.body as CreateNoteInput,
            );
            sendCreated(res, note, 'Note added');
        } catch (error) { next(error); }
    },

    async deleteNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await applicationService.deleteNote(req.params.noteId, req.user!.id);
            sendNoContent(res);
        } catch (error) { next(error); }
    },

    async addContact(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const contact = await applicationService.addContact(
                req.params.id,
                req.user!.id,
                req.body as CreateContactInput,
            );
            sendCreated(res, contact, 'Contact added');
        } catch (error) { next(error); }
    },

    async deleteContact(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await applicationService.deleteContact(req.params.contactId, req.user!.id);
            sendNoContent(res);
        } catch (error) { next(error); }
    },
};