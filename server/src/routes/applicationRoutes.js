import { Router } from "express";
import * as controller from "../controllers/applicationController.js";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";
import {
  applicationParams, noteParams, createSchema, patchSchema, noteSchema, listSchema,
} from "../validators/applicationValidators.js";

const router = Router();
const checkId = validate(applicationParams, "params");

router.use(authenticate);
router.get("/", validate(listSchema, "query"), controller.list);
router.post("/", validate(createSchema), controller.create);
router.get("/:id", checkId, controller.get);
router.patch("/:id", checkId, validate(patchSchema), controller.update);
router.delete("/:id", checkId, controller.remove);
router.post("/:id/notes", checkId, validate(noteSchema), controller.addNote);
router.delete("/:id/notes/:noteId", validate(noteParams, "params"), controller.deleteNote);

export default router;
