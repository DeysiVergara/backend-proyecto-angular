import { pool } from "../db.js";
import { v4 as uuidv4 } from "uuid"; // puedes instalarlo con npm i uuid
import bcrypt from "bcrypt";

export async function crearUsuario(req, res, next) {
  try {
    const { nombre, apellido, email, password, rol_id } = req.body;
    console.log(req.body);

    if (!nombre || !email || !password) {
      return res
        .status(400)
        .json({ error: "Nombre, email y contraseña son requeridos" });
    }

    // 🔒 Encriptar contraseña antes de guardar
    const hashedPassword = await bcrypt.hash(password, 10); // 10 = nivel de “salt rounds”

    // 🔹 Determina prefijo según el rol
    let prefijo = "user";
    if (rol_id === 1) prefijo = "admin"; // o según tu tabla roles

    // 🔹 Genera un ID único concatenando prefijo + uuid corto
    const id = `${prefijo}_${uuidv4().slice(0, 8)}`;

    const [result] = await pool.execute(
      "INSERT INTO usuarios (id, nombre, apellido, email, password, rol_id) VALUES (?, ?, ?, ?, ?, ?)",
      [id, nombre, apellido, email, hashedPassword, rol_id]
    );

    res.status(201).json({ message: "Usuario creado correctamente", id });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "El email ya existe" });
    }
    next(err);
  }
}
