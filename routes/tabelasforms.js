const express = require("express");
const router = express.Router();
const pool = require("../db");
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

// Retorna formularios
router.post("/gformhead", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT idgformhead, nome, codigo, ativo, idgmovf FROM public.gformhead;`
    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

// Retornar itens do formulário
router.post("/gformitem", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT idgformitem, codcampo, idgformhead, nome, obrigatorio, imagem, codigolista, idgformmarcaras FROM gformitem;`
    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

// Retornar itens do formulário
router.post("/gformstipocamp", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT codcampo, tipocampo 	FROM public.gformstipocamp;`
    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

// Retornar mascaras
router.post("/gformmarcaras", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT idgformmarcaras, nomemascara, mascara FROM public.gformmarcaras;`
    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/gformstipocamp", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT codcampo, tipocampo 	FROM public.gformstipocamp;`
    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/centros-custo", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      
       `
        SELECT
          cc.codccusto,
          cc.nome,
          cc.ativo
        FROM
          gccusto cc
        ORDER BY cc.codccusto;
      `

    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/pfunc", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      
       `
            SELECT chapa, nome, codfunc, codsituacao, codccusto                   
            FROM pfunc
            WHERE codsituacao IN ('A','F')
            ORDER BY nome ASC;
      `

    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/cargos", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      
       `SELECT codfunc, cargo, ativo FROM public.pcargo`

    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/gformlistas", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      
       `SELECT codlista, nomelista, ativo FROM public.gformlistas`

    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/gformlistaitens", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      
       `SELECT idgformlistaitens, codlista, codigo, nomeitem,  ativo FROM public.gformlistaitens`

    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

router.post("/gmovf", validateApiKey, async (req, res) => {
  try {
    const result = await pool.query(
      
       `SELECT idgmovf, nome, idgmovf_pai FROM public.gmovf`

    );
    res.status(200).json(result.rows); // Retorna os dados da consulta
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

// Endpoint que retorna o script SQL - APP
router.post("/sql-script-app", validateApiKey, (req, res) => {
  try {
    const sqlScript = `
      SELECT 'C01' AS codigolista,
             cc.codccusto AS codigo,
             cc.nome AS nomeitem
      FROM gccusto cc
      WHERE cc.ativo = 1
        AND length(cc.codccusto) = 11
      UNION
      SELECT 'C02' AS codigolista,
             f.chapa AS codigo,
             f.nome AS nomeitem
      FROM pfunc f
      UNION
      SELECT l.codlista,
             l.codigo,
             l.nomeitem
      FROM gformlistaitens l
      WHERE l.ativo = 1;
    `;

    res.status(200).json({
      success: true,
      sqlScript: sqlScript.trim() // Remove espaços em branco desnecessários
    });
  } catch (error) {
    console.error("Erro ao gerar script SQL:", error);
    res.status(500).json({
      success: false,
      error: "Erro interno ao gerar script SQL"
    });
  }
});


module.exports = router;
