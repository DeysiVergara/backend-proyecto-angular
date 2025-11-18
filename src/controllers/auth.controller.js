import { pool } from "../db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ error: "Email y contraseña son requeridos" });

    // Trae usuario + nombre de rol (si existe)
    const [rows] = await pool.query(
      `SELECT u.id, u.nombre, u.apellido, u.email, u.password, u.rol_id, r.nombre AS rol
          FROM usuarios u
          LEFT JOIN roles r ON r.id = u.rol_id
        WHERE u.email = ? LIMIT 1`,
      [email]
    );

    if (!rows.length)
      return res.status(404).json({ error: "Usuario no encontrado" });
    const user = rows[0];

    // Verifica hash
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "Credenciales inválidas" });

    // Genera JWT
    const token = jwt.sign(
      { sub: user.id, role: user.rol || "user" },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || "1d" }
    );

    // Respuesta
    res.json({
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        role: user.rol || "user",
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function me(req, res) {
  // req.user viene del middleware con {sub, role}
  res.json({ id: req.user.sub, role: req.user.role });
}
