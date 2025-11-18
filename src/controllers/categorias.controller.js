import { pool } from "../db.js";

export async function crearCategoria(req, res, next) {
  try {
    const { nombre, descripcion, tipo } = req.body;
    if (!nombre) return res.status(400).json({ error: "nombre es requerido" });

    const [result] = await pool.execute(
      `INSERT INTO categorias (nombre, descripcion, tipo) VALUES (?,?,?)`,
      [nombre, descripcion ?? null, tipo ?? null]
    );

    const [rows] = await pool.query(
      `SELECT id, nombre, descripcion, tipo FROM categorias WHERE id = ?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    // clave duplicada
    if (e.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "La categoría ya existe" });
    }
    next(e);
  }
}

export async function listarCategorias(_req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, nombre, descripcion, tipo FROM categorias ORDER BY nombre`
    );
    res.json(rows);
  } catch (e) {
    next(e);
  }
}
