const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

// 🔒 Token esperado do .env
const TOKEN_ESPERADO = process.env.TOKEN;

// Função para criar diretório se não existir
const ensureDirExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// Configuração do multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const formId = req.body.formId || "default";
    const uploadPath = `uploads/forms/${formId}`;
    ensureDirExists(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// Rota protegida com token
router.post("/upload", upload.single("foto"), (req, res) => {
  const token = req.body.token;

  if (!token || token !== TOKEN_ESPERADO) {
    return res.status(403).json({ error: "Token inválido ou ausente." });
  }

  if (!req.file) {
    return res.status(400).json({ error: "Nenhuma imagem foi enviada." });
  }

  const imagePath = req.file.path.replace(/\\/g, "/"); // compatibilidade com Windows
  res.status(200).json({
    message: "Imagem recebida com sucesso!",
    filename: req.file.filename,
    path: imagePath
  });
});

module.exports = router;
