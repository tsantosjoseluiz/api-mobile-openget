const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/mascaras", async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM gformmarcaras');
    res.json(result.rows);
  } catch (error) {
    console.error("Erro ao buscar máscaras:", error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

module.exports = router;
