import { Router } from "express";
import {
  listarProveedores,
  obtenerProveedor,
  crearProveedor,
  actualizarProveedor,
  eliminarProveedor,
  proveedoresOptions,
} from "../controllers/proveedores.controller.js";

const router = Router();

router.get("/options", proveedoresOptions); // ✅ combo
router.get("/", listarProveedores);
router.get("/:id", obtenerProveedor);
router.post("/", crearProveedor);
router.put("/:id", actualizarProveedor);
router.delete("/:id", eliminarProveedor);

export default router;
