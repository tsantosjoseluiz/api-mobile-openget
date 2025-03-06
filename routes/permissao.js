const express = require("express");
const router = express.Router();
const pool = require("../db");

// 🔹 Buscar todas as permissões de um perfil específico
router.get("/:idgperfil", async (req, res) => {
    const { idgperfil } = req.params;
    try {
        const query = `
            SELECT 
                gp.idgpermissao, 
                gp.idgperfil, 
                gs.nome AS sistema, 
                gr.recurso, 
                gp.pode_acessar,
                gr.tipo 
            FROM public.gpermissao gp
            INNER JOIN public.grecursos gr ON gp.idgrecurso = gr.idgrecurso
            LEFT JOIN public.gsistema gs ON gr.idgsistema = gs.idgsistema
            WHERE gp.idgperfil = $1;

        `;

        const { rows } = await pool.query(query, [idgperfil]);
        if (rows.length === 0) {
            return res.status(404).json({ error: "Nenhuma permissão encontrada para este perfil." });
        }

        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar permissões do perfil:", error);
        res.status(500).json({ error: "Erro ao buscar permissões do perfil" });
    }
});

// 🔹 Editar a permissão de um perfil para um recurso específico
router.put("/:idgpermissao", async (req, res) => {
    const { idgpermissao } = req.params;
    const { pode_acessar } = req.body;

    if (isNaN(idgpermissao)) {
        return res.status(400).json({ error: "ID inválido" });
    }

    if (typeof pode_acessar !== "boolean") {
        return res.status(400).json({ error: "O campo 'pode_acessar' deve ser um booleano (true/false)." });
    }

    try {
        const query = `
            UPDATE public.gpermissao 
            SET pode_acessar = $1 
            WHERE idgpermissao = $2 
            RETURNING *;
        `;
        const { rows } = await pool.query(query, [pode_acessar, idgpermissao]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Permissão não encontrada" });
        }

        res.json({ message: "Permissão atualizada com sucesso!", permissao: rows[0] });
    } catch (error) {
        console.error("Erro ao atualizar permissão:", error);
        res.status(500).json({ error: "Erro ao atualizar permissão" });
    }
});


// 📌 Rota para buscar permissões de RELATÓRIOS por username
router.get("/relatorios/:username", async (req, res) => {
    const { username } = req.params;

    try {
        const query = `
            SELECT
                p.id,
                rp.id as idrpt,
                rp.codigo,
                u.username,
                gr.recurso, 
                rp.reportpath,
                gp.pode_acessar
                --p.parent_id
            FROM public.gpermissao gp
            LEFT JOIN public.grecursos gr ON gp.idgrecurso = gr.idgrecurso
            LEFT JOIN public.gusuario_gperfil up ON (up.idgperfil = gp.idgperfil)
            LEFT JOIN public.gperfil pf ON (pf.idgperfil = up.idgperfil)
            LEFT JOIN public.gusuario u ON (up.idusuario = u.idusuario)
            LEFT JOIN public.gitensrpt rp ON (rp.id = gr.gitensrpt_id)
            LEFT JOIN public.glistarpt p ON (rp.glistarpt_id = p.id)
            WHERE u.username = $1
            AND gr.tipo = 'R'
        `;

        const { rows } = await pool.query(query, [username]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Nenhuma permissão de relatório encontrada para este usuário." });
        }

        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar permissões de relatório:", error);
        res.status(500).json({ message: "Erro interno do servidor." });
    }
});


// 📌 Rota para buscar permissões de RECURSOS por username
router.get("/recursos/:username", async (req, res) => {
    const { username } = req.params;
    try {
        const query = `
            SELECT
                u.username,
                gr.rota,
                gp.pode_acessar
            FROM public.gpermissao gp
            LEFT JOIN public.grecursos gr ON gp.idgrecurso = gr.idgrecurso
            LEFT JOIN public.gusuario_gperfil up ON (up.idgperfil = gp.idgperfil)
            LEFT JOIN public.gperfil pf ON (pf.idgperfil = up.idgperfil)
            LEFT JOIN public.gusuario u ON (up.idusuario = u.idusuario)
            LEFT JOIN public.gitensrpt rp ON (rp.id = gr.gitensrpt_id)
            WHERE u.username = $1
            AND gr.tipo = 'F'
        `;

        const { rows } = await pool.query(query, [username]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Nenhuma permissão de recurso encontrada para este usuário." });
        }

        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar permissões de recurso:", error);
        res.status(500).json({ message: "Erro interno do servidor." });
    }
});


// 📌 Rota para buscar permissões de FORMULÁRIOS por username
router.get("/formularios/:username", async (req, res) => {
    const { username } = req.params;

    try {
        const query = `
            SELECT	
                f.idgmovf,
                f.idgformhead,
                f.codigo,
                f.nome AS nome_formulario,
                gp.pode_acessar
            FROM public.gpermissao gp
            LEFT JOIN public.grecursos gr ON gp.idgrecurso = gr.idgrecurso
            LEFT JOIN public.gusuario_gperfil up ON (up.idgperfil = gp.idgperfil)
            LEFT JOIN public.gusuario u ON (up.idusuario = u.idusuario)
            LEFT JOIN public.gformhead f ON (f.idgformhead = gr.idgformhead)
            WHERE u.username = $1
            AND gr.tipo = 'M';
        `;

        const { rows } = await pool.query(query, [username]);

        res.status(200).json(rows); // Retorna lista vazia se não houver registros
    } catch (error) {
        console.error("Erro ao buscar permissões de formulários:", error);
        res.status(500).json({ message: "Erro interno do servidor." });
    }
});



module.exports = router;
