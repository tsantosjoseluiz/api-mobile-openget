const express = require("express");
const router = express.Router();
const pool = require("../db");

// 🔹 Buscar todos os perfis (incluindo o status "ativo")
router.get("/", async (req, res) => {
    try {
        const query = "SELECT idgperfil, nome, idgsistema, ativo FROM public.gperfil;";
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar perfis:", error);
        res.status(500).json({ error: "Erro ao buscar perfis" });
    }
});

// 🔹 Buscar perfis ativos apenas
router.get("/ativos", async (req, res) => {
    try {
        const query = "SELECT idgperfil, nome, idgsistema, ativo FROM public.gperfil WHERE ativo = TRUE;";
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar perfis ativos:", error);
        res.status(500).json({ error: "Erro ao buscar perfis ativos" });
    }
});

// 🔹 Buscar um perfil por ID
router.get("/:id", async (req, res) => {
    const { id } = req.params;
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    try {
        const query = "SELECT idgperfil, nome, idgsistema, ativo FROM public.gperfil WHERE idgperfil = $1;";
        const { rows } = await pool.query(query, [id]);
        if (rows.length === 0) return res.status(404).json({ error: "Perfil não encontrado" });

        res.json(rows[0]);
    } catch (error) {
        console.error("Erro ao buscar perfil:", error);
        res.status(500).json({ error: "Erro ao buscar perfil" });
    }
});

// 🔹 Criar um novo perfil e adicionar permissões automaticamente
router.post("/", async (req, res) => {
    const { nome, idgsistema, ativo = true } = req.body;

    if (!nome || !idgsistema) {
        return res.status(400).json({ error: "Nome e ID do sistema são obrigatórios." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        // Criar o perfil
        const perfilQuery = `
            INSERT INTO public.gperfil (nome, idgsistema, ativo) 
            VALUES ($1, $2, $3) 
            RETURNING idgperfil;
        `;
        const perfilResult = await client.query(perfilQuery, [nome, idgsistema, ativo]);
        const idgperfil = perfilResult.rows[0].idgperfil;

        // Buscar recursos do sistema
        const recursosQuery = `
            SELECT idgrecurso FROM public.grecursos WHERE idgsistema = $1;
        `;
        const recursosResult = await client.query(recursosQuery, [idgsistema]);

        if (recursosResult.rows.length === 0) {
            throw new Error("Nenhum recurso encontrado para este sistema.");
        }

        // Criar permissões padrão com `pode_acessar = FALSE`
        const insertPermissaoQuery = `
            INSERT INTO public.gpermissao (idgperfil, idgrecurso, pode_acessar)
            VALUES ($1, $2, FALSE);
        `;

        for (const recurso of recursosResult.rows) {
            await client.query(insertPermissaoQuery, [idgperfil, recurso.idgrecurso]);
        }

        await client.query("COMMIT");
        res.status(201).json({ message: "Perfil criado com sucesso e permissões adicionadas!", idgperfil });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Erro ao criar perfil e permissões:", error);
        res.status(500).json({ error: error.message || "Erro ao criar perfil e permissões" });
    } finally {
        client.release();
    }
});

// 🔹 Atualizar um perfil existente
router.put("/:id", async (req, res) => {
    const { id } = req.params;
    const { nome, idgsistema, ativo } = req.body;

    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    try {
        const query = "UPDATE public.gperfil SET nome = $1, idgsistema = $2, ativo = $3 WHERE idgperfil = $4 RETURNING *;";
        const { rows } = await pool.query(query, [nome, idgsistema, ativo, id]);
        if (rows.length === 0) return res.status(404).json({ error: "Perfil não encontrado" });

        res.json(rows[0]);
    } catch (error) {
        console.error("Erro ao atualizar perfil:", error);
        res.status(500).json({ error: "Erro ao atualizar perfil" });
    }
});

// 🔹 Excluir um perfil definitivamente
router.delete("/:id", async (req, res) => {
    const { id } = req.params;
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    try {
        const query = "DELETE FROM public.gperfil WHERE idgperfil = $1 RETURNING *;";
        const { rows } = await pool.query(query, [id]);
        if (rows.length === 0) return res.status(404).json({ error: "Perfil não encontrado" });

        res.json({ message: "Perfil excluído com sucesso" });
    } catch (error) {
        console.error("Erro ao excluir perfil:", error);
        res.status(500).json({ error: "Erro ao excluir perfil" });
    }
});

module.exports = router;
