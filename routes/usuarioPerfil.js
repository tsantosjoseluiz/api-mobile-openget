const express = require("express");
const router = express.Router();
const pool = require("../db");


// 🔹 Adicionar um usuário a um perfil (somente um perfil por sistema)
router.post("/", async (req, res) => {
    const { idusuario, idgperfil, idgsistema } = req.body;

    if (!idusuario || !idgperfil || !idgsistema) {
        return res.status(400).json({ error: "Os campos idusuario, idgperfil e idgsistema são obrigatórios." });
    }

    try {
        // Verificar se o usuário já possui um perfil vinculado a este sistema
        const verificaPerfilSistema = `
            SELECT 1 FROM public.gusuario_gperfil 
            WHERE idusuario = $1 AND idgsistema = $2;
        `;
        const { rowCount } = await pool.query(verificaPerfilSistema, [idusuario, idgsistema]);

        if (rowCount > 0) {
            return res.status(409).json({ error: "Usuário já possui um perfil vinculado a este sistema." });
        }

        // Inserir o usuário no novo perfil
        const query = `
            INSERT INTO public.gusuario_gperfil (idusuario, idgperfil, idgsistema) 
            VALUES ($1, $2, $3) RETURNING *;
        `;
        const { rows } = await pool.query(query, [idusuario, idgperfil, idgsistema]);

        res.status(201).json({ message: "Usuário adicionado ao perfil com sucesso!", usuarioPerfil: rows[0] });
    } catch (error) {
        console.error("Erro ao adicionar usuário ao perfil:", error);
        res.status(500).json({ error: "Erro ao adicionar usuário ao perfil" });
    }
});


// 🔹 Buscar todos os usuários vinculados a perfis e sistemas
router.get("/", async (req, res) => {
    try {
        const query = `
            SELECT 
                ugp.idusuario, 
                u.idusuario, 
                u.username, 
                u.nome AS usuario_nome, 
                gp.idgperfil, 
                gp.nome AS perfil_nome, 
                gs.idgsistema, 
                gs.nome AS sistema_nome
            FROM public.gusuario_gperfil ugp
            INNER JOIN public.gusuario u ON ugp.idusuario = u.idusuario
            INNER JOIN public.gperfil gp ON ugp.idgperfil = gp.idgperfil
            INNER JOIN public.gsistema gs ON ugp.idgsistema = gs.idgsistema;
        `;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar usuários e perfis:", error);
        res.status(500).json({ error: "Erro ao buscar usuários e perfis" });
    }
});


// 🔹 Buscar perfis de um usuário específico
router.get("/:idusuario", async (req, res) => {
    const { idusuario } = req.params;

    if (isNaN(idusuario)) {
        return res.status(400).json({ error: "ID de usuário inválido" });
    }

    try {
        const query = `
            SELECT 
                ugp.id, 
                ugp.idusuario, 
                u.username, 
                u.nome AS usuario_nome, 
                ugp.idgperfil, 
                gp.nome AS perfil_nome, 
                ugp.idgsistema, 
                gs.nome AS sistema_nome
            FROM public.gusuario_gperfil ugp
            INNER JOIN public.gusuario u ON ugp.idusuario = u.idusuario
            INNER JOIN public.gperfil gp ON ugp.idgperfil = gp.idgperfil
            INNER JOIN public.gsistema gs ON ugp.idgsistema = gs.idgsistema
            WHERE ugp.idusuario = $1;
        `;
        const { rows } = await pool.query(query, [idusuario]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Nenhum perfil encontrado para este usuário" });
        }

        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar perfis do usuário:", error);
        res.status(500).json({ error: "Erro ao buscar perfis do usuário" });
    }
});



// 🔹 Remover um perfil de um usuário
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    if (isNaN(id)) {
        return res.status(400).json({ error: "ID inválido" });
    }

    try {
        const query = "DELETE FROM public.gusuario_gperfil WHERE id = $1 RETURNING *;";
        const { rows } = await pool.query(query, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Perfil não encontrado para este usuário" });
        }

        res.json({ message: "Perfil removido com sucesso!" });
    } catch (error) {
        console.error("Erro ao remover perfil do usuário:", error);
        res.status(500).json({ error: "Erro ao remover perfil do usuário" });
    }
});



module.exports = router;
