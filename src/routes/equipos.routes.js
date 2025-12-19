// src/routes/equipos.routes.js
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  listarEquipos,
  obtenerEquipoPorId,
  siguienteCodigo,
  crearEquipo,
  actualizarEquipo,
  eliminarEquipo,
  subirFotoEquipo,
} from "../controllers/equipos.controller.js";

const router = Router();
const UPLOAD_DIR = path.join(process.cwd(), "uploads", "equipos");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    cb(null, `eq_${req.params.id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});

// primero rutas "fijas"
router.get("/next-codigo", siguienteCodigo);

// luego rutas normales
router.get("/", listarEquipos);
router.get("/:id", obtenerEquipoPorId);

router.post("/", crearEquipo);
router.put("/:id", actualizarEquipo);
router.delete("/:id", eliminarEquipo);
// ✅ SUBIR FOTO
router.post("/:id/foto", upload.single("foto"), subirFotoEquipo);

export default router;
