import { Request, Response, NextFunction } from "express";
import { applicationService } from "@/services/application.service";

export const applicationController = {
    async create(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user!.id;

            const application = await applicationService.create(
                userId,
                req.body
            );

            res.status(201).json(application);
        } catch (error) {
            next(error);
        }
    },

    async getAll(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user!.id;

            const applications = await applicationService.getAll(
                userId,
                req.query
            );

            res.status(200).json(applications);
        } catch (error) {
            next(error);
        }
    },

    async update(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user!.id;
            const { id } = req.params;

            const updated = await applicationService.update(
                userId,
                id,
                req.body
            );

            res.status(200).json(updated);
        } catch (error) {
            next(error);
        }
    },

    async delete(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user!.id;
            const { id } = req.params;

            await applicationService.delete(userId, id);

            res.status(204).send();
        } catch (error) {
            next(error);
        }
    },
    async dashboard(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user!.id;

            const data = await applicationService.getDashboard(userId);

            res.status(200).json(data);
        } catch (error) {
            next(error);
        }
    }
};