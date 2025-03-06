const express = require("express");
const router = express.Router();
const pool = require("../db");
const bcrypt = require("bcrypt");

// Criar usuário
router.post("/", async (req, res) => {
    try {
        const { username, nome, password, ativo } = req.body;
        
        // Verificar se o username já existe
        const userExists = await pool.query("SELECT * FROM gusuario WHERE username = $1", [username]);
        if (userExists.rowCount > 0) {
            return res.status(400).json({ message: "Nome de usuário já existe" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            "INSERT INTO gusuario (username, nome, password, ativo) VALUES ($1, $2, $3, $4) RETURNING idusuario, username, nome, ativo",
            [username, nome, hashedPassword, ativo]
        );

        res.status(201).json({ message: "Usuário criado com sucesso", usuario: result.rows[0] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Editar usuário
router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { nome, password, ativo } = req.body; // Removemos `username` da requisição
        let hashedPassword = password ? await bcrypt.hash(password, 10) : null;

        // Atualiza apenas nome, senha (se fornecida) e status ativo
        const result = await pool.query(
            "UPDATE gusuario SET nome = $1, password = COALESCE($2, password), ativo = $3 WHERE idusuario = $4 RETURNING idusuario, nome, ativo",
            [nome, hashedPassword, ativo, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Usuário não encontrado" });
        }

        res.json({ message: "Usuário atualizado com sucesso", usuario: result.rows[0] });
    } catch (error) {
        console.error("Erro ao atualizar usuário:", error);
        res.status(500).json({ message: "Erro interno do servidor", error: error.message });
    }
});

// Excluir usuário
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("DELETE FROM gusuario WHERE idusuario = $1", [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Usuário não encontrado" });
        }

        res.json({ message: "Usuário excluído com sucesso" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


router.get("/list", async (req, res) => {
    try {
        // Consulta ao banco de dados excluindo o campo 'password'
        const result = await pool.query(
            "SELECT idusuario, username, nome, ativo FROM public.gusuario"
        );

        // Retorna os usuários
        res.json(result.rows);
    } catch (error) {
        console.error("Erro ao listar usuários:", error);
        res.status(500).json({ message: "Erro interno do servidor", error: error.message });
    }
});


// Redefinir senha com confirmação da senha antiga
router.put("/senha/redefinir", async (req, res) => {
    try {
        // Verificar se o corpo da requisição está correto
        console.log("Corpo da requisição:", req.body);

        const { idusuario, senhaAntiga, novaSenha } = req.body;

        // Verificação de campos obrigatórios
        if (!idusuario || !senhaAntiga || !novaSenha) {
            return res.status(400).json({ message: "Todos os campos são obrigatórios" });
        }

        // Converter idusuario para número inteiro e validar
        const idUsuarioInt = parseInt(idusuario, 10);
        if (isNaN(idUsuarioInt)) {
            return res.status(400).json({ message: "ID do usuário inválido" });
        }

        // Buscar usuário no banco de dados
        const userResult = await pool.query(
            "SELECT idusuario, password FROM gusuario WHERE idusuario = $1",
            [idUsuarioInt]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: "Usuário não encontrado" });
        }

        const user = userResult.rows[0];

        // Verificar se a senha antiga está correta
        const senhaCorreta = await bcrypt.compare(senhaAntiga, user.password);
        if (!senhaCorreta) {
            return res.status(401).json({ message: "Senha antiga incorreta" });
        }

        // Criptografar a nova senha
        const novaSenhaHash = await bcrypt.hash(novaSenha, 10);

        // Atualizar senha no banco de dados
        await pool.query(
            "UPDATE gusuario SET password = $1 WHERE idusuario = $2",
            [novaSenhaHash, idUsuarioInt]
        );

        res.json({ message: "Senha redefinida com sucesso" });

    } catch (error) {
        console.error("Erro ao redefinir senha:", error);
        res.status(500).json({ message: "Erro interno do servidor", error: error.message });
    }
});




module.exports = router;
