const express = require("express");
const router = express.Router();
const pool = require("../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Rota de autenticação
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const result = await pool.query("SELECT idusuario, username, nome, password, ativo FROM gusuario WHERE username = $1", [username]);

        if (result.rowCount === 0) {
            return res.status(401).json({ message: "Usuário ou senha inválidos" });
        }

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Usuário ou senha inválidos" });
        }

        const token = jwt.sign(
            { id: user.idusuario, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.json({
            token,
            idusuario: user.idusuario,
            username: user.username,
            nome: user.nome,
            ativo: user.ativo
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;

