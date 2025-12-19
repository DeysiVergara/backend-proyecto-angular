// src/routes/kits-robotica.routes.js
import { Router } from "express";
import {
  listarKitsRobotica,
  obtenerKitRobotica,
  crearKitRobotica,
  actualizarKitRobotica,
  eliminarKitRobotica,
} from "../controllers/kits-robotica.controller.js";

const router = Router();

router.get("/", listarKitsRobotica);
router.get("/:id", obtenerKitRobotica);
router.post("/", crearKitRobotica);
router.put("/:id", actualizarKitRobotica);
router.delete("/:id", eliminarKitRobotica);

export default router;
