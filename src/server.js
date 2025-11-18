import "dotenv/config.js";
import app from "./app.js";
import { pool } from "./db.js";

const port = Number(process.env.PORT || 3000);

(async () => {
  // prueba de conexión a DB al arrancar
  const [rows] = await pool.query("SELECT 1 + 1 AS result");
  console.log("DB ok:", rows[0].result === 2);

  app.listen(port, () => {
    console.log(`API corriendo en http://localhost:${port}`);
  });
})();
