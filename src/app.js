import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import inventarioRoutes from "./routes/inventario.routes.js";
import categoriasRoutes from "./routes/categorias.routes.js";
import equiposRoutes from "./routes/equipos.routes.js";
import userRoutes from "./routes/user.routes.js";
import authRoutes from "./routes/auth.routes.js";
import solicitudesCompraRoutes from "./routes/solicitudCompra.routes.js";
import registroInsumosRoutes from "./routes/registroInsumos.routes.js";
import proveedoresRoutes from "./routes/proveedores.routes.js";
import kitsRoboticaRoutes from "./routes/kits-robotica.routes.js";
import componentesRoboticaRoutes from "./routes/componentes-robotica.routes.js";
import proyectosRoboticaRoutes from "./routes/proyectos-robotica.routes.js";
import path from "path";

const app = express();

app.use(helmet());

const corsOptions = {
  origin: process.env.CLIENT_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions));
app.use(morgan("dev"));
app.use(express.json());
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Rutas
app.use("/api/inventario", inventarioRoutes);
app.use("/api/categorias", categoriasRoutes);
app.use("/api/usuarios", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/equipos", equiposRoutes);
app.use("/api/solicitudes-compra", solicitudesCompraRoutes);
app.use("/api/registro-insumos", registroInsumosRoutes);
app.use("/api/proveedores", proveedoresRoutes);
app.use("/api/kits-robotica", kitsRoboticaRoutes);
app.use("/api/componentes-robotica", componentesRoboticaRoutes);
app.use("/api/proyectos-robotica", proyectosRoboticaRoutes);

// Manejo simple de errores
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Error interno" });
});

export default app;
