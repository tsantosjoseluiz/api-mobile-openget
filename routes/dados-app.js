const express = require("express");
const router = express.Router();
const pool = require("../db");

// Rota protegida com TOKEN do .env
router.post("/dados-app", async (req, res) => {
  const {
    token,
    idgformhead,
    codmov,
    dataalteracao,
    datacriacao,
    usuariocriacao,
    usuarioalteracao,
    dados
  } = req.body;

  // Validação do token
  if (token !== process.env.TOKEN) {
    return res.status(403).json({ error: "Token inválido" });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const insertMovQuery = `
      INSERT INTO public.gformmov (
        idgformhead, status, codmov, dataalteracao, datacriacao, usuariocriacao, usuarioalteracao
      ) VALUES ($1, 'A', $2, $3, $4, $5, $6)
      RETURNING idgformmov
    `;
    const movResult = await client.query(insertMovQuery, [
      idgformhead,
      codmov,
      dataalteracao,
      datacriacao,
      usuariocriacao,
      usuarioalteracao
    ]);
    const idgformmov = movResult.rows[0].idgformmov;

    const insertDadoQuery = `
      INSERT INTO public.gformdados (idgformitem, idgformmov, valor)
      VALUES ($1, $2, $3)
    `;

    for (const dado of dados) {
      await client.query(insertDadoQuery, [dado.idgformitem, idgformmov, dado.valor]);
    }

    await client.query('COMMIT');
    res.status(201).json({ message: "Formulário lançado com sucesso!", idgformmov });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Erro ao lançar formulário:", error);
    res.status(500).json({ error: "Erro ao lançar formulário." });
  } finally {
    client.release();
  }
});

module.exports = router;