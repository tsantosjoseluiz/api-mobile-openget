const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/pfunc", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                CONCAT(p.chapa, ' - ', p.nome) AS nome,
                CONCAT(p.codfunc, ' - ', c.cargo) AS cargo,
                CONCAT(p.codccusto, ' - ', cc.nome) AS centro_custo,
                Case when p.codsituacao = 'A' then 'Ativo' 
                when p.codsituacao = 'F' then 'Ferias' else 'Afatado' end AS situacao 
            FROM 
                public.pfunc p
            LEFT JOIN 
                public.pcargo_rh c ON c.codfunc = p.codfunc
            LEFT JOIN 
                public.gccusto cc ON cc.codccusto = p.codccusto
            WHERE 
                p.codsituacao <> 'D'
        `);

        res.json(result.rows);
    } catch (err) {
        console.error("Erro ao buscar dados:", err);
        res.status(500).json({ error: "Erro ao buscar dados" });
    }
});

module.exports = router;
