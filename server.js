require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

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


// app.use(cors({
//     origin: process.env.URL_FRONTEND,
//     methods: ['GET', 'POST', 'PUT', 'DELETE']
// }));

app.use(cookieParser());

// Importando rotas
const rptRoutes = require("./routes/rptRoutes");
const usuarioRoutes = require("./routes/usuarioRoutes");
const authRoutes = require("./routes/authRoutes");
const glistarptRoutes = require("./routes/glistarptRoutes");
const perfilRoutes = require("./routes/perfil");
const sistemaRoutes = require("./routes/sistema");
const permissaoRoutes = require("./routes/permissao");
const recursosRoutes = require("./routes/recursos");
const usuarioPerfilRoutes = require("./routes/usuarioPerfil");
const relatorioRoutes = require("./routes/relatorioRoutes"); // Importa a rota do relatório
const gerenteRouter = require('./routes/gerente');
const ccustosRouter = require('./routes/ccustos');
const grupoFormRoute = require("./routes/grupoForm");
const funcionariosRouter = require("./routes/funcionarios");
const plataformasRouter = require("./routes/plataformas");
const cursosRoutes = require("./routes/cursos");
const cargoRoutes = require("./routes/cargo");
const pessoasRoutes = require("./routes/pessoas");


// app.use("/usuarios", usuarioRoutes);
// app.use("/auth", authRoutes);
// app.use("/api", glistarptRoutes); // Define a base das rotas
// app.use("/report", rptRoutes);




app.use("/auth", authRoutes);
app.use("/usuarios", usuarioRoutes);
app.use("/report", rptRoutes); // Mover antes do "/api"
app.use("/api", glistarptRoutes);
app.use("/api/perfis", perfilRoutes);
app.use("/api/sistemas", sistemaRoutes);
app.use("/api/permissoes", permissaoRoutes);
app.use("/api/recursos", recursosRoutes);
app.use("/api/usuario-perfil", usuarioPerfilRoutes);
app.use("/api/relatorio", relatorioRoutes); // Prefixo para a rota
app.use('/gerente', gerenteRouter);
app.use('/ccustos', ccustosRouter);
app.use("/api", grupoFormRoute);
app.use("/api", funcionariosRouter);
app.use("/api", plataformasRouter);
app.use("/api", cursosRoutes);
app.use("/api", cargoRoutes);
app.use("/api", pessoasRoutes);


const PORT = process.env.PORT || 8006;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});

