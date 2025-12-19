// src/controllers/categorias.controller.js
import { pool } from "../db.js"; // 👈 AJUSTA ESTE IMPORT SI TU ARCHIVO SE LLAMA DISTINTO

// =============================================
// GET /categorias
// =============================================
export const getCategorias = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, nombre, tipo, prefijo_codigo, imagen
      FROM categorias_equipo
      ORDER BY nombre ASC`
    );

    const categorias = rows.map((cat) => ({
      ...cat,
      // ajusta la ruta según dónde tengas las imágenes en Angular
      imagen_url: `/assets/img/categorias/${cat.imagen}`,
    }));

    return res.json(categorias);
  } catch (error) {
    console.error("Error al obtener categorías:", error);
    return res.status(500).json({
      message: "Error interno del servidor al obtener categorías",
      error: error.message,
    });
  }
};

// =============================================
// POST /categorias (opcional)
// =============================================
export const crearCategoria = async (req, res) => {
  try {
    const { nombre, tipo, prefijo_codigo, imagen } = req.body;

    const [result] = await pool.query(
      `INSERT INTO categorias_equipo (nombre, tipo, prefijo_codigo, imagen)
      VALUES (?, ?, ?, ?)`,
      [nombre, tipo, prefijo_codigo, imagen]
    );

    return res.status(201).json({
      id: result.insertId,
      nombre,
      tipo,
      prefijo_codigo,
      imagen,
    });
  } catch (error) {
    console.error("Error al crear la categoría:", error);
    return res.status(500).json({
      message: "Error al crear categoría",
      error: error.message,
    });
  }
};
