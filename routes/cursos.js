const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/cursos", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM vcursos");
    res.json(result.rows);
  } catch (error) {
    console.error("Erro ao buscar cursos:", error.message);
    res.status(500).json({ error: "Erro ao buscar cursos" });
  }
});

// Endpoint para inserir um novo curso
router.post("/vcursos", async (req, res) => {
  const { codcurso, curso, descricao, validade } = req.body;

  // Validação de dados
  if (!codcurso || !curso || !descricao || !validade) {
      return res.status(400).json({ error: "Todos os campos são obrigatórios." });
  }

  try {
      const result = await pool.query(
          `INSERT INTO public.vcursos (codcurso, curso, descricao, validade) 
          VALUES ($1, $2, $3, $4) RETURNING *`,
          [codcurso, curso, descricao, validade]
      );

      res.status(201).json({ message: "Curso inserido com sucesso!", curso: result.rows[0] });
  } catch (error) {
      console.error("Erro ao inserir curso:", error);
      res.status(500).json({ error: "Erro ao inserir o curso." });
  }
});

// Endpoint para editar um curso existente
router.put("/vcursos/:id", async (req, res) => {
  const { id } = req.params;
  const { codcurso, curso, descricao, validade } = req.body;

  // Validação de dados
  if (!codcurso || !curso || !descricao || !validade) {
      return res.status(400).json({ error: "Todos os campos são obrigatórios." });
  }

  try {
      // Verifica se o curso existe
      const check = await pool.query(`SELECT * FROM public.vcursos WHERE id = $1`, [id]);
      if (check.rows.length === 0) {
          return res.status(404).json({ error: "Curso não encontrado." });
      }

      // Atualiza o registro
      const result = await pool.query(
          `UPDATE public.vcursos 
           SET codcurso = $1, curso = $2, descricao = $3, validade = $4 
           WHERE id = $5 RETURNING *`,
          [codcurso, curso, descricao, validade, id]
      );

      res.status(200).json({ message: "Curso atualizado com sucesso!", curso: result.rows[0] });
  } catch (error) {
      console.error("Erro ao atualizar curso:", error);
      res.status(500).json({ error: "Erro ao atualizar o curso." });
  }
});

// Endpoint para excluir um curso
router.delete("/vcursos/:id", async (req, res) => {
  const { id } = req.params;

  try {
      // Verifica se o curso existe
      const check = await pool.query(`SELECT * FROM public.vcursos WHERE id = $1`, [id]);
      if (check.rows.length === 0) {
          return res.status(404).json({ error: "Curso não encontrado." });
      }

      // Exclui o registro
      await pool.query(`DELETE FROM public.vcursos WHERE id = $1`, [id]);

      res.status(200).json({ message: "Curso excluído com sucesso!" });
  } catch (error) {
      console.error("Erro ao excluir curso:", error);
      res.status(500).json({ error: "Erro ao excluir o curso." });
  }
});

// 001- Endpoint para importar cursos realizado em vcursoexectemp
router.post("/cursos/import-executado", async (req, res) => {
  const { codcurso, cpf, datainicio, dataconclusao } = req.body;

  // Verifica apenas campos obrigatórios (datas podem ser nulas)
  if (!codcurso || !cpf) {
      return res.status(400).json({ error: "codcurso e cpf são obrigatórios." });
  }

  try {
      // 🔥 Remove o status da chave
      const chave = `${codcurso}-${cpf}-${datainicio || 'NULL'}`;

      const query = `
          INSERT INTO vcursoexectemp (codcurso, cpf, datainicio, dataconclusao, chave)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING *;
      `;

      // Se os valores de data estiverem vazios, define como `null`
      const values = [
          codcurso,
          cpf,
          datainicio || null,
          dataconclusao || null,
          chave
      ];

      const result = await pool.query(query, values);

      res.status(201).json(result.rows[0]);
  } catch (error) {
      console.error("Erro ao cadastrar curso:", error.message);
      res.status(500).json({ error: "Erro ao cadastrar curso." });
  }
});

