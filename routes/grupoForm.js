const express = require("express");
const router = express.Router();
const pool = require("../db");

router.post("/grupoForm", async (req, res) => {
    const { nome, idgmovf_pai } = req.body;

    if (!nome) {
        return res.status(400).json({ error: "O campo 'nome' é obrigatório." });
    }

    const query = `
        INSERT INTO gmovf (nome, idgmovf_pai)
        VALUES ($1, $2) RETURNING idgmovf;
    `;

    try {
        const client = await pool.connect();
        const result = await client.query(query, [nome, idgmovf_pai || null]);
        client.release();

        res.status(201).json({ message: "Grupo/Subgrupo inserido com sucesso!", id: result.rows[0].idgmovf });
    } catch (error) {
        console.error("Erro ao inserir grupo/subgrupo:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    }
});

// Rota para listar todos os grupos e subgrupos
router.get("/grupoForm", async (req, res) => {
    try {
        const client = await pool.connect();
        const query = `
            SELECT idgmovf, nome, idgmovf_pai
            FROM gmovf
            ORDER BY idgmovf_pai NULLS FIRST, idgmovf;
        `;
        const result = await client.query(query);
        client.release();

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Erro ao buscar grupos/subgrupos:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    }
});


// Rota para editar um grupo ou subgrupo
router.put("/grupoForm/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { nome, idgmovf_pai } = req.body;

        if (!nome) {
            return res.status(400).json({ error: "O campo 'nome' é obrigatório." });
        }

        const client = await pool.connect();
        const query = `
            UPDATE gmovf 
            SET nome = $1, idgmovf_pai = $2
            WHERE idgmovf = $3
            RETURNING *;
        `;
        const result = await client.query(query, [nome, idgmovf_pai || null, id]);
        client.release();

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Grupo/Subgrupo não encontrado." });
        }

        res.status(200).json({ message: "Grupo/Subgrupo atualizado com sucesso!", data: result.rows[0] });
    } catch (error) {
        console.error("Erro ao editar grupo/subgrupo:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    }
});


// Rota para excluir um grupo ou subgrupo
router.delete("/grupoForm/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const client = await pool.connect();
        const query = `
            DELETE FROM gmovf 
            WHERE idgmovf = $1
            RETURNING *;
        `;
        const result = await client.query(query, [id]);
        client.release();

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Grupo/Subgrupo não encontrado." });
        }

        res.status(200).json({ message: "Grupo/Subgrupo excluído com sucesso!" });
    } catch (error) {
        console.error("Erro ao excluir grupo/subgrupo:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    }
});


