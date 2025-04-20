require("dotenv").config();
console.log(process.env.URL_FRONTEND)
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path"); // Importa o módulo path

// Configuração do banco de dados
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

const app = express();
app.use(express.json());

app.use(cors()); // Aceita requisições de qualquer origem
app.use(cookieParser());

// Middleware para servir arquivos estáticos da pasta "uploads"
// Assim, arquivos salvos em "uploads/forms/..." estarão acessíveis via /uploads/forms/...
//app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/uploads/forms", express.static(path.join(__dirname, "uploads", "forms")));


// Importando rotas
const ccustosRouter = require('./routes/ccustos');
const funcionariosRouter = require("./routes/funcionarios");
const cargoRoutes = require("./routes/cargo");
const pessoasRoutes = require("./routes/pessoas");
const usuariosRouter = require("./routes/usuariosapp");
const mascaraRouter = require("./routes/mascara");
const tabelasformsRouter = require("./routes/tabelasforms");
const dadosAppRouter = require("./routes/dados-app");
const uploadRoutes = require("./routes/upload");
const downloadRouter = require("./routes/download");
const dadosFormulariosRouter = require("./routes/dadosFormularios");

//app.use("/auth", authRoutes);
app.use('/ccustos', ccustosRouter);
app.use("/api", funcionariosRouter);
app.use("/api", cargoRoutes);
app.use("/api", pessoasRoutes);
app.use("/app/usuarios", usuariosRouter);
app.use("/api", mascaraRouter);
app.use("/app", tabelasformsRouter);
app.use("/api", dadosAppRouter);
app.use("/api", uploadRoutes);
app.use("/api", downloadRouter);
app.use("/api", dadosFormulariosRouter);

const PORT = process.env.PORT || 8004;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});