// 002 - Endpoint para atualizar data de conclusão
router.put("/cursos/atualizar", async (req, res) => {
  try {
      // Seleciona os registros na tabela temporária
      const tempData = await pool.query(`
          SELECT cpf, codcurso, datainicio, dataconclusao 
          FROM vcursoexectemp
      `);

      let registrosAtualizados = 0;

      for (const row of tempData.rows) {
          const { cpf, codcurso, datainicio, dataconclusao } = row;

          // Verifica se o registro existe na tabela definitiva
          const existe = await pool.query(
              `SELECT * FROM vcursoexec 
              WHERE cpf = $1 
              AND codcurso = $2 
              AND datainicio = $3`,
              [cpf, codcurso, datainicio || null]
          );

          if (existe.rowCount > 0) {
              const registroAtual = existe.rows[0];

              // Se a data de conclusão mudou
              if (registroAtual.dataconclusao !== dataconclusao) {
                  // 🔥 Formata a data para o formato 'YYYY-MM-DD'
                  const novaDataInicio = datainicio 
                      ? new Date(datainicio).toISOString().split('T')[0] 
                      : 'NULL';

                  // Remove o status da chave e inclui a data formatada
                  const novaChave = `${codcurso}-${cpf}-${novaDataInicio}`;

                  // Atualiza o registro na tabela definitiva
                  await pool.query(
                      `UPDATE vcursoexec
                      SET dataconclusao = $1,
                          chave = $2
                      WHERE cpf = $3
                      AND codcurso = $4
                      AND datainicio = $5`,
                      [dataconclusao || null, novaChave, cpf, codcurso, datainicio || null]
                  );

                  registrosAtualizados++;
              }
          }
      }

      res.status(200).json({ mensagem: `${registrosAtualizados} registros atualizados com sucesso.` });
  } catch (error) {
      console.error("Erro ao atualizar cursos:", error.message);
      res.status(500).json({ error: "Erro ao atualizar cursos." });
  }
});

// 003 - Endpoint para transferir os registros da tabela temporária para a tabela de destino
router.post("/cursos/transferir", async (req, res) => {
  try {
      // Seleciona todos os registros da tabela temporária
      const tempData = await pool.query(
          `SELECT id, codcurso, cpf, datainicio, dataconclusao, chave 
           FROM vcursoexectemp`
      );

      let registrosInseridos = 0;

      for (const row of tempData.rows) {
          const { codcurso, cpf, datainicio, dataconclusao, chave } = row;

          // Verifica se a chave já existe na tabela de destino
          const existe = await pool.query(
              `SELECT 1 FROM vcursoexec WHERE chave = $1`,
              [chave]
          );

          if (existe.rowCount === 0) {
              // Insere o registro se a chave não existir
              await pool.query(
                  `INSERT INTO vcursoexec (codcurso, cpf, datainicio, dataconclusao, chave)
                   VALUES ($1, $2, $3, $4, $5)`,
                  [codcurso, cpf, datainicio || null, dataconclusao || null, chave]
              );

              registrosInseridos++;
          }
      }

      res.status(201).json({ mensagem: `${registrosInseridos} registros transferidos com sucesso.` });
  } catch (error) {
      console.error("Erro ao transferir os dados:", error.message);
      res.status(500).json({ error: "Erro ao transferir os dados." });
  }
});

// 004 Endpoint para deletar todos os registros da tabela vcursoexectemp
router.delete("/cursos/limpar-temp", async (req, res) => {
  try {
      await pool.query(`DELETE FROM vcursoexectemp`);
      res.status(200).json({ mensagem: "Tabela vcursoexectemp foi limpa com sucesso." });
  } catch (error) {
      console.error("Erro ao limpar tabela temporária:", error.message);
      res.status(500).json({ error: "Erro ao limpar tabela temporária." });
  }
});

// Endpoint para buscar a matriz de cursos
router.get("/matrizcursos", async (req, res) => {
  const { id } = req.query;

  try {
      let query = `
          SELECT m.id, 
                 m.codfunc, 
                 c.cargo,
                 m.codcurso,
                 t.curso
          FROM vmatrizcurso m
          LEFT JOIN pcargo c ON c.codfunc = m.codfunc
          LEFT JOIN vcursos t ON t.codcurso = m.codcurso
      `;

      let params = [];
      if (id) {
          query += ` WHERE m.id = $1`;
          params.push(id);
      }

      const result = await pool.query(query, params);
      res.status(200).json(result.rows);
  } catch (error) {
      console.error("Erro ao buscar matriz de cursos:", error);
      res.status(500).json({ error: "Erro ao buscar matriz de cursos." });
  }
});

// Endpoint para buscar cursos baseados no código da função
router.get("/matrizcursos/funcao/:codfunc", async (req, res) => {
  const { codfunc } = req.params;

  try {
      const result = await pool.query(
          `
          SELECT m.id, 
                 m.codfunc, 
                 c.cargo,
                 m.codcurso,
                 t.curso
          FROM vmatrizcurso m
          LEFT JOIN pcargo c ON c.codfunc = m.codfunc
          LEFT JOIN vcursos t ON t.codcurso = m.codcurso
          WHERE m.codfunc = $1
          `,
          [codfunc]
      );

      if (result.rows.length === 0) {
          return res.status(404).json({ error: "Nenhum curso encontrado para este código de função." });
      }

      res.status(200).json(result.rows);
  } catch (error) {
      console.error("Erro ao buscar curso por código de função:", error);
      res.status(500).json({ error: "Erro ao buscar curso." });
  }
});