// Rota para adicionar um formulário na gformhead, preenchendo automaticamente grecursos e gpermissao
router.post("/addFormulario", async (req, res) => {
    const { nome, codigo, ativo, idgmovf } = req.body;

    if (!nome || !codigo || !idgmovf) {
        return res.status(400).json({ error: "Os campos 'nome', 'codigo' e 'idgmovf' são obrigatórios." });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN"); // Inicia a transação

        // Inserir o formulário na gformhead
        const insertFormQuery = `
            INSERT INTO gformhead (nome, codigo, ativo, idgmovf)
            VALUES ($1, $2, $3, $4)
            RETURNING idgformhead;
        `;
        const formResult = await client.query(insertFormQuery, [nome, codigo, ativo ?? true, idgmovf]);
        const idgformhead = formResult.rows[0].idgformhead;

        // Inserir na tabela grecursos com base no formulário criado
        const insertRecursoQuery = `
            INSERT INTO grecursos (recurso, tipo, idgsistema, idgformhead)
            VALUES ($1, 'M', 1, $2)
            RETURNING idgrecurso;
        `;
        const recursoNome = `${codigo} - ${nome}`;
        const recursoResult = await client.query(insertRecursoQuery, [recursoNome, idgformhead]);
        const newRecursoId = recursoResult.rows[0].idgrecurso;

        // Buscar todos os perfis da tabela gperfil
        const perfis = await client.query(`SELECT idgperfil FROM gperfil`);

        // Inserir permissões para cada perfil na tabela gpermissao com pode_acessar = false
        for (const perfil of perfis.rows) {
            await client.query(
                `INSERT INTO gpermissao (idgperfil, idgrecurso, pode_acessar) 
                 VALUES ($1, $2, $3)`,
                [perfil.idgperfil, newRecursoId, false]
            );
        }

        await client.query("COMMIT"); // Confirma a transação

        res.status(201).json({ 
            message: "Formulário, recurso e permissões adicionados com sucesso!", 
            idgformhead 
        });
    } catch (error) {
        await client.query("ROLLBACK"); // Reverte a transação em caso de erro
        console.error("Erro ao adicionar formulário, recurso e permissões:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    } finally {
        client.release();
    }
});


// Rota para listar os formulários dentro de um grupo específico
router.get("/formularios/:idgmovf", async (req, res) => {
    const { idgmovf } = req.params;

    try {
        const client = await pool.connect();

        const query = `
            SELECT 
                gformhead.idgformhead,
                gmovf.idgmovf,
                gformhead.codigo,
                gformhead.nome AS nome_formulario,
                gformhead.ativo
            FROM gformhead
            JOIN gmovf ON gformhead.idgmovf = gmovf.idgmovf
            WHERE gmovf.idgmovf = $1
            ORDER BY gformhead.nome;
        `;

        const result = await client.query(query, [idgmovf]);
        client.release();

        // if (result.rows.length === 0) {
        //     return res.status(404).json({ error: "Nenhum formulário encontrado para esse grupo." });
        // }

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Erro ao buscar formulários do grupo:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    }
});

// Rota para editar um formulário na gformhead
router.put("/formulario/:idgformhead", async (req, res) => {
    const { idgformhead } = req.params;
    const { nome, codigo, ativo, idgmovf } = req.body;

    if (!nome || !codigo || !idgmovf) {
        return res.status(400).json({ error: "Os campos 'nome', 'codigo' e 'idgmovf' são obrigatórios." });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN"); // Inicia a transação

        // Atualizar o formulário na gformhead
        const updateFormQuery = `
            UPDATE gformhead
            SET nome = $1, codigo = $2, ativo = $3, idgmovf = $4
            WHERE idgformhead = $5
            RETURNING *;
        `;
        const formResult = await client.query(updateFormQuery, [nome, codigo, ativo ?? true, idgmovf, idgformhead]);

        if (formResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ error: "Formulário não encontrado." });
        }

        // Atualizar o recurso na tabela grecursos
        const updateRecursoQuery = `
            UPDATE grecursos
            SET recurso = $1
            WHERE idgformhead = $2;
        `;
        const recursoNome = `${codigo} - ${nome}`;
        await client.query(updateRecursoQuery, [recursoNome, idgformhead]);

        await client.query("COMMIT"); // Confirma a transação

        res.status(200).json({ message: "Formulário atualizado com sucesso!", data: formResult.rows[0] });
    } catch (error) {
        await client.query("ROLLBACK"); // Reverte a transação em caso de erro
        console.error("Erro ao editar formulário:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    } finally {
        client.release();
    }
});


// Rota para excluir um formulário na gformhead e remover referências na grecursos
router.delete("/formulario/:idgformhead", async (req, res) => {
    const { idgformhead } = req.params;

    const client = await pool.connect();

    try {
        await client.query("BEGIN"); // Inicia a transação

        // Verifica se o formulário existe antes de excluir
        const checkQuery = `SELECT * FROM gformhead WHERE idgformhead = $1;`;
        const checkResult = await client.query(checkQuery, [idgformhead]);

        if (checkResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ error: "Formulário não encontrado." });
        }

        // Excluir o formulário da tabela gformhead (devido à FK, grecursos será afetada)
        const deleteFormQuery = `DELETE FROM gformhead WHERE idgformhead = $1;`;
        await client.query(deleteFormQuery, [idgformhead]);

        await client.query("COMMIT"); // Confirma a transação

        res.status(200).json({ message: "Formulário excluído com sucesso!" });
    } catch (error) {
        await client.query("ROLLBACK"); // Reverte a transação em caso de erro
        console.error("Erro ao excluir formulário:", error);
        res.status(500).json({ error: "Erro interno do servidor." });
    } finally {
        client.release();
    }
});



module.exports = router;

