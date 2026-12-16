import { Router } from "express";
import validate from "../../middlewares/validate.middleware.js";
import { contactLimiter } from "../../middlewares/rateLimit.middleware.js";
import { contactSchema } from "../../schema/contact.schema.js";
import { submitContactHandler } from "./contact.controller.js";

const router = Router();

router.post("/", contactLimiter, validate(contactSchema), submitContactHandler);

export default router;
