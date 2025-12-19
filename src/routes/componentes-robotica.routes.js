import { Router } from "express";
import {
  listarComponentes,
  obtenerComponente,
  crearComponente,
  actualizarComponente,
  eliminarComponente,
  kitsOptions,
} from "../controllers/componentes-robotica.controller.js";

const router = Router();

// combobox de kits (seleccionar kit registrado)
router.get("/kits/options", kitsOptions);

// CRUD componentes
router.get("/", listarComponentes);
router.get("/:id", obtenerComponente);
router.post("/", crearComponente);
router.put("/:id", actualizarComponente);
router.delete("/:id", eliminarComponente);

export default router;
