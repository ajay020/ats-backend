import { Router } from "express";
import { applicationController } from "@/controllers/application.controller";
import { validate } from "@/middlewares/validate";
import { createApplicationSchema, getApplicationsSchema } from "@/validators/application.validator";
import { authenticate } from "@/middlewares/authenticate";
import { updateApplicationSchema } from "@/validators/application.validator";


const router = Router();

// All routes protected
router.use(authenticate);

router.post(
    "/",
    validate(createApplicationSchema),
    applicationController.create
);

router.get("/", validate(getApplicationsSchema), applicationController.getAll);

router.patch(
    "/:id",
    validate(updateApplicationSchema),
    applicationController.update
);

router.delete("/:id", applicationController.delete);

router.get("/dashboard", applicationController.dashboard);

export { router as applicationRoutes };