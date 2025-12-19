// src/controllers/kits-robotica.controller.js
import { pool } from "../db.js";

// mysql2 no acepta undefined
function u2n(v) {
  return v === undefined ? null : v;
}

function emptyToNull(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  return v;
}

function hoy() {
  return new Date().toISOString().slice(0, 10);
}

function normalizarKit(body) {
  const v = {
    nombreKit: String(body.nombreKit ?? body.nombre_kit ?? "").trim(),
    codigoKit: String(body.codigoKit ?? body.codigo_kit ?? "").trim(),
    fechaRegistro:
      emptyToNull(body.fechaRegistro ?? body.fecha_registro) ?? hoy(),
    estado: String(body.estado ?? "Operativa").trim(),
    responsable: String(body.responsable ?? "").trim(),
    observaciones: emptyToNull(body.observaciones),
  };

  // Validaciones mínimas
  if (!v.nombreKit) throw new Error("nombreKit es obligatorio");
  if (!v.codigoKit) throw new Error("codigoKit es obligatorio");
  if (!v.responsable) throw new Error("responsable es obligatorio");

  // Normalizar estado
  const estadosValidos = ["Operativa", "Incompleto", "Incompleta"];
  if (!estadosValidos.includes(v.estado)) v.estado = "Operativa";
  if (v.estado === "Incompleta") v.estado = "Incompleto";

  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));
  return v;
}

const SELECT_KITS = `
  SELECT
    id,
    nombre_kit AS nombreKit,
    codigo_kit AS codigoKit,
    fecha_registro AS fechaRegistro,
    estado,
    responsable,
    observaciones,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM kits_robotica
`;

// GET /api/kits-robotica?q=&estado=
export async function listarKitsRobotica(req, res) {
  try {
    const { q, estado } = req.query;

    let sql = `${SELECT_KITS}`;
    const params = [];
    const where = [];

    if (estado) {
      where.push(`LOWER(estado) = LOWER(?)`);
      params.push(String(estado));
    }

    if (q) {
      where.push(`(
        LOWER(nombre_kit) LIKE ? OR
        LOWER(codigo_kit) LIKE ? OR
        LOWER(responsable) LIKE ?
      )`);
      const like = `%${String(q).toLowerCase()}%`;
      params.push(like, like, like);
    }

    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += ` ORDER BY id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar kits de robótica" });
  }
}

// GET /api/kits-robotica/:id
export async function obtenerKitRobotica(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_KITS} WHERE id = ?`, [id]);
    if (!rows.length)
      return res.status(404).json({ message: "Kit no encontrado" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener kit" });
  }
}

// POST /api/kits-robotica
export async function crearKitRobotica(req, res) {
  try {
    const v = normalizarKit(req.body || {});

    const params = [
      v.nombreKit,
      v.codigoKit,
      v.fechaRegistro,
      v.estado,
      v.responsable,
      v.observaciones,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO kits_robotica (
        nombre_kit, codigo_kit, fecha_registro, estado, responsable, observaciones
      ) VALUES (?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_KITS} WHERE id = ?`, [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);

    if (err?.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Ya existe un kit con ese código" });
    }

    const msg = err?.message || "Error creando kit";
    const code = msg.includes("obligatorio") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/kits-robotica/:id
export async function actualizarKitRobotica(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const v = normalizarKit(req.body || {});

    const params = [
      v.nombreKit,
      v.codigoKit,
      v.fechaRegistro,
      v.estado,
      v.responsable,
      v.observaciones,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE kits_robotica SET
        nombre_kit = ?,
        codigo_kit = ?,
        fecha_registro = ?,
        estado = ?,
        responsable = ?,
        observaciones = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Kit no encontrado" });
    }

    const [rows] = await pool.execute(`${SELECT_KITS} WHERE id = ?`, [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);

    if (err?.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Ya existe un kit con ese código" });
    }

    const msg = err?.message || "Error actualizando kit";
    const code = msg.includes("obligatorio") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/kits-robotica/:id
export async function eliminarKitRobotica(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute(
      `DELETE FROM kits_robotica WHERE id = ?`,
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Kit no encontrado" });
    }

    res.json({ message: "Kit eliminado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error eliminando kit" });
  }
}
