// routes/gerente.js
const express = require('express');
const router = express.Router();
const pool = require('../db');


// Rota para obter centros de custo com o gerente mais recente associado
router.get('/centros-custo-gerente', async (req, res) => {
    try {
      const query = `
        SELECT
          cc.codccusto,
          cc.nome AS nome_centro_custo,
          cc.ativo,
          cc.campolivre,
          cc.regra,
          cc.datavalidade,
          g.idgerente,
          g.nome AS nome_gerente,
          h.data_associacao
        FROM
          gccusto cc
        LEFT JOIN (
          SELECT DISTINCT ON (codccusto)
            codccusto,
            idgerente,
            data_associacao
          FROM
            ghistgercc
          ORDER BY
            codccusto,
            data_associacao DESC, ghistgercc_id DESC
        ) h ON cc.codccusto = h.codccusto
        LEFT JOIN ggerente g ON h.idgerente = g.idgerente
        ORDER BY cc.codccusto;
      `;
  
      const result = await pool.query(query);
      res.status(200).json(result.rows);
    } catch (error) {
      console.error('Erro ao obter centros de custo e gerentes:', error);
      res.status(500).json({ error: 'Erro ao obter centros de custo e gerentes' });
    }
  });


module.exports = router;