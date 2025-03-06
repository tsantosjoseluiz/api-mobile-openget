const jwt = require("jsonwebtoken");

// Middleware para verificar o token JWT
const verifyToken = (req, res, next) => {
    const token = req.headers["authorization"];

    if (!token) {
        return res.status(403).json({ message: "Token não fornecido!" });
    }

    try {
        const decoded = jwt.verify(token.split(" ")[1], process.env.JWT_SECRET);
        req.user = decoded; // Adiciona os dados do usuário ao request
        next();
    } catch (error) {
        return res.status(401).json({ message: "Token inválido!" });
    }
};

module.exports = verifyToken;
