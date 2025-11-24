import { Router } from "express";

import { upload } from "../Middleware/multer.middleware.js";

import { uploadFile , askQuestion } from "../Controllers/documents.controllers.js";

const router = Router()

router.route('/upload-file').post(upload.single("file"),uploadFile)
router.route('/chat').post(askQuestion)

export default router