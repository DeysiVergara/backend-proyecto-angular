// src/controllers/equipos.controller.js
import { pool } from "../db.js";

/** =========================
 * Helpers
 * ========================= */

// mysql2 no acepta undefined en bind params
function u2n(v) {
  return v === undefined ? null : v;
}

// "" -> null para campos opcionales
function emptyToNull(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  return v;
}

// Normaliza singular/plural
function normalizarNombreTipo(tipo) {
  const t = String(tipo || "")
    .trim()
    .toLowerCase();
  if (!t) return { raw: "", a: "", b: "" };
  // a = original, b = variante sin/ con "s"
  const a = t;
  const b = t.endsWith("s") ? t.slice(0, -1) : `${t}s`;
  return { raw: t, a, b };
}

// Detecta el “key” del tipo aunque venga en plural o con mayúsculas
function tipoKey(tipo) {
  const t = String(tipo || "")
    .trim()
    .toLowerCase();
  if (t.includes("laptop")) return "laptop";
  if (t.includes("impres")) return "impresora";
  if (t.includes("monitor")) return "monitor";
  if (t.includes("cable")) return "cable";
  if (t.includes("estabil")) return "estabilizador";
  if (t.includes("cpu")) return "cpu";
  return "otro";
}

// Prefijo para el código (CPU01, LAP01, etc.)
function prefijoDeTipo(tipo) {
  const t = String(tipo || "")
    .trim()
    .toLowerCase();
  if (t.includes("cpu")) return "CPU";
  if (t.includes("laptop")) return "LAP";
  if (t.includes("monitor")) return "MON";
  if (t.includes("impres")) return "IMP";
  if (t.includes("cable")) return "CAB";
  if (t.includes("estabil")) return "EST";
  // fallback
  const base = String(tipo || "EQP")
    .trim()
    .toUpperCase();
  return base.slice(0, 3) || "EQP";
}

const CAMPOS_COMUNES = ["marca", "modelo", "estado", "fechaRegistro"];

const POR_TIPO = {
  laptop: ["procesador", "ram", "disco", "situacion", "fechaMantenimiento"],
  impresora: ["fechaMantenimiento"],
  monitor: ["tamanoPantalla", "resolucionMaxima", "fechaMantenimiento"],
  cable: ["cp", "vga"],
  estabilizador: ["cantidadSalida", "voltajeNominal"],
  cpu: [
    "procesador",
    "ram",
    "disco",
    "placa",
    "fuentePoder",
    "fechaMantenimiento",
  ],
};

// Obligatorios por tipo (los comunes se completan con defaults)
const OBLIGATORIOS = {
  laptop: ["procesador", "ram", "disco"],
  impresora: [], // si quieres exigir mantenimiento, agrega "fechaMantenimiento"
  monitor: ["tamanoPantalla", "resolucionMaxima"],
  cable: [], // especial: se valida cp OR vga
  estabilizador: ["cantidadSalida", "voltajeNominal"],
  cpu: ["procesador", "ram", "disco", "placa", "fuentePoder"],
};

async function obtenerCategoriaIdPorNombre(tipo) {
  const { a, b } = normalizarNombreTipo(tipo);

  const [rows] = await pool.execute(
    "SELECT id FROM categorias_equipo WHERE LOWER(nombre) IN (?, ?) LIMIT 1",
    [a, b]
  );

  if (!rows.length) throw new Error(`Categoría no existe: ${tipo}`);
  return rows[0].id;
}

async function generarCodigoPorCategoria(categoriaId, tipo) {
  const prefijo = prefijoDeTipo(tipo);

  const [rows] = await pool.execute(
    "SELECT codigo FROM equipos WHERE categoria_id = ? ORDER BY id DESC LIMIT 1",
    [categoriaId]
  );

  const ultimo = rows[0]?.codigo ?? `${prefijo}00`;
  const num = parseInt(String(ultimo).replace(prefijo, ""), 10) || 0;

  return `${prefijo}${String(num + 1).padStart(2, "0")}`;
}

/**
 * Normaliza + valida según tipo:
 * - defaults en comunes
 * - campos que NO aplican se van a null
 * - nunca devuelve undefined
 */
