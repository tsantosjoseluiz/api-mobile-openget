const express = require("express");
const router = express.Router();
const pool = require("../db");
const { encryptPassword, decryptPassword } = require("../utils/cryptoUtils");
const verifyToken = require("../middleware/authMiddleware"); // Middleware de autenticação


// 🔐 Proteger esta rota com o middleware verifyToken - ok
router.get("/plataformas", verifyToken, async (req, res) => {
    try {
        const query = `
            SELECT idusistemas, codlicenca, codformapag, chapa, codgerencia, 
                   dataalteracao, datacriacao, nomesistema, username, password, 
                   emailrecuperacao, enderecoacesso, enderecoged, perfil, datavalidade, 
                   nomefornecedor, telefonefornecedor, emailfornecedor, descricao, ativo, 
                   idurecorrenciapgto, usuariocriacao, usuarioalteracao, 
                   senhaemailrecuperacao, telefonerecuperacao
            FROM public.usistemas
            ORDER BY nomesistema ASC;
        `;
        const { rows } = await pool.query(query);

        // Descriptografar a senha e a senhaemailrecuperacao antes de retornar os dados
        const plataformas = rows.map(row => {
            const senhaEmailRecuperacaoDecrypted = row.senhaemailrecuperacao
                ? decryptPassword(row.senhaemailrecuperacao) 
                : null; // Se for null, mantém null

            return {
                ...row,
                password: decryptPassword(row.password),
                senhaemailrecuperacao: senhaEmailRecuperacaoDecrypted === "Erro ao descriptografar" ? null : senhaEmailRecuperacaoDecrypted
            };
        });

        res.json(plataformas);
    } catch (error) {
        console.error("Erro ao buscar plataformas:", error);
        res.status(500).json({ error: "Erro ao buscar plataformas" });
    }
});

// 🔐 Proteger esta rota com o middleware verifyToken -ok
router.post("/plataformas", verifyToken, async (req, res) => {
    try {
        const {
            codlicenca, codformapag, chapa, codgerencia, nomesistema, username, 
            password, emailrecuperacao, enderecoacesso, enderecoged, perfil, 
            datavalidade, nomefornecedor, telefonefornecedor, emailfornecedor, 
            descricao, ativo, idurecorrenciapgto, usuariocriacao, usuarioalteracao, 
            senhaemailrecuperacao, telefonerecuperacao
        } = req.body;

        const encryptedPassword = encryptPassword(password);
        const encryptedSenhaEmailRecuperacao = senhaemailrecuperacao 
            ? encryptPassword(senhaemailrecuperacao) 
            : null; // Se não for informado, armazena null

        const query = `
            INSERT INTO public.usistemas (
                codlicenca, codformapag, chapa, codgerencia, nomesistema, username, 
                password, emailrecuperacao, enderecoacesso, enderecoged, perfil, 
                datavalidade, nomefornecedor, telefonefornecedor, emailfornecedor, 
                descricao, ativo, idurecorrenciapgto, usuariocriacao, usuarioalteracao,
                senhaemailrecuperacao, telefonerecuperacao
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 
                $16, $17, $18, $19, $20, $21, $22
            ) RETURNING *;
        `;

        const values = [
            codlicenca, codformapag, chapa, codgerencia, nomesistema, username, 
            encryptedPassword, emailrecuperacao, enderecoacesso, enderecoged, perfil, 
            datavalidade, nomefornecedor, telefonefornecedor, emailfornecedor, 
            descricao, ativo, idurecorrenciapgto, usuariocriacao, usuarioalteracao, 
            encryptedSenhaEmailRecuperacao, telefonerecuperacao
        ];

        const { rows } = await pool.query(query, values);
        res.status(201).json({ message: "Plataforma adicionada com sucesso!", plataforma: rows[0] });

    } catch (error) {
        console.error("Erro ao adicionar plataforma:", error);
        res.status(500).json({ error: "Erro ao adicionar plataforma" });
    }
});

// 🔹 Endpoint para excluir uma plataforma (PROTEGIDO) -ok
router.delete("/plataformas/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params; // ID do sistema a ser excluído

        // Verificar se o sistema existe antes de tentar excluir
        const checkQuery = `SELECT * FROM public.usistemas WHERE idusistemas = $1;`;
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: "Sistema não encontrado" });
        }

        // Deletar o sistema
        const deleteQuery = `DELETE FROM public.usistemas WHERE idusistemas = $1 RETURNING *;`;
        const { rows } = await pool.query(deleteQuery, [id]);

        res.json({ message: "Sistema excluído com sucesso!", sistema: rows[0] });

    } catch (error) {
        console.error("Erro ao excluir sistema:", error);
        res.status(500).json({ error: "Erro ao excluir sistema" });
    }
});

// 🔹 Endpoint para editar uma plataforma (PROTEGIDO) -ok
router.put("/plataformas/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params; // ID da plataforma a ser editada
        const {
            codlicenca, codformapag, chapa, codgerencia, nomesistema, username, 
            password, emailrecuperacao, enderecoacesso, enderecoged, perfil, 
            datavalidade, nomefornecedor, telefonefornecedor, emailfornecedor, 
            descricao, ativo, idurecorrenciapgto, usuarioalteracao, 
            senhaemailrecuperacao, telefonerecuperacao
        } = req.body;

        // Se a senha foi enviada, criptografar antes de salvar
        let encryptedPassword = password ? encryptPassword(password) : null;
        let encryptedSenhaEmailRecuperacao = senhaemailrecuperacao 
            ? encryptPassword(senhaemailrecuperacao) 
            : null;

        const query = `
            UPDATE public.usistemas
            SET codlicenca = $1, codformapag = $2, chapa = $3, codgerencia = $4, 
                nomesistema = $5, username = $6, 
                ${password ? "password = $7," : ""} 
                emailrecuperacao = $8, enderecoacesso = $9, enderecoged = $10, perfil = $11, 
                datavalidade = $12, nomefornecedor = $13, telefonefornecedor = $14, 
                emailfornecedor = $15, descricao = $16, ativo = $17, 
                idurecorrenciapgto = $18, usuarioalteracao = $19, dataalteracao = NOW(),
                ${senhaemailrecuperacao ? "senhaemailrecuperacao = $20," : ""}
                telefonerecuperacao = $21
            WHERE idusistemas = $22
            RETURNING *;
        `;

        const values = [
            codlicenca, codformapag, chapa, codgerencia, nomesistema, username, 
            ...(password ? [encryptedPassword] : []), // Só inclui a senha se foi enviada
            emailrecuperacao, enderecoacesso, enderecoged, perfil, 
            datavalidade, nomefornecedor, telefonefornecedor, emailfornecedor, 
            descricao, ativo, idurecorrenciapgto, usuarioalteracao, 
            ...(senhaemailrecuperacao ? [encryptedSenhaEmailRecuperacao] : []), // Só inclui se for enviado
            telefonerecuperacao, id
        ];

        const { rows } = await pool.query(query, values);
        if (rows.length === 0) {
            return res.status(404).json({ error: "Plataforma não encontrada" });
        }

        res.json({ message: "Plataforma atualizada com sucesso!", plataforma: rows[0] });

    } catch (error) {
        console.error("Erro ao editar plataforma:", error);
        res.status(500).json({ error: "Erro ao editar plataforma" });
    }
});

// 🔹 Endpoint para listar todas as licenças
router.get("/licencas", async (req, res) => {
    try {
        const query = `SELECT codlicenca, licenca FROM public.ulicencas;`;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar licenças:", error);
        res.status(500).json({ error: "Erro ao buscar licenças" });
    }
});

// 🔹 Endpoint para listar todas as formas de pagamento
router.get("/formas-pagamento", async (req, res) => {
    try {
        const query = `SELECT codformapag, formapagamento FROM public.uformapagamento;`;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar formas de pagamento:", error);
        res.status(500).json({ error: "Erro ao buscar formas de pagamento" });
    }
});

// 🔹 Endpoint para listar todas as gerências
router.get("/gerencias", async (req, res) => {
    try {
        const query = `SELECT codgerencia, gerencia, ativo FROM public.ggerencia;`;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar gerências:", error);
        res.status(500).json({ error: "Erro ao buscar gerências" });
    }
});

// 🔹 Endpoint para listar todas as recorrências de pagamento
router.get("/recorrencias-pagamento", async (req, res) => {
    try {
        const query = `SELECT idurecorrenciapgto, recorrencia FROM public.urecorrenciapgto;`;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (error) {
        console.error("Erro ao buscar recorrências de pagamento:", error);
        res.status(500).json({ error: "Erro ao buscar recorrências de pagamento" });
    }
});


module.exports = router;
