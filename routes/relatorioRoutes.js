require("dotenv").config();
const express = require("express");
const axios = require("axios");
const router = express.Router();

const JASPER_URL = process.env.JASPER_URL; // Pegando do .env

router.post("/", async (req, res) => {
    const username = "jasperadmin";
    const password = "jasperadmin";
    const credentials = Buffer.from(`${username}:${password}`).toString("base64");

    try {
        console.log("Iniciando requisição ao JasperReports...");

        const { reportPath, format, parameters } = req.body;

        // Verifica se `format` é suportado
        const formatosSuportados = ["pdf", "xlsx"];
        if (!reportPath || !format || !formatosSuportados.includes(format)) {
            return res.status(400).json({ error: "Os campos reportPath e format são obrigatórios! Formatos suportados: pdf, xlsx" });
        }

        // Construindo a query string para os parâmetros (caso existam)
        let queryString = "";
        if (parameters && typeof parameters === "object" && Object.keys(parameters).length > 0) {
            queryString = Object.keys(parameters)
                .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(parameters[key])}`)
                .join("&");
        }

        // Monta a URL para chamar o JasperReports Server
        const jasperUrl = `${JASPER_URL}/rest_v2/reports/${reportPath}.${format}${queryString ? `?${queryString}` : ""}`;
        console.log("URL Final:", jasperUrl);

        // Faz a requisição ao JasperReports Server
        const response = await axios.get(jasperUrl, {
            headers: { Authorization: `Basic ${credentials}` },
            responseType: "arraybuffer",
        });

        console.log(`Relatório gerado com sucesso! Formato: ${format}`);

        // Define os headers com base no formato do arquivo
        if (format === "pdf") {
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `inline; filename=Relatorio.${format}`);
        } else if (format === "xlsx") {
            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            res.setHeader("Content-Disposition", `attachment; filename=Relatorio.${format}`);
        }

        res.send(response.data);

    } catch (error) {
        console.error("Erro ao gerar o relatório:", error.message);
        res.status(500).json({ error: "Erro ao gerar o relatório." });
    }
});


router.post("/view-report", async (req, res) => {
    const username = "jasperadmin";
    const password = "jasperadmin";
    const credentials = Buffer.from(`${username}:${password}`).toString("base64");

    try {
        console.log("Iniciando requisição ao JasperReports...");

        const { reportPath, format, parameters } = req.body;

        // Verifica se `format` é suportado
        const formatosSuportados = ["pdf", "xlsx"];
        if (!reportPath || !format || !formatosSuportados.includes(format)) {
            return res.status(400).json({ error: "Os campos reportPath e format são obrigatórios! Formatos suportados: pdf, xlsx" });
        }

        // Construindo a query string para os parâmetros (caso existam)
        let queryString = "";
        if (parameters && typeof parameters === "object" && Object.keys(parameters).length > 0) {
            queryString = Object.keys(parameters)
                .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(parameters[key])}`)
                .join("&");
        }

        // Monta a URL para chamar o JasperReports Server
        const jasperUrl = `${JASPER_URL}/rest_v2/reports/${reportPath}.${format}${queryString ? `?${queryString}` : ""}`;
        console.log("URL Final:", jasperUrl);

        // Faz a requisição ao JasperReports Server
        const response = await axios.get(jasperUrl, {
            headers: { Authorization: `Basic ${credentials}` },
            responseType: "arraybuffer",
        });

        console.log(`Relatório gerado com sucesso! Formato: ${format}`);

        // Define os headers para visualização inline
        if (format === "pdf") {
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", "inline");
        } else if (format === "xlsx") {
            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            res.setHeader("Content-Disposition", "inline"); // Pode forçar o download dependendo do navegador
        }

        res.send(response.data);

    } catch (error) {
        console.error("Erro ao visualizar o relatório:", error.message);
        res.status(500).json({ error: "Erro ao visualizar o relatório." });
    }
});


module.exports = router;



