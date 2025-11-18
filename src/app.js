import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import inventarioRoutes from "./routes/inventario.routes.js";
import categoriasRoutes from "./routes/categorias.routes.js";
import userRoutes from "./routes/user.routes.js";
import authRoutes from "./routes/auth.routes.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
app.use(morgan("dev"));
app.use(express.json());

// Rutas
app.use("/api/inventario", inventarioRoutes);
app.use("/api/categorias", categoriasRoutes);
app.use("/api/usuarios", userRoutes);
app.use("/api/auth", authRoutes);

// Salud
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Manejo simple de errores
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Error interno" });
});

export default app;
