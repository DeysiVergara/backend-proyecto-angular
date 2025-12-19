// src/routes/proyectos-robotica.routes.js
import { Router } from "express";
import {
  listarProyectos,
  obtenerProyecto,
  crearProyecto,
  actualizarProyecto,
  eliminarProyecto,
  kitsOptions,
} from "../controllers/proyectos-robotica.controller.js";

const router = Router();

// combobox
router.get("/kits/options", kitsOptions);

// CRUD
router.get("/", listarProyectos);
router.get("/:id", obtenerProyecto);
router.post("/", crearProyecto);
router.put("/:id", actualizarProyecto);
router.delete("/:id", eliminarProyecto);

export default router;
