import { pool } from "../db.js";

function u2n(v) {
  return v === undefined ? null : v;
}
function emptyToNull(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  return v;
}
function toInt(v, def = 0) {
  if (v === "" || v === null || v === undefined) return def;
  const n = Number(v);
  return Number.isNaN(n) ? def : Math.trunc(n);
}

function normalizar(body) {
  const v = {
    kitId: body.kitId === "" || body.kitId == null ? null : Number(body.kitId),

    nombreComponente: String(body.nombreComponente ?? "").trim(),
    cantidad: toInt(body.cantidad, 1),

    estado: String(body.estado ?? "Operativa").trim(),

    ubicacion: emptyToNull(body.ubicacion),
    observaciones: emptyToNull(body.observaciones),
  };

  if (!v.kitId || Number.isNaN(v.kitId))
    throw new Error("kitId es obligatorio");
  if (!v.nombreComponente) throw new Error("nombreComponente es obligatorio");
  if (v.cantidad < 1) throw new Error("cantidad debe ser >= 1");

  const estadosValidos = ["Operativa", "Incompleto", "Incompleta"];
  if (!estadosValidos.includes(v.estado)) v.estado = "Operativa";

  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));
  return v;
}

const SELECT_COMPONENTES = `
  SELECT
    c.id,
    c.kit_id AS kitId,
    k.codigo_kit AS kitCodigo,
    k.nombre_kit AS kitNombre,

    c.nombre_componente AS nombreComponente,
    c.cantidad,
    c.estado,
    c.ubicacion,
    c.observaciones,

    c.created_at AS createdAt,
    c.updated_at AS updatedAt
  FROM componentes_robotica c
  JOIN kits_robotica k ON k.id = c.kit_id
`;

// GET /api/componentes-robotica?kItId=&estado=&q=
export async function listarComponentes(req, res) {
  try {
    const { kitId, estado, q } = req.query;

    let sql = `${SELECT_COMPONENTES}`;
    const params = [];
    const where = [];

    if (kitId) {
      where.push(`c.kit_id = ?`);
      params.push(Number(kitId));
    }
    if (estado) {
      where.push(`LOWER(c.estado) = LOWER(?)`);
      params.push(String(estado));
    }
    if (q) {
      const like = `%${String(q).toLowerCase()}%`;
      where.push(`(
        LOWER(c.nombre_componente) LIKE ? OR
        LOWER(IFNULL(c.ubicacion,'')) LIKE ? OR
        LOWER(IFNULL(k.codigo_kit,'')) LIKE ? OR
        LOWER(IFNULL(k.nombre_kit,'')) LIKE ?
      )`);
      params.push(like, like, like, like);
    }

    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += ` ORDER BY c.id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar componentes" });
  }
}

// GET /api/componentes-robotica/:id
export async function obtenerComponente(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_COMPONENTES} WHERE c.id = ?`, [
      id,
    ]);
    if (!rows.length)
      return res.status(404).json({ message: "Componente no encontrado" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener componente" });
  }
}

// POST /api/componentes-robotica
export async function crearComponente(req, res) {
  try {
    const v = normalizar(req.body || {});

    const params = [
      v.kitId,
      v.nombreComponente,
      v.cantidad,
      v.estado,
      v.ubicacion,
      v.observaciones,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO componentes_robotica (
        kit_id, nombre_componente, cantidad, estado, ubicacion, observaciones
      ) VALUES (?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_COMPONENTES} WHERE c.id = ?`, [
      result.insertId,
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error creando componente";
    const code =
      msg.includes("obligatorio") || msg.includes("cantidad") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/componentes-robotica/:id
export async function actualizarComponente(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const v = normalizar(req.body || {});

    const params = [
      v.kitId,
      v.nombreComponente,
      v.cantidad,
      v.estado,
      v.ubicacion,
      v.observaciones,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE componentes_robotica SET
        kit_id = ?,
        nombre_componente = ?,
        cantidad = ?,
        estado = ?,
        ubicacion = ?,
        observaciones = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Componente no encontrado" });
    }

    const [rows] = await pool.execute(`${SELECT_COMPONENTES} WHERE c.id = ?`, [
      id,
    ]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error actualizando componente";
    const code =
      msg.includes("obligatorio") || msg.includes("cantidad") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/componentes-robotica/:id
export async function eliminarComponente(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute(
      `DELETE FROM componentes_robotica WHERE id = ?`,
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Componente no encontrado" });
    }

    res.json({ message: "Componente eliminado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error eliminando componente" });
  }
}

// GET /api/componentes-robotica/kits/options
export async function kitsOptions(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, codigo_kit AS codigo, nombre_kit AS nombre
        FROM kits_robotica
        ORDER BY nombre_kit ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error listando kits options" });
  }
}
