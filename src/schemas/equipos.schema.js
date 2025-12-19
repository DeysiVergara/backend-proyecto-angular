// src/schemas/equipos.schema.js
import { z } from "zod";

export const equipoSchema = z.object({
  // tipo de equipo: 'cpu', 'laptop', 'estabilizador', etc.
  tipo: z.string().min(1),

  // comunes
  marca: z.string().min(1),
  modelo: z.string().min(1),
  estado: z.string().min(1),
  fechaRegistro: z.string().min(1), // 'YYYY-MM-DD' desde el front

  // laptop + cpu
  procesador: z.string().optional().nullable(),
  ram: z.string().optional().nullable(),
  disco: z.string().optional().nullable(),
  situacion: z.string().optional().nullable(),

  // cpu
  placa: z.string().optional().nullable(),
  fuentePoder: z.string().optional().nullable(),

  // mantenimiento
  fechaMantenimiento: z.string().optional().nullable(),

  // monitores
  tamanoPantalla: z.string().optional().nullable(),
  resolucionMaxima: z.string().optional().nullable(),

  // cables
  cp: z.string().optional().nullable(),
  vga: z.string().optional().nullable(),

  // estabilizadores
  cantidadSalida: z.number().int().optional().nullable(),
  voltajeNominal: z.string().optional().nullable(),
});
