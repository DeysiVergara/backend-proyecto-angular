// src/routes/insumos.routes.js
import { Router } from "express";
import {
  listarInsumos,
  obtenerInsumo,
  crearInsumo,
  actualizarInsumo,
  eliminarInsumo,
} from "../controllers/registroInsumos.controller.js";

const router = Router();

// CRUD insumos
router.get("/", listarInsumos);
router.get("/:id", obtenerInsumo);
router.post("/", crearInsumo);
router.put("/:id", actualizarInsumo);
router.delete("/:id", eliminarInsumo);

export default router;
