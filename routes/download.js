const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();

// GET /api/download/:formId/:filename
router.get("/download/:formId/:filename", (req, res) => {
  const { formId, filename } = req.params;
  const filePath = path.resolve("/api/uploads/forms", formId, filename);

  // Verifica se o arquivo existe
  if (fs.existsSync(filePath)) {
    res.download(filePath, filename); // força o download
  } else {
    res.status(404).json({ error: "Arquivo não encontrado." });
  }
});

module.exports = router;
