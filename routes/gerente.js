// routes/gerente.js
const express = require('express');
const router = express.Router();
const pool = require('../db');


// Rota para obter a lista de gerentes
router.get('/gerentes', async (req, res) => {
    try {
      const result = await pool.query('SELECT idgerente, nome, ativo FROM ggerente');
      res.status(200).json(result.rows);
    } catch (error) {
      console.error('Erro ao obter a lista de gerentes:', error);
      res.status(500).json({ error: 'Erro ao obter a lista de gerentes' });
    }
  });
  

module.exports = router;
