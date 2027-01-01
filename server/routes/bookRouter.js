import express from 'express';

import { isAuthenticated, isAuthorized } from '../middlewares/authMiddleware.js';

import {
  addBook,
  deleteBook,
  getAllBooks,
} from '../controllers/bookController.js';
import { upload } from '../middlewares/upload.js';


const router = express.Router();

router.post(
  "/admin/add",
  isAuthenticated,
  isAuthorized("admin"),
  upload,
  addBook
);

router.get("/", getAllBooks);
router.delete("/:id", isAuthenticated, isAuthorized("admin"), deleteBook);


export default router;