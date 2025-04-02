const express = require("express");
const router = express.Router();
const pool = require("../db");
const crypto = require("crypto");

// Função para criptografar a senha
const hashPassword = (password) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};

// Endpoint para cadastro de usuário
router.post("/cadastro", async (req, res) => {
  const { username, nome, password, ativo } = req.body;

  if (!username || !nome || !password || ativo === undefined) {
    return res.status(400).json({ error: "Todos os campos são obrigatórios" });
  }

  try {
    // Criptografa a senha usando SHA-256
    const hashedPassword = hashPassword(password);

    const result = await pool.query(
      `INSERT INTO public.gusuarioapp (username, nome, password, ativo) VALUES ($1, $2, $3, $4) RETURNING *`,
      [username, nome, hashedPassword, ativo]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao cadastrar usuário:", error.message);
    res.status(500).json({ error: "Erro ao cadastrar usuário" });
  }
});

// Rota para listar usuários
router.get("/listar", async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT idusuario, username, nome, password, ativo FROM public.gusuarioapp`
      );
  
      res.status(200).json(result.rows);
    } catch (error) {
      console.error("Erro ao listar usuários:", error.message);
      res.status(500).json({ error: "Erro ao listar usuários" });
    }
  });

// Rota para atualizar um usuário 
router.put("/atualizar/:id", async (req, res) => {
  const { id } = req.params;
  const { nome, password, ativo } = req.body;

  if (!nome || ativo === undefined) {
    return res.status(400).json({ error: "Todos os campos são obrigatórios (exceto senha)" });
  }

  try {
    let query;
    let values;

    if (password) {
      // Se a senha for fornecida, criptografa a senha e atualiza
      const hashedPassword = hashPassword(password);
      query = `
        UPDATE public.gusuarioapp 
        SET nome = $1, password = $2, ativo = $3
        WHERE idusuario = $4
        RETURNING *;
      `;
      values = [nome, hashedPassword, ativo, id];
    } else {
      // Se a senha não for fornecida, mantém o valor anterior
      query = `
        UPDATE public.gusuarioapp 
        SET nome = $1, ativo = $2
        WHERE idusuario = $3
        RETURNING *;
      `;
      values = [nome, ativo, id];
    }

    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao atualizar usuário:", error.message);
    res.status(500).json({ error: "Erro ao atualizar usuário" });
  }
});

// Endpoint para alterar a senha
router.post("/alterar-senha", async (req, res) => {
  const { username, senhaAtual, novaSenha, confirmarSenha } = req.body;

  if (!username || !senhaAtual || !novaSenha || !confirmarSenha) {
    return res.status(400).json({ error: "Todos os campos são obrigatórios" });
  }

  if (novaSenha !== confirmarSenha) {
    return res.status(400).json({ error: "A nova senha e a confirmação não coincidem" });
  }

  try {
    // Buscar o usuário
    const userResult = await pool.query(
      `SELECT * FROM public.gusuarioapp WHERE username = $1`,
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    const user = userResult.rows[0];
    const senhaAtualHash = hashPassword(senhaAtual);

    // Verifica se a senha atual está correta
    if (user.password !== senhaAtualHash) {
      return res.status(401).json({ error: "Senha atual incorreta" });
    }

    // Criptografa a nova senha
    const novaSenhaHash = hashPassword(novaSenha);

    // Atualiza a senha
    await pool.query(
      `UPDATE public.gusuarioapp SET password = $1 WHERE username = $2`,
      [novaSenhaHash, username]
    );

    res.status(200).json({ message: "Senha alterada com sucesso" });
  } catch (error) {
    console.error("Erro ao alterar senha:", error.message);
    res.status(500).json({ error: "Erro ao alterar senha" });
  }
});



module.exports = router;
