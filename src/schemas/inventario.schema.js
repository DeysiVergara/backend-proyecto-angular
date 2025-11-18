import { z } from "zod";

export const inventarioSchema = z.object({
  codigo: z.string().min(1),
  descripcion: z.string().min(1),
  categoria: z
    .enum(["TECLADO", "MOUSE", "CABLE", "LAPTOP", "CPU", "OTRO"])
    .optional(),
  stock: z.number().int().nonnegative().default(0),
});
