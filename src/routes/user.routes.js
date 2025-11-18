// routes/usuarios.routes.js
import { Router } from "express";
import { crearUsuario } from "../controllers/usuarios.controller.js";

const router = Router();

// router.get("/", list);
// router.get("/:id", getOne);
router.post("/", crearUsuario); // 👈 endpoint que usa tu frontend
// router.patch("/:id", update);
// router.delete("/:id", remove);

export default router;
