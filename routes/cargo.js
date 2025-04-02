const express = require("express");
const router = express.Router();
const pool = require("../db");

// Rota para obter os dados da tabela pcargo
router.get("/cargos", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT codfunc, cargo, ativo FROM public.pcargo`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    console.error("Erro ao buscar dados da tabela pcargo:", err.message);
    res.status(500).json({ error: "Erro ao buscar os dados" });
  }
});

// Editar um cargo por codfunc
router.put("/cargos/:codfunc", async (req, res) => {
    const { codfunc } = req.params;
    const { cargo, ativo } = req.body;
  
    try {
      const result = await pool.query(
        `UPDATE public.pcargo 
         SET cargo = $1, ativo = $2
         WHERE codfunc = $3
         RETURNING *`,
        [cargo, ativo, codfunc]
      );
  
      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Cargo não encontrado" });
      }
  
      res.status(200).json(result.rows[0]);
    } catch (err) {
      console.error("Erro ao editar cargo:", err.message);
      res.status(500).json({ error: "Erro ao editar cargo" });
    }
  });
  
// Adicionar um novo cargo
router.post("/cargos", async (req, res) => {
    const { codfunc, cargo, ativo } = req.body;
  
    try {
      const result = await pool.query(
        `INSERT INTO public.pcargo (codfunc, cargo, ativo) 
         VALUES ($1, $2, $3) 
         RETURNING *`,
        [codfunc, cargo, ativo]
      );
  
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error("Erro ao adicionar cargo:", err.message);
      res.status(500).json({ error: "Erro ao adicionar cargo" });
    }
  });
  
// Excluir um cargo por codfunc
router.delete("/cargos/:codfunc", async (req, res) => {
    const { codfunc } = req.params;
  
    try {
      const result = await pool.query(
        `DELETE FROM public.pcargo 
         WHERE codfunc = $1 
         RETURNING *`,
        [codfunc]
      );
  
      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Cargo não encontrado" });
      }
  
      res.status(200).json({ message: "Cargo excluído com sucesso" });
    } catch (err) {
      console.error("Erro ao excluir cargo:", err.message);
      res.status(500).json({ error: "Erro ao excluir cargo" });
    }
  });
    
  //Cargos faltantes na matriz de treinamento
  router.get("/cargos-faltantes", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT DISTINCT ch.codfunc, ch.cargo
            FROM pfunc p
            LEFT JOIN pcargo_rh ch ON ch.codfunc = p.codfunc
            WHERE p.codsituacao <> 'D'
              AND NOT EXISTS (
                  SELECT 1
                  FROM pcargo c
                  WHERE c.codfunc = p.codfunc
              )
        `);

        res.json(result.rows);
    } catch (err) {
        console.error("Erro ao buscar cargos faltantes:", err);
        res.status(500).json({ error: "Erro ao buscar cargos faltantes" });
    }
});  

// Rota para obter os dados da tabela pcargo
router.get("/cargos", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT codfunc, cargo, ativo FROM public.pcargo`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    console.error("Erro ao buscar dados da tabela pcargo:", err.message);
    res.status(500).json({ error: "Erro ao buscar os dados" });
  }
});

module.exports = router;
