import { Router } from "express";
import {
  crearCategoria,
  listarCategorias,
} from "../controllers/categorias.controller.js";

const router = Router();
router.get("/", listarCategorias);
router.post("/", crearCategoria);

export default router;
