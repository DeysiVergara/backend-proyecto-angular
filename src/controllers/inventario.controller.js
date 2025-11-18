import { pool } from "../db.js";
import { inventarioSchema } from "../schemas/inventario.schema.js";

export async function list(req, res, next) {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM inventario ORDER BY id DESC"
    );
    res.json(rows);
  } catch (e) {
    next(e);
  }
}

export async function getOne(req, res, next) {
  try {
    const [rows] = await pool.query("SELECT * FROM inventario WHERE id=?", [
      req.params.id,
    ]);
    if (!rows.length) return res.status(404).json({ error: "No encontrado" });
    res.json(rows[0]);
  } catch (e) {
    next(e);
  }
}

export async function create(req, res, next) {
  try {
    const data = inventarioSchema.parse(req.body);
    const [result] = await pool.query(
      "INSERT INTO inventario (codigo, descripcion, categoria, stock) VALUES (?,?,?,?)",
      [data.codigo, data.descripcion, data.categoria ?? "OTRO", data.stock ?? 0]
    );
    const [rows] = await pool.query("SELECT * FROM inventario WHERE id=?", [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (e) {
    next(e);
  }
}

export async function update(req, res, next) {
  try {
    // validación parcial
    const partial = inventarioSchema.partial().parse(req.body);
    const [result] = await pool.query("UPDATE inventario SET ? WHERE id=?", [
      partial,
      req.params.id,
    ]);
    if (!result.affectedRows)
      return res.status(404).json({ error: "No encontrado" });
    const [rows] = await pool.query("SELECT * FROM inventario WHERE id=?", [
      req.params.id,
    ]);
    res.json(rows[0]);
  } catch (e) {
    next(e);
  }
}

export async function remove(req, res, next) {
  try {
    const [result] = await pool.query("DELETE FROM inventario WHERE id=?", [
      req.params.id,
    ]);
    if (!result.affectedRows)
      return res.status(404).json({ error: "No encontrado" });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
}
