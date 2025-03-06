const express = require("express");
const router = express.Router();
const pool = require("../db");


// 🔹 Criar um novo recurso e adicioná-lo automaticamente aos perfis do sistema
router.post("/", async (req, res) => {
    const { recurso, idgsistema, tipo, rota } = req.body;

    if (!recurso || !idgsistema || !tipo || !rota) {
        return res.status(400).json({ error: "Todos os campos (recurso, idgsistema, tipo, rota) são obrigatórios." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        // Verificar se a rota já existe no mesmo sistema
        const verificaDuplicidade = `
            SELECT idgrecurso FROM public.grecursos WHERE idgsistema = $1 AND rota = $2;
        `;
        const { rowCount, rows: recursoExistente } = await client.query(verificaDuplicidade, [idgsistema, rota]);

        if (rowCount > 0) {
            return res.status(409).json({ error: "Já existe um recurso com essa rota para este sistema." });
        }

        // Inserir o novo recurso
        const insertRecursoQuery = `
            INSERT INTO public.grecursos (recurso, idgsistema, tipo, rota)
            VALUES ($1, $2, $3, $4) RETURNING idgrecurso;
        `;
        const recursoResult = await client.query(insertRecursoQuery, [recurso, idgsistema, tipo, rota]);
        const idgrecurso = recursoResult.rows[0].idgrecurso;

        // Buscar todos os perfis do sistema para adicionar a nova permissão
        const buscaPerfisQuery = `
            SELECT idgperfil FROM public.gperfil WHERE idgsistema = $1;
        `;
        const perfisResult = await client.query(buscaPerfisQuery, [idgsistema]);

        // Criar permissões para cada perfil existente no sistema
        const insertPermissaoQuery = `
            INSERT INTO public.gpermissao (idgperfil, idgrecurso, pode_acessar)
            VALUES ($1, $2, FALSE);
        `;

        for (const perfil of perfisResult.rows) {
            await client.query(insertPermissaoQuery, [perfil.idgperfil, idgrecurso]);
        }

        await client.query("COMMIT");
        res.status(201).json({ 
            message: "Recurso cadastrado com sucesso e permissões adicionadas!", 
            idgrecurso
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Erro ao cadastrar recurso:", error);
        res.status(500).json({ error: "Erro ao cadastrar recurso e adicionar permissões" });
    } finally {
        client.release();
    }
});

// 🔹 Buscar todos os recursos cadastrados com o nome do sistema
router.get("/", async (req, res) => {
    try {
        const query = `
            SELECT 
                gr.idgrecurso, 
                gr.recurso, 
                gr.idgsistema, 
                gs.nome AS sistema, 
                gr.tipo, 
                gr.rota 
            FROM public.grecursos gr
            INNER JOIN public.gsistema gs ON gr.idgsistema = gs.idgsistema;
        `;

        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar recursos:", error);
        res.status(500).json({ error: "Erro ao buscar recursos" });
    }
});

// 🔹 Buscar um recurso específico por ID, incluindo o nome do sistema
router.get("/:id", async (req, res) => {
    const { id } = req.params;

    if (isNaN(id)) {
        return res.status(400).json({ error: "ID inválido" });
    }

    try {
        const query = `
            SELECT 
                gr.idgrecurso, 
                gr.recurso, 
                gr.idgsistema, 
                gs.nome AS sistema, 
                gr.tipo, 
                gr.rota 
            FROM public.grecursos gr
            INNER JOIN public.gsistema gs ON gr.idgsistema = gs.idgsistema
            WHERE gr.idgrecurso = $1;
        `;

        const { rows } = await pool.query(query, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Recurso não encontrado" });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error("Erro ao buscar recurso:", error);
        res.status(500).json({ error: "Erro ao buscar recurso" });
    }
});


// 🔹 Editar um recurso existente (Validando duplicação de rota no mesmo sistema)
router.put("/:id", async (req, res) => {
    const { id } = req.params;
    const { recurso, idgsistema, tipo, rota } = req.body;

    if (isNaN(id)) {
        return res.status(400).json({ error: "ID inválido" });
    }

    if (!recurso || !idgsistema || !tipo || !rota) {
        return res.status(400).json({ error: "Todos os campos (recurso, idgsistema, tipo, rota) são obrigatórios." });
    }

    try {
        // Verificar se a rota já existe no mesmo sistema e não seja o próprio recurso sendo editado
        const verificaDuplicidade = `
            SELECT 1 FROM public.grecursos WHERE idgsistema = $1 AND rota = $2 AND idgrecurso != $3;
        `;
        const { rowCount } = await pool.query(verificaDuplicidade, [idgsistema, rota, id]);

        if (rowCount > 0) {
            return res.status(409).json({ error: "Já existe um recurso com essa rota para este sistema." });
        }

        // Atualizar o recurso
        const query = `
            UPDATE public.grecursos 
            SET recurso = $1, idgsistema = $2, tipo = $3, rota = $4
            WHERE idgrecurso = $5 
            RETURNING *;
        `;
        const { rows } = await pool.query(query, [recurso, idgsistema, tipo, rota, id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Recurso não encontrado" });
        }

        res.json({ message: "Recurso atualizado com sucesso!", recurso: rows[0] });
    } catch (error) {
        console.error("Erro ao atualizar recurso:", error);
        res.status(500).json({ error: "Erro ao atualizar recurso" });
    }
});

// 🔹 Excluir um recurso pelo ID
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    if (isNaN(id)) {
        return res.status(400).json({ error: "ID inválido" });
    }

    try {
        const query = "DELETE FROM public.grecursos WHERE idgrecurso = $1 RETURNING *;";
        const { rows } = await pool.query(query, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Recurso não encontrado" });
        }

        res.json({ message: "Recurso excluído com sucesso!" });
    } catch (error) {
        console.error("Erro ao excluir recurso:", error);
        res.status(500).json({ error: "Erro ao excluir recurso" });
    }
});


module.exports = router;

