const express = require("express");
const router = express.Router();
const pool = require("../db"); // sua conexão PostgreSQL
require("dotenv").config(); // Carrega as variáveis do arquivo .env

// Função de validação da chave
const validateApiKey = (req, res, next) => {
  const { apiKey } = req.body; // Espera a chave no corpo da requisição
  const validApiKey = process.env.TOKEN; // Usa o token do arquivo .env

  if (apiKey === validApiKey) {
    return next(); // Chave válida, prosseguir para a rota
  } else {
    return res.status(403).json({ error: "A chave de API é inválida" }); // Chave inválida
  }
};

// Rota para obter dados do formulário - agora com validação de API key
router.post("/dadosformulario/:codigo", validateApiKey, async (req, res) => {
  const { codigo } = req.params;

  const query = `
    SELECT * FROM get_formulario_json($1)
  `;

  try {
    const result = await pool.query(query, [codigo]);
    res.json(result.rows);
  } catch (err) {
    console.error("Erro ao consultar formulário:", err);
    res.status(500).json({ error: "Erro ao consultar dados do formulário" });
  }
});

module.exports = router;