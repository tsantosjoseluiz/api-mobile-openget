const express = require("express");
const router = express.Router();
const pool = require("../db");


// Rota para cadastrar um novo item na hierarquia de relatórios
router.post("/glistarpt", async (req, res) => {
    try {
        const { nome, sistema, parent_id } = req.body;

        // Verifica se os campos obrigatórios estão preenchidos
        if (!nome || !sistema) {
            return res.status(400).json({ error: "Nome e sistema são obrigatórios." });
        }

        // Verifica se o parent_id informado existe na tabela glistarpt
        if (parent_id) {
            const parentExists = await pool.query(
                "SELECT id FROM glistarpt WHERE id = $1",
                [parent_id]
            );

            if (parentExists.rows.length === 0) {
                return res.status(400).json({ error: "O parent_id informado não existe." });
            }
        }

        // Insere no banco de dados sem o campo reportpath
        const result = await pool.query(
            "INSERT INTO glistarpt (nome, sistema, parent_id) VALUES ($1, $2, $3) RETURNING *",
            [nome, sistema, parent_id || null]
        );

        res.status(201).json({ message: "Registro criado com sucesso", data: result.rows[0] });
    } catch (error) {
        console.error("Erro ao cadastrar:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});


// Rota para listar todos os registros da hierarquia
router.get("/glistarpt", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, codigo, nome, sistema, parent_id FROM glistarpt ORDER BY codigo"
        );

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Erro ao buscar registros:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});


// Rota para excluir um item da hierarquia de relatórios
router.delete("/glistarpt/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Verifica se o ID existe
        const recordExists = await pool.query(
            "SELECT id FROM glistarpt WHERE id = $1",
            [id]
        );

        if (recordExists.rows.length === 0) {
            return res.status(404).json({ error: "Registro não encontrado." });
        }

        // Exclui o registro
        await pool.query(
            "DELETE FROM glistarpt WHERE id = $1",
            [id]
        );

        res.status(200).json({ message: "Registro excluído com sucesso." });
    } catch (error) {
        console.error("Erro ao excluir:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});


// Rota para renomear um item na hierarquia de relatórios
router.put("/glistarpt/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { nome } = req.body;

        // Verifica se o nome foi informado
        if (!nome) {
            return res.status(400).json({ error: "O nome é obrigatório para renomear." });
        }

        // Verifica se o ID existe na tabela
        const recordExists = await pool.query(
            "SELECT id FROM glistarpt WHERE id = $1",
            [id]
        );

        if (recordExists.rows.length === 0) {
            return res.status(404).json({ error: "Registro não encontrado." });
        }

        // Atualiza o nome no banco de dados
        await pool.query(
            "UPDATE glistarpt SET nome = $1 WHERE id = $2",
            [nome, id]
        );

        res.status(200).json({ message: "Nome atualizado com sucesso." });
    } catch (error) {
        console.error("Erro ao renomear:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});

// Rota para listar itens vinculados a um relatório específico
router.get("/glistarpt/:id/itens", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "SELECT * FROM gitensrpt WHERE glistarpt_id = $1 ORDER BY codigo",
            [id]
        );

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Erro ao buscar itens:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});

//Rota para adicionar um relatório a um item da hierarquia
router.post("/glistarpt/:id/itens", async (req, res) => {
    try {
        const { id } = req.params;
        const { codigo, nome, ativo, reportpath } = req.body;

        if (!codigo || !nome) {
            return res.status(400).json({ error: "Código e nome são obrigatórios." });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            // Insere o novo item na tabela gitensrpt
            const newItem = await client.query(
                `INSERT INTO gitensrpt (codigo, nome, ativo, reportpath, glistarpt_id) 
                 VALUES ($1, $2, $3, $4, $5) RETURNING id, codigo, nome`,
                [codigo, nome, ativo !== undefined ? ativo : true, reportpath || null, id]
            );

            const newItemData = newItem.rows[0];

            // Insere um novo registro na tabela grecursos, vinculando ao item criado e definindo idgsistema = 1
            const newRecurso = await client.query(
                `INSERT INTO grecursos (recurso, idgsistema, tipo, gitensrpt_id) 
                 VALUES ($1, $2, $3, $4) RETURNING idgrecurso`,
                [`${newItemData.codigo} - ${newItemData.nome}`, 1, "R", newItemData.id]
            );

            const newRecursoId = newRecurso.rows[0].idgrecurso;

            // Busca todos os perfis da tabela gperfil
            const perfis = await client.query(`SELECT idgperfil FROM gperfil`);

            // Insere permissões para cada perfil na gpermissao
            for (const perfil of perfis.rows) {
                await client.query(
                    `INSERT INTO gpermissao (idgperfil, idgrecurso, pode_acessar) 
                     VALUES ($1, $2, $3)`,
                    [perfil.idgperfil, newRecursoId, false]
                );
            }

            await client.query("COMMIT");

            res.status(201).json({ message: "Item criado com sucesso e permissões atribuídas", data: newItemData });
        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Erro SQL:", error);
            res.status(500).json({ error: "Erro ao inserir dados no banco." });
        } finally {
            client.release();
        }
    } catch (error) {
        console.error("Erro geral:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});


// Rota para excluir um item da tabela gitensrpt
router.delete("/gitensrpt/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Verifica se o item existe na tabela
        const itemExists = await pool.query(
            "SELECT id FROM gitensrpt WHERE id = $1",
            [id]
        );

        if (itemExists.rows.length === 0) {
            return res.status(404).json({ error: "Item não encontrado." });
        }

        // Exclui o item da tabela
        await pool.query(
            "DELETE FROM gitensrpt WHERE id = $1",
            [id]
        );

        res.status(200).json({ message: "Item excluído com sucesso." });
    } catch (error) {
        console.error("Erro ao excluir item:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});


// Rota para editar um item na tabela gitensrpt (sem permitir alteração no código)
router.put("/gitensrpt/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { nome, ativo, reportpath } = req.body;

        // Verifica se o item existe na tabela
        const itemExists = await pool.query(
            "SELECT id FROM gitensrpt WHERE id = $1",
            [id]
        );

        if (itemExists.rows.length === 0) {
            return res.status(404).json({ error: "Item não encontrado." });
        }

        // Constrói a query de atualização dinamicamente
        const fieldsToUpdate = [];
        const values = [];

        if (nome) {
            fieldsToUpdate.push("nome = $1");
            values.push(nome);
        }
        if (ativo !== undefined) { // Permite valores booleanos ou 0/1
            fieldsToUpdate.push(`ativo = $${values.length + 1}`);
            values.push(ativo);
        }
        if (reportpath) {
            fieldsToUpdate.push(`reportpath = $${values.length + 1}`);
            values.push(reportpath);
        }

        if (fieldsToUpdate.length === 0) {
            return res.status(400).json({ error: "Nenhum campo válido foi informado para atualização." });
        }

        values.push(id); // O ID sempre será o último valor

        // Monta e executa a query de atualização
        const query = `UPDATE gitensrpt SET ${fieldsToUpdate.join(", ")} WHERE id = $${values.length} RETURNING *`;
        const result = await pool.query(query, values);

        res.status(200).json({ message: "Item atualizado com sucesso.", data: result.rows[0] });
    } catch (error) {
        console.error("Erro ao editar item:", error);
        res.status(500).json({ error: "Erro interno do servidor" });
    }
});


// Rota para cadastrar um parâmetro na tabela gpreport
router.post("/gpreport", async (req, res) => {
    try {
        const { id, parametro, nome, id_tipo } = req.body;

        // Verifica se todos os campos obrigatórios foram enviados
        if (!id || !parametro || !nome || !id_tipo) {
            return res.status(400).json({ error: "Todos os campos são obrigatórios!" });
        }

        // Inserir o parâmetro na tabela gpreport
        const result = await pool.query(
            `INSERT INTO gpreport (id, parametro, nome, id_tipo) 
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [id, parametro, nome, id_tipo]
        );

        res.status(201).json({
            message: "Parâmetro cadastrado com sucesso!",
            parametro: result.rows[0],
        });
    } catch (error) {
        console.error("Erro ao cadastrar parâmetro:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});

// Rota para visualizar todos os tipos de campos
router.get("/gpreport_tipo", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM gpreport_tipo ORDER BY id ASC");

        res.status(200).json({
            message: "Tipos de campo encontrados com sucesso!",
            tipos: result.rows,
        });
    } catch (error) {
        console.error("Erro ao buscar tipos de campo:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});


// Rota para visualizar todos os parâmetros criados
router.get("/gpreport", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                g.gpreport_id, 
                g.id AS gitensrpt_id,
                g.parametro, 
                g.nome, 
                gt.id AS tipo_id, 
                gt.descricao AS tipo_descricao
            FROM gpreport g
            INNER JOIN gpreport_tipo gt ON g.id_tipo = gt.id
            ORDER BY g.gpreport_id ASC
        `);

        res.status(200).json({
            message: "Parâmetros encontrados com sucesso!",
            parametros: result.rows,
        });
    } catch (error) {
        console.error("Erro ao buscar parâmetros:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});


// Rota para visualizar os parâmetros de um relatório específico pelo ID
router.get("/gpreport/:id", async (req, res) => {
    const { id } = req.params;
    
    try {
        const result = await pool.query(`
            SELECT 
                g.gpreport_id, 
                g.id AS gitensrpt_id,
                g.parametro, 
                g.nome, 
                gt.id AS tipo_id, 
                gt.descricao AS tipo_descricao
            FROM gpreport g
            INNER JOIN gpreport_tipo gt ON g.id_tipo = gt.id
            WHERE g.id = $1
            ORDER BY g.gpreport_id ASC
        `, [id]);

        // if (result.rows.length === 0) {
        //     return res.status(404).json({ message: "Parâmetro não encontrado!" });
        // }

        res.status(200).json({
            message: "Parâmetro encontrado com sucesso!",
            parametro: result.rows,
        });
    } catch (error) {
        console.error("Erro ao buscar parâmetro:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});


// Rota para visualizar os parâmetros e detalhes de um relatório específico pelo ID
router.get("/gpreportPar/:id", async (req, res) => {
    const { id } = req.params;
    
    try {
        // Busca o caminho do relatório e outras informações básicas
        const reportResult = await pool.query(`
            SELECT 
                gi.reportpath
            FROM gitensrpt gi
            WHERE gi.id = $1
            LIMIT 1
        `, [id]);

        if (reportResult.rows.length === 0) {
            return res.status(404).json({ message: "Relatório não encontrado!" });
        }

        const reportData = reportResult.rows[0];

        // Busca os parâmetros associados ao relatório
        const parametersResult = await pool.query(`
            SELECT parametro, nome FROM gpreport WHERE id = $1
        `, [id]);

        const parameters = {};
        parametersResult.rows.forEach(param => {
            parameters[param.parametro] = param.nome;
        });

        const response = {
            reportPath: reportData.reportpath,
            format: "pdf"
        };

        if (Object.keys(parameters).length > 0) {
            response.parameters = parameters;
        }

        res.status(200).json(response);
    } catch (error) {
        console.error("Erro ao buscar relatório:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});


/**
 * Rota para editar um parâmetro existente na tabela gpreport
 */
router.put("/gpreport/:gpreport_id", async (req, res) => {
    try {
        const { gpreport_id } = req.params;
        const { parametro, nome, id_tipo } = req.body;

        // Verifica se os campos obrigatórios foram enviados
        if (!parametro || !nome || !id_tipo) {
            return res.status(400).json({ error: "Todos os campos são obrigatórios!" });
        }

        // Atualizar o parâmetro no banco de dados
        const result = await pool.query(
            `UPDATE gpreport 
             SET parametro = $1, nome = $2, id_tipo = $3 
             WHERE gpreport_id = $4 RETURNING *`,
            [parametro, nome, id_tipo, gpreport_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Parâmetro não encontrado!" });
        }

        res.status(200).json({
            message: "Parâmetro atualizado com sucesso!",
            parametro: result.rows[0],
        });
    } catch (error) {
        console.error("Erro ao editar parâmetro:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});

/**
 * Rota para excluir um parâmetro pelo ID
 */
router.delete("/gpreport/:gpreport_id", async (req, res) => {
    try {
        const { gpreport_id } = req.params;

        // Excluir o parâmetro pelo ID
        const result = await pool.query(
            `DELETE FROM gpreport WHERE gpreport_id = $1 RETURNING *`,
            [gpreport_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Parâmetro não encontrado!" });
        }

        res.status(200).json({
            message: "Parâmetro excluído com sucesso!",
            parametro: result.rows[0],
        });
    } catch (error) {
        console.error("Erro ao excluir parâmetro:", error);
        res.status(500).json({ error: "Erro interno no servidor!" });
    }
});


module.exports = router;

