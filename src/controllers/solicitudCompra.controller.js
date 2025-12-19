// src/controllers/solicitudesCompra.controller.js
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
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function normalizar(body) {
  const v = {
    nombreInsumo: (body.nombreInsumo ?? "").trim(),
    cantidad: body.cantidad,
    tipoInsumo: (body.tipoInsumo ?? "").trim(),
    motivo: (body.motivo ?? "").trim(),
    fechaSolicitud: emptyToNull(body.fechaSolicitud) ?? hoy(),
    prioridad: (body.prioridad ?? "Media").trim(),
    solicitadoPor: (body.solicitadoPor ?? "").trim(),
    estado: (body.estado ?? "Pendiente").trim(),
    observaciones: emptyToNull(body.observaciones),
    fechaAprobacion: emptyToNull(body.fechaAprobacion),
  };

  // cantidad a number
  v.cantidad = Number(v.cantidad);
  if (Number.isNaN(v.cantidad)) v.cantidad = 0;

  // validaciones mínimas
  if (!v.nombreInsumo) throw new Error("nombreInsumo es obligatorio");
  if (!v.tipoInsumo) throw new Error("tipoInsumo es obligatorio");
  if (!v.motivo) throw new Error("motivo es obligatorio");
  if (!v.solicitadoPor) throw new Error("solicitadoPor es obligatorio");
  if (v.cantidad < 1) throw new Error("cantidad debe ser >= 1");

  // defaults válidos (opcional)
  const prioridades = ["Alta", "Media", "Baja"];
  if (!prioridades.includes(v.prioridad)) v.prioridad = "Media";

  const estados = ["Pendiente", "Aprobado", "Rechazado"];
  if (!estados.includes(v.estado)) v.estado = "Pendiente";

  // si aprueba y no manda fecha, usa hoy
  if (v.estado === "Aprobado" && !v.fechaAprobacion) {
    v.fechaAprobacion = hoy();
  }

  // seguridad final: nada undefined
  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));

  return v;
}

const SELECT_SOL = `
  SELECT
    id,
    nombre_insumo AS nombreInsumo,
    cantidad,
    tipo_insumo AS tipoInsumo,
    motivo,
    fecha_solicitud AS fechaSolicitud,
    prioridad,
    solicitado_por AS solicitadoPor,
    estado,
    observaciones,
    fecha_aprobacion AS fechaAprobacion,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM solicitudes_compra
`;

// GET /api/solicitudes-compra?estado=Pendiente&prioridad=Alta&q=...
export async function listarSolicitudes(req, res) {
  try {
    const { estado, prioridad, q } = req.query;

    let sql = `${SELECT_SOL}`;
    const params = [];
    const where = [];

    if (estado) {
      where.push(`estado = ?`);
      params.push(String(estado));
    }
    if (prioridad) {
      where.push(`prioridad = ?`);
      params.push(String(prioridad));
    }
    if (q) {
      where.push(`(
        LOWER(nombre_insumo) LIKE ? OR
        LOWER(tipo_insumo) LIKE ? OR
        LOWER(solicitado_por) LIKE ? OR
        LOWER(motivo) LIKE ?
      )`);
      const like = `%${String(q).toLowerCase()}%`;
      params.push(like, like, like, like);
    }

    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += ` ORDER BY id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar solicitudes" });
  }
}

// GET /api/solicitudes-compra/:id
export async function obtenerSolicitudPorId(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_SOL} WHERE id = ?`, [id]);
    if (!rows.length)
      return res.status(404).json({ message: "Solicitud no encontrada" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener solicitud" });
  }
}

// POST /api/solicitudes-compra
export async function crearSolicitud(req, res) {
  try {
    const v = normalizar(req.body || {});

    const params = [
      v.nombreInsumo,
      v.cantidad,
      v.tipoInsumo,
      v.motivo,
      v.fechaSolicitud,
      v.prioridad,
      v.solicitadoPor,
      v.estado,
      v.observaciones,
      v.fechaAprobacion,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO solicitudes_compra (
        nombre_insumo, cantidad, tipo_insumo, motivo, fecha_solicitud,
        prioridad, solicitado_por, estado, observaciones, fecha_aprobacion
      ) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_SOL} WHERE id = ?`, [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error creando solicitud";
    const code = msg.includes("obligatorio") || msg.includes(">=") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/solicitudes-compra/:id
export async function actualizarSolicitud(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const v = normalizar(req.body || {});

    const params = [
      v.nombreInsumo,
      v.cantidad,
      v.tipoInsumo,
      v.motivo,
      v.fechaSolicitud,
      v.prioridad,
      v.solicitadoPor,
      v.estado,
      v.observaciones,
      v.fechaAprobacion,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE solicitudes_compra SET
        nombre_insumo = ?,
        cantidad = ?,
        tipo_insumo = ?,
        motivo = ?,
        fecha_solicitud = ?,
        prioridad = ?,
        solicitado_por = ?,
        estado = ?,
        observaciones = ?,
        fecha_aprobacion = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Solicitud no encontrada" });
    }

    const [rows] = await pool.execute(`${SELECT_SOL} WHERE id = ?`, [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error actualizando solicitud";
    const code = msg.includes("obligatorio") || msg.includes(">=") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/solicitudes-compra/:id
export async function eliminarSolicitud(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute(
      `DELETE FROM solicitudes_compra WHERE id = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Solicitud no encontrada" });
    }

    res.json({ message: "Solicitud eliminada" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error eliminando solicitud" });
  }
}