function normalizarEquipoPorTipo(tipo, body) {
  const hoy = new Date().toISOString().slice(0, 10);
  const key = tipoKey(tipo);

  const permitidos = new Set([...CAMPOS_COMUNES, ...(POR_TIPO[key] || [])]);

  // base (todo en null o default)
  const v = {
    tipo, // requerido (nombre categoría)

    // comunes (default)
    marca: body.marca ?? "",
    modelo: body.modelo ?? "",
    estado: body.estado ?? body.situacion ?? "Operativo",
    fechaRegistro: (body.fechaRegistro ?? "").trim?.()
      ? body.fechaRegistro
      : hoy,

    // opcionales (arrancan null)
    fechaMantenimiento: null,
    procesador: null,
    ram: null,
    disco: null,
    situacion: null,
    placa: null,
    fuentePoder: null,
    tamanoPantalla: null,
    resolucionMaxima: null,
    cp: null,
    vga: null,
    cantidadSalida: null,
    voltajeNominal: null,
  };

  // copiar desde body solo los permitidos
  for (const campo of permitidos) {
    if (campo in body) v[campo] = body[campo];
  }

  // limpiar strings opcionales: "" -> null (para DATE y opcionales)
  v.fechaMantenimiento = emptyToNull(v.fechaMantenimiento);
  v.procesador = emptyToNull(v.procesador);
  v.ram = emptyToNull(v.ram);
  v.disco = emptyToNull(v.disco);
  v.situacion = emptyToNull(v.situacion);
  v.placa = emptyToNull(v.placa);
  v.fuentePoder = emptyToNull(v.fuentePoder);
  v.tamanoPantalla = emptyToNull(v.tamanoPantalla);
  v.resolucionMaxima = emptyToNull(v.resolucionMaxima);
  v.cp = emptyToNull(v.cp);
  v.vga = emptyToNull(v.vga);
  v.voltajeNominal = emptyToNull(v.voltajeNominal);

  // int: "" -> null, string -> number
  if (v.cantidadSalida === "" || v.cantidadSalida == null) {
    v.cantidadSalida = null;
  } else {
    v.cantidadSalida = Number(v.cantidadSalida);
    if (Number.isNaN(v.cantidadSalida)) v.cantidadSalida = null;
  }

  // Validación de obligatorios por tipo
  const reqs = OBLIGATORIOS[key] || [];
  for (const campo of reqs) {
    const val = v[campo];
    if (
      val === null ||
      val === undefined ||
      (typeof val === "string" && val.trim() === "")
    ) {
      throw new Error(`Falta campo obligatorio para "${tipo}": ${campo}`);
    }
  }

  // Validación especial: Cable => cp OR vga
  if (key === "cable") {
    if (!v.cp && !v.vga) {
      throw new Error(`Para "Cable" debes enviar cp o vga (al menos uno)`);
    }
  }

  // Seguridad final: nada undefined
  Object.keys(v).forEach((k) => (v[k] = u2n(v[k])));

  return v;
}

/**
 * SELECT base (camelCase para Angular)
 */
const SELECT_EQUIPOS = `
  SELECT
    e.id,
    e.categoria_id AS categoriaId,
    c.nombre AS tipo,
    e.codigo,
    e.marca,
    e.modelo,
    e.estado,
    e.fecha_registro AS fechaRegistro,
    e.fecha_mantenimiento AS fechaMantenimiento,
    e.procesador,
    e.ram,
    e.disco,
    e.situacion,
    e.placa,
    e.fuente_poder AS fuentePoder,
    e.tamano_pantalla AS tamanoPantalla,
    e.resolucion_maxima AS resolucionMaxima,
    e.cp,
    e.vga,
    e.cantidad_salida AS cantidadSalida,
    e.voltaje_nominal AS voltajeNominal,
    e.foto_url AS fotoUrl
  FROM equipos e
  JOIN categorias_equipo c ON c.id = e.categoria_id
`;

/** =========================
 * Controllers
 * ========================= */

export async function subirFotoEquipo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });
    if (!req.file)
      return res
        .status(400)
        .json({ message: "Debes enviar un archivo en 'foto'" });

    const fotoUrl = `/uploads/equipos/${req.file.filename}`;

    const [r] = await pool.execute(
      `UPDATE equipos SET foto_url = ? WHERE id = ?`,
      [fotoUrl, id]
    );

    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Equipo no encontrado" });
    }

    res.json({ id, fotoUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error subiendo foto" });
  }
}

// GET /api/equipos?categoriaId=...&tipo=...
export async function listarEquipos(req, res) {
  try {
    const { categoriaId, tipo } = req.query;

    let sql = `${SELECT_EQUIPOS}`;
    const params = [];

    if (categoriaId) {
      sql += ` WHERE e.categoria_id = ?`;
      params.push(Number(categoriaId));
    } else if (tipo) {
      const { a, b } = normalizarNombreTipo(tipo);
      sql += ` WHERE LOWER(c.nombre) IN (?, ?)`;
      params.push(a, b);
    }

    sql += ` ORDER BY e.id DESC`;

    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al listar equipos" });
  }
}

