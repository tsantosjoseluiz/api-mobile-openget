const express = require("express");
const router = express.Router();
const pool = require("../db");

// Endpoint para visualizar os funcionários
router.get("/funcionarios", async (req, res) => {
    try {
        const query = `
            SELECT chapa, nome, codfunc, codsituacao, codccusto                   
            FROM pfunc
            WHERE codsituacao IN ('A','F')
            ORDER BY nome ASC;
        `;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar funcionários:", error);
        res.status(500).json({ error: "Erro ao buscar funcionários" });
    }
});

module.exports = router;