// Endpoint para adicionar um novo curso na matriz de cursos
router.post("/matrizcursos", async (req, res) => {
  const { codfunc, codcurso } = req.body;

  // Validação de dados
  if (!codfunc || !codcurso) {
      return res.status(400).json({ error: "Código da função e código do curso são obrigatórios." });
  }

  try {
      // Verifica se o codfunc existe
      const checkFunc = await pool.query(`SELECT * FROM pcargo WHERE codfunc = $1`, [codfunc]);
      if (checkFunc.rows.length === 0) {
          return res.status(404).json({ error: "Código da função não encontrado." });
      }

      // Verifica se o codcurso existe
      const checkCurso = await pool.query(`SELECT * FROM vcursos WHERE codcurso = $1`, [codcurso]);
      if (checkCurso.rows.length === 0) {
          return res.status(404).json({ error: "Código do curso não encontrado." });
      }

      // Insere o novo registro na matriz
      const result = await pool.query(
          `
          INSERT INTO vmatrizcurso (codfunc, codcurso)
          VALUES ($1, $2)
          RETURNING *
          `,
          [codfunc, codcurso]
      );

      res.status(201).json({ message: "Curso adicionado com sucesso!", matrizcurso: result.rows[0] });
  } catch (error) {
      console.error("Erro ao adicionar curso na matriz:", error);
      res.status(500).json({ error: "Erro ao adicionar curso." });
  }
});

// Endpoint para excluir um curso da matriz de cursos
router.delete("/matrizcursos/:id", async (req, res) => {
  const { id } = req.params;

  try {
      // Verifica se o registro existe
      const check = await pool.query(`SELECT * FROM vmatrizcurso WHERE id = $1`, [id]);
      if (check.rows.length === 0) {
          return res.status(404).json({ error: "Treinamento não encontrado." });
      }

      // Exclui o registro
      await pool.query(`DELETE FROM vmatrizcurso WHERE id = $1`, [id]);

      res.status(200).json({ message: "Treinamento excluído com sucesso!" });
  } catch (error) {
      console.error("Erro ao excluir treinamento:", error);
      res.status(500).json({ error: "Erro ao excluir treinamento." });
  }
});

//Acompanhamento de treinamento de pessoas
router.get("/acomp-trein-pessoas", async (req, res) => {
  try {
      const query = `
                    SELECT 

                        CONCAT(f.chapa, ' - ', f.nome) AS pessoa,
                        CONCAT(f.codfunc,' - ', c.cargo) as cargo,
                        CONCAT(cc.codccusto, ' - ', cc.nome) AS centro_custo,
                        CONCAT(m.codcurso, ' | ', cu1.curso) AS codcurso,
                          h.datainicio, 
                          h.dataconclusao, 
                          h.data_validade,
                          CASE
                              WHEN h.datainicio IS NULL AND h.dataconclusao IS NULL THEN 'Não Iniciado'
                              WHEN h.datainicio IS NOT NULL AND h.dataconclusao IS NULL THEN 'Em Andamento'
                              WHEN h.datainicio IS NOT NULL AND h.dataconclusao IS NOT NULL THEN 'Concluído'
                              ELSE 'Status Desconhecido'
                          END AS status_curso

                        
                    FROM vmatrizcurso m 
                    LEFT JOIN pfunc f ON f.codfunc = m.codfunc
                    LEFT JOIN (
                        SELECT e.cpf, 
                              e.codcurso, 
                              e.datainicio, 
                              e.dataconclusao,
                              CAST(e.dataconclusao + INTERVAL '1 day' * cu.validade AS DATE) AS data_validade
                        FROM vcursoexec e
                        LEFT JOIN vcursos cu ON e.codcurso = cu.codcurso
                        WHERE (
                            e.dataconclusao IS NULL OR 
                            CAST(e.dataconclusao + INTERVAL '1 day' * cu.validade AS DATE) > CURRENT_DATE
                        )
                    ) h ON h.cpf = f.cpf AND h.codcurso = m.codcurso
                    LEFT JOIN pcargo c ON f.codfunc = c.codfunc
                    LEFT JOIN gccusto cc ON f.codccusto = cc.codccusto
                    LEFT JOIN vcursos cu1 ON m.codcurso = cu1.codcurso
                    WHERE f.codsituacao <> 'D'
      `;

      const result = await pool.query(query);
      res.status(200).json(result.rows);
  } catch (error) {
      console.error("Erro ao buscar os dados:", error);
      res.status(500).json({ error: "Erro ao buscar os dados" });
  }
});


module.exports = router;
