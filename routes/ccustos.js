// routes/gerente.js
const express = require('express');
const router = express.Router();
const pool = require('../db');

// Rota para inserir um novo registro em ghistgercc
router.post('/gerenciacc', async (req, res) => {
  const { codccusto, idgerente, data_associacao } = req.body;

  // Verifica se todos os campos necessários foram fornecidos
  if (!codccusto || !idgerente || !data_associacao) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios: codccusto, idgerente, data_associacao' });
  }

  try {
    const query = `
      INSERT INTO ghistgercc (codccusto, idgerente, data_associacao)
      VALUES ($1, $2, $3)
      RETURNING ghistgercc_id
    `;
    const values = [codccusto, idgerente, data_associacao];

    const result = await pool.query(query, values);
    const newId = result.rows[0].ghistgercc_id;

    res.status(201).json({ message: 'Registro inserido com sucesso', ghistgercc_id: newId });
  } catch (error) {
    console.error('Erro ao inserir registro:', error);
    res.status(500).json({ error: 'Erro ao inserir registro' });
  }
});

// Rota para atualizar o campo datavalidade de um centro de custo
router.post('/atualizar-datavalidade', async (req, res) => {
  const { codccusto, datavalidade } = req.body;

  // Verifica se o campo codccusto foi fornecido (ele é obrigatório)
  if (!codccusto) {
      return res.status(400).json({ error: 'O campo codccusto é obrigatório.' });
  }

  try {
      const query = `
          UPDATE gccusto
          SET datavalidade = $1
          WHERE codccusto = $2
          RETURNING codccusto, datavalidade
      `;

      // Se datavalidade não for enviado, defina como NULL
      const values = [datavalidade || null, codccusto];

      const result = await pool.query(query, values);

      if (result.rowCount === 0) {
          return res.status(404).json({ error: 'Centro de custo não encontrado.' });
      }

      res.status(200).json({ message: 'Data de validade atualizada com sucesso', centroCusto: result.rows[0] });
  } catch (error) {
      console.error('Erro ao atualizar data de validade:', error);
      res.status(500).json({ error: 'Erro ao atualizar data de validade' });
  }
});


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