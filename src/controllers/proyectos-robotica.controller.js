// src/controllers/proyectos-robotica.controller.js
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

function toInt(v, def = null) {
  if (v === "" || v === null || v === undefined) return def;
  const n = Number(v);
  return Number.isNaN(n) ? def : Math.trunc(n);
}

const ESTADOS_VALIDOS = ["En Curso", "Incompleto", "Finalizado"];

function normalizar(body) {
  const v = {
    kitId: toInt(body.kitId ?? body.kit_id, null),

    nombreProyecto: String(
      body.nombreProyecto ?? body.nombre_proyecto ?? ""
    ).trim(),
    responsable: String(body.responsable ?? "").trim(),

    fechaInicio: emptyToNull(body.fechaInicio ?? body.fecha_inicio) ?? hoy(),
    fechaFin: emptyToNull(body.fechaFin ?? body.fecha_fin),

    estado: String(body.estado ?? "En Curso").trim(),
    descripcion: emptyToNull(body.descripcion),
  };

  if (!v.kitId) throw new Error("kitId es obligatorio");
  if (!v.nombreProyecto) throw new Error("nombreProyecto es obligatorio");
  if (!v.responsable) throw new Error("responsable es obligatorio");

  if (!ESTADOS_VALIDOS.includes(v.estado)) v.estado = "En Curso";

  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));
  return v;
}

const SELECT_PROYECTOS = `
  SELECT
    p.id,
    p.kit_id AS kitId,
    k.codigo_kit AS codigoKit,
    k.nombre_kit AS nombreKit,
    k.estado AS estadoKit,

    p.nombre_proyecto AS nombreProyecto,
    p.responsable,
    p.fecha_inicio AS fechaInicio,
    p.fecha_fin AS fechaFin,
    p.estado,
    p.descripcion,

    p.created_at AS createdAt,
    p.updated_at AS updatedAt
  FROM proyectos_robotica p
  JOIN kits_robotica k ON k.id = p.kit_id
`;

// GET /api/proyectos-robotica?kItId=&estado=&q=
export async function listarProyectos(req, res) {
  try {
    const { kitId, estado, q } = req.query;

    let sql = `${SELECT_PROYECTOS}`;
    const where = [];
    const params = [];

    if (kitId) {
      where.push("p.kit_id = ?");
      params.push(Number(kitId));
    }
    if (estado) {
      where.push("LOWER(p.estado) = LOWER(?)");
      params.push(String(estado));
    }
    if (q) {
      where.push(`(
        LOWER(p.nombre_proyecto) LIKE ? OR
        LOWER(p.responsable) LIKE ? OR
        LOWER(p.estado) LIKE ? OR
        LOWER(k.codigo_kit) LIKE ? OR
        LOWER(k.nombre_kit) LIKE ?
      )`);
      const like = `%${String(q).toLowerCase()}%`;
      params.push(like, like, like, like, like);
    }

    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += ` ORDER BY p.id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar proyectos" });
  }
}

// GET /api/proyectos-robotica/:id
export async function obtenerProyecto(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_PROYECTOS} WHERE p.id = ?`, [
      id,
    ]);
    if (!rows.length)
      return res.status(404).json({ message: "Proyecto no encontrado" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener proyecto" });
  }
}

// POST /api/proyectos-robotica
export async function crearProyecto(req, res) {
  try {
    const v = normalizar(req.body || {});

    // (opcional pero útil) validar que exista el kit
    const [kitRows] = await pool.execute(
      `SELECT id FROM kits_robotica WHERE id = ? LIMIT 1`,
      [v.kitId]
    );
    if (!kitRows.length)
      return res.status(400).json({ message: "El kitId no existe" });

    const params = [
      v.kitId,
      v.nombreProyecto,
      v.responsable,
      v.fechaInicio,
      v.fechaFin,
      v.estado,
      v.descripcion,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO proyectos_robotica (
        kit_id, nombre_proyecto, responsable,
        fecha_inicio, fecha_fin, estado, descripcion
      ) VALUES (?,?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_PROYECTOS} WHERE p.id = ?`, [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error creando proyecto";
    const code =
      msg.includes("obligatorio") || msg.includes("no existe") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/proyectos-robotica/:id
export async function actualizarProyecto(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const v = normalizar(req.body || {});

    const [kitRows] = await pool.execute(
      `SELECT id FROM kits_robotica WHERE id = ? LIMIT 1`,
      [v.kitId]
    );
    if (!kitRows.length)
      return res.status(400).json({ message: "El kitId no existe" });

    const params = [
      v.kitId,
      v.nombreProyecto,
      v.responsable,
      v.fechaInicio,
      v.fechaFin,
      v.estado,
      v.descripcion,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE proyectos_robotica SET
        kit_id = ?,
        nombre_proyecto = ?,
        responsable = ?,
        fecha_inicio = ?,
        fecha_fin = ?,
        estado = ?,
        descripcion = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Proyecto no encontrado" });
    }

    const [rows] = await pool.execute(`${SELECT_PROYECTOS} WHERE p.id = ?`, [
      id,
    ]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error actualizando proyecto";
    const code =
      msg.includes("obligatorio") || msg.includes("no existe") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/proyectos-robotica/:id
export async function eliminarProyecto(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute(
      `DELETE FROM proyectos_robotica WHERE id = ?`,
      [id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Proyecto no encontrado" });

    res.json({ message: "Proyecto eliminado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error eliminando proyecto" });
  }
}

// GET /api/proyectos-robotica/kits/options  (combobox)
export async function kitsOptions(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, codigo_kit AS codigo, nombre_kit AS nombre, estado
        FROM kits_robotica
        ORDER BY nombre_kit ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar kits options" });
  }
}
