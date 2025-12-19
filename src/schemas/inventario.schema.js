// src/schemas/inventario.schema.js
import { z } from "zod";

export const inventarioSchema = z.object({
  codigo: z.string().min(1),
  descripcion: z.string().min(1),

  categoriaId: z.number().int().positive(),

  stock: z.number().int().nonnegative().default(0),
});
