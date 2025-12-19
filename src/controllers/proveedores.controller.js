// src/controllers/proveedores.controller.js
import { pool } from "../db.js";

function u2n(v) {
  return v === undefined ? null : v;
}

function emptyToNull(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  return v;
}

function normalizar(body) {
  const v = {
    nombreEmpresa: String(
      body.nombreEmpresa ?? body.nombre_empresa ?? ""
    ).trim(),
    ruc: String(body.ruc ?? "").trim(),

    rubro: emptyToNull(body.rubro),
    telefono: emptyToNull(body.telefono),
    correo: emptyToNull(body.correo),
    direccion: emptyToNull(body.direccion),
    contacto: emptyToNull(body.contacto),
    productos: emptyToNull(body.productos),
    frecuenciaCompra: emptyToNull(
      body.frecuenciaCompra ?? body.frecuencia_compra
    ),
    comentarios: emptyToNull(body.comentarios),
  };

  if (!v.nombreEmpresa) throw new Error("nombreEmpresa es obligatorio");
  if (!v.ruc) throw new Error("ruc es obligatorio");

  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));
  return v;
}

const SELECT_PROVEEDORES = `
  SELECT
    id,
    nombre_empresa AS nombreEmpresa,
    ruc,
    rubro,
    telefono,
    correo,
    direccion,
    contacto,
    productos,
    frecuencia_compra AS frecuenciaCompra,
    comentarios,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM proveedores
`;

// GET /api/proveedores?q=
export async function listarProveedores(req, res) {
  try {
    const { q } = req.query;

    let sql = `${SELECT_PROVEEDORES}`;
    const params = [];

    if (q) {
      sql += ` WHERE
        LOWER(nombre_empresa) LIKE ? OR
        LOWER(ruc) LIKE ? OR
        LOWER(IFNULL(rubro,'')) LIKE ?
      `;
      const like = `%${String(q).toLowerCase()}%`;
      params.push(like, like, like);
    }

    sql += ` ORDER BY id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar proveedores" });
  }
}

// GET /api/proveedores/:id
export async function obtenerProveedor(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_PROVEEDORES} WHERE id = ?`, [
      id,
    ]);
    if (!rows.length)
      return res.status(404).json({ message: "Proveedor no encontrado" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener proveedor" });
  }
}

// POST /api/proveedores
export async function crearProveedor(req, res) {
  try {
    const v = normalizar(req.body || {});

    const params = [
      v.nombreEmpresa,
      v.ruc,
      v.rubro,
      v.telefono,
      v.correo,
      v.direccion,
      v.contacto,
      v.productos,
      v.frecuenciaCompra,
      v.comentarios,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO proveedores (
        nombre_empresa, ruc, rubro, telefono, correo,
        direccion, contacto, productos, frecuencia_compra, comentarios
      ) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_PROVEEDORES} WHERE id = ?`, [
      result.insertId,
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);

    // ruc duplicado
    if (err?.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Ya existe un proveedor con ese RUC" });
    }

    const msg = err?.message || "Error creando proveedor";
    const code = msg.includes("obligatorio") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/proveedores/:id
export async function actualizarProveedor(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const v = normalizar(req.body || {});

    const params = [
      v.nombreEmpresa,
      v.ruc,
      v.rubro,
      v.telefono,
      v.correo,
      v.direccion,
      v.contacto,
      v.productos,
      v.frecuenciaCompra,
      v.comentarios,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE proveedores SET
        nombre_empresa = ?,
        ruc = ?,
        rubro = ?,
        telefono = ?,
        correo = ?,
        direccion = ?,
        contacto = ?,
        productos = ?,
        frecuencia_compra = ?,
        comentarios = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Proveedor no encontrado" });
    }

    const [rows] = await pool.execute(`${SELECT_PROVEEDORES} WHERE id = ?`, [
      id,
    ]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);

    if (err?.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Ya existe un proveedor con ese RUC" });
    }

    const msg = err?.message || "Error actualizando proveedor";
    const code = msg.includes("obligatorio") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/proveedores/:id
export async function eliminarProveedor(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute(
      `DELETE FROM proveedores WHERE id = ?`,
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Proveedor no encontrado" });
    }

    res.json({ message: "Proveedor eliminado" });
  } catch (err) {
    console.error(err);

    // Si tienes FK (insumos.proveedor_id) puede fallar si usaste RESTRICT.
    res.status(500).json({ message: "Error eliminando proveedor" });
  }
}

// GET /api/proveedores/options  (para combobox: id + nombre)
export async function proveedoresOptions(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, nombre_empresa AS nombre FROM proveedores ORDER BY nombre_empresa ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Error al listar opciones de proveedores" });
  }
}