// GET /api/equipos/:id  ✅ (esto te faltaba)
export async function obtenerEquipoPorId(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [rows] = await pool.execute(`${SELECT_EQUIPOS} WHERE e.id = ?`, [id]);

    if (!rows.length) {
      return res.status(404).json({ message: "Equipo no encontrado" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error al obtener equipo" });
  }
}

// GET /api/equipos/next-codigo?tipo=Impresora  ✅ (opcional, pero útil para tu front)
export async function siguienteCodigo(req, res) {
  try {
    const tipo = String(req.query.tipo || "").trim();
    if (!tipo)
      return res.status(400).json({ message: 'Query "tipo" es requerida' });

    const categoriaId = await obtenerCategoriaIdPorNombre(tipo);
    const codigo = await generarCodigoPorCategoria(categoriaId, tipo);

    res.json({ codigo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || "Error generando código" });
  }
}

// POST /api/equipos
export async function crearEquipo(req, res) {
  try {
    if (!req.body?.tipo) {
      return res
        .status(400)
        .json({ message: 'El campo "tipo" es obligatorio' });
    }

    const v = normalizarEquipoPorTipo(req.body.tipo, req.body);

    const categoriaId = await obtenerCategoriaIdPorNombre(v.tipo);
    const codigo = await generarCodigoPorCategoria(categoriaId, v.tipo);

    const params = [
      categoriaId,
      codigo,
      v.marca,
      v.modelo,
      v.estado,
      v.fechaRegistro,
      v.procesador,
      v.ram,
      v.disco,
      v.situacion,
      v.fechaMantenimiento,
      v.placa,
      v.fuentePoder,
      v.tamanoPantalla,
      v.resolucionMaxima,
      v.cp,
      v.vga,
      v.cantidadSalida,
      v.voltajeNominal,
    ].map(u2n);

    const [result] = await pool.execute(
      `INSERT INTO equipos (
        categoria_id, codigo, marca, modelo, estado,
        fecha_registro, procesador, ram, disco, situacion,
        fecha_mantenimiento, placa, fuente_poder,
        tamano_pantalla, resolucion_maxima, cp, vga,
        cantidad_salida, voltaje_nominal
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      params
    );

    const [rows] = await pool.execute(`${SELECT_EQUIPOS} WHERE e.id = ?`, [
      result.insertId,
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error creando equipo";
    const code =
      msg.startsWith("Falta campo") || msg.includes("Cable") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// PUT /api/equipos/:id
export async function actualizarEquipo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    if (!req.body?.tipo) {
      return res
        .status(400)
        .json({ message: 'El campo "tipo" es obligatorio' });
    }

    const v = normalizarEquipoPorTipo(req.body.tipo, req.body);
    const categoriaId = await obtenerCategoriaIdPorNombre(v.tipo);

    const params = [
      categoriaId,
      v.marca,
      v.modelo,
      v.estado,
      v.fechaRegistro,
      v.procesador,
      v.ram,
      v.disco,
      v.situacion,
      v.fechaMantenimiento,
      v.placa,
      v.fuentePoder,
      v.tamanoPantalla,
      v.resolucionMaxima,
      v.cp,
      v.vga,
      v.cantidadSalida,
      v.voltajeNominal,
      id,
    ].map(u2n);

    const [result] = await pool.execute(
      `UPDATE equipos SET
        categoria_id = ?,
        marca = ?,
        modelo = ?,
        estado = ?,
        fecha_registro = ?,
        procesador = ?,
        ram = ?,
        disco = ?,
        situacion = ?,
        fecha_mantenimiento = ?,
        placa = ?,
        fuente_poder = ?,
        tamano_pantalla = ?,
        resolucion_maxima = ?,
        cp = ?,
        vga = ?,
        cantidad_salida = ?,
        voltaje_nominal = ?
      WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Equipo no encontrado" });
    }

    const [rows] = await pool.execute(`${SELECT_EQUIPOS} WHERE e.id = ?`, [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    const msg = err?.message || "Error actualizando equipo";
    const code =
      msg.startsWith("Falta campo") || msg.includes("Cable") ? 400 : 500;
    res.status(code).json({ message: msg });
  }
}

// DELETE /api/equipos/:id
export async function eliminarEquipo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ message: "ID inválido" });

    const [result] = await pool.execute("DELETE FROM equipos WHERE id = ?", [
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Equipo no encontrado" });
    }

    res.json({ message: "Equipo eliminado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error eliminando equipo" });
  }
}
