// src/routes/solicitudesCompra.routes.js
import { Router } from "express";
import {
  listarSolicitudes,
  obtenerSolicitudPorId,
  crearSolicitud,
  actualizarSolicitud,
  eliminarSolicitud,
} from "../controllers/solicitudCompra.controller.js";

const router = Router();

router.get("/", listarSolicitudes);
router.get("/:id", obtenerSolicitudPorId);
router.post("/", crearSolicitud);
router.put("/:id", actualizarSolicitud);
router.delete("/:id", eliminarSolicitud);

export default router;
