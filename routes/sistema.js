const express = require("express");
const router = express.Router();
const pool = require("../db");

// 🔹 Buscar todos os sistemas
router.get("/", async (req, res) => {
    try {
        const query = "SELECT idgsistema, nome FROM public.gsistema;";
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar sistemas:", error);
        res.status(500).json({ error: "Erro ao buscar sistemas" });
    }
});

// 🔹 Buscar um sistema por ID
router.get("/:id", async (req, res) => {
    const { id } = req.params;
    try {
        const query = "SELECT idgsistema, nome FROM public.gsistema WHERE idgsistema = $1;";
        const { rows } = await pool.query(query, [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: "Sistema não encontrado" });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error("Erro ao buscar sistema:", error);
        res.status(500).json({ error: "Erro ao buscar sistema" });
    }
});

module.exports = router;
