// src/controllers/insumos.controller.js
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

function toInt(v, def = 0) {
  if (v === "" || v === null || v === undefined) return def;
  const n = Number(v);
  return Number.isNaN(n) ? def : Math.trunc(n);
}

function toDecimal(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

// ✅ id nullable seguro (evita NaN)
function toNullableId(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

function normalizar(body) {
  const v = {
    // id NO se manda (AUTO_INCREMENT)
    nombre: String(body.nombre ?? "").trim(),
    categoria: String(body.categoria ?? "").trim(),
    descripcion: emptyToNull(body.descripcion),

    cantidadActual: toInt(body.cantidadActual, 0),
    unidad: String(body.unidad ?? "").trim(),
    stockMinimo: toInt(body.stockMinimo, 0),

    estado: String(body.estado ?? "Activo").trim(),

    // ✅ proveedorId seguro
    proveedorId: toNullableId(body.proveedorId),

    costoUnitario: toDecimal(body.costoUnitario),

    fechaIngreso: emptyToNull(body.fechaIngreso) ?? hoy(),
  };

  // validaciones mínimas
  if (!v.nombre) throw new Error("nombre es obligatorio");
  if (!v.categoria) throw new Error("categoria es obligatoria");
  if (!v.unidad) throw new Error("unidad es obligatoria");
  if (v.cantidadActual < 0)
    throw new Error("cantidadActual no puede ser negativa");
  if (v.stockMinimo < 0) throw new Error("stockMinimo no puede ser negativo");

  const estadosValidos = ["Activo", "Inactivo", "Agotado"];
  if (!estadosValidos.includes(v.estado)) v.estado = "Activo";

  // seguridad final
  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));

  return v;
}

// ✅ OJO: proveedores tiene nombre_empresa (no "nombre")
const SELECT_INSUMOS = `
  SELECT
    i.id,
    i.nombre,
    i.categoria,
    i.descripcion,
    i.cantidad_actual AS cantidadActual,
    i.unidad,
    i.stock_minimo AS stockMinimo,
    i.estado,
    i.proveedor_id AS proveedorId,
    p.nombre_empresa AS proveedorNombre,
    i.costo_unitario AS costoUnitario,
    i.fecha_ingreso AS fechaIngreso,
    i.fecha_actualizacion AS fechaActualizacion
  FROM insumos i
  LEFT JOIN proveedores p ON p.id = i.proveedor_id
`;

// GET /api/insumos?categoria=...&estado=...&q=...
export async function listarInsumos(req, res) {
  try {
    const { categoria, estado, q } = req.query;

    let sql = `${SELECT_INSUMOS}`;
    const params = [];
    const where = [];

    if (categoria) {
      where.push(`LOWER(i.categoria) = LOWER(?)`);
      params.push(String(categoria));
    }
    if (estado) {
      where.push(`LOWER(i.estado) = LOWER(?)`);
      params.push(String(estado));
    }
    if (q) {
      where.push(`(
        LOWER(i.nombre) LIKE ? OR
        LOWER(i.categoria) LIKE ? OR
        LOWER(i.unidad) LIKE ? OR
        LOWER(IFNULL(p.nombre_empresa,'')) LIKE ?
      )`);
      const like = `%${String(q).toLowerCase()}%`;
      params.push(like, like, like, like);
    }

    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += ` ORDER BY i.id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar insumos" });
  }
}

// GET /api/insumos/:id
export async function obtenerInsumo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_INSUMOS} WHERE i.id = ?`, [id]);
    if (!rows.length)
      return res.status(404).json({ message: "Insumo no encontrado" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener insumo" });
  }
}

// POST /api/insumos
export async function crearInsumo(req, res) {
  try {
    const v = normalizar(req.body || {});

    const params = [
      v.nombre,
      v.categoria,
      v.descripcion,
      v.cantidadActual,
      v.unidad,
      v.stockMinimo,
      v.estado,
      v.proveedorId,
      v.costoUnitario,
      v.fechaIngreso,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO insumos (
        nombre, categoria, descripcion,
        cantidad_actual, unidad, stock_minimo,
        estado, proveedor_id, costo_unitario, fecha_ingreso
      ) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_INSUMOS} WHERE i.id = ?`, [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error creando insumo";
    const code = msg.includes("oblig") || msg.includes("no puede") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/insumos/:id
export async function actualizarInsumo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const v = normalizar(req.body || {});

    const params = [
      v.nombre,
      v.categoria,
      v.descripcion,
      v.cantidadActual,
      v.unidad,
      v.stockMinimo,
      v.estado,
      v.proveedorId,
      v.costoUnitario,
      v.fechaIngreso,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE insumos SET
        nombre = ?,
        categoria = ?,
        descripcion = ?,
        cantidad_actual = ?,
        unidad = ?,
        stock_minimo = ?,
        estado = ?,
        proveedor_id = ?,
        costo_unitario = ?,
        fecha_ingreso = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Insumo no encontrado" });
    }

    const [rows] = await pool.execute(`${SELECT_INSUMOS} WHERE i.id = ?`, [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error actualizando insumo";
    const code = msg.includes("oblig") || msg.includes("no puede") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/insumos/:id
export async function eliminarInsumo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute(`DELETE FROM insumos WHERE id = ?`, [
      id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Insumo no encontrado" });
    }

    res.json({ message: "Insumo eliminado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error eliminando insumo" });
  }
}

// GET /api/insumos/proveedores/options  (para llenar combobox)
export async function listarProveedores(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, nombre_empresa AS nombre
        FROM proveedores
        ORDER BY nombre_empresa ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar proveedores" });
  }
}
