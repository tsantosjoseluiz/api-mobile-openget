const express = require("express");
const axios = require("axios");
const router = express.Router();


router.get("/", async (req, res) => {
    const username = "jasperadmin";
    const password = "jasperadmin";
    const credentials = Buffer.from(`${username}:${password}`).toString("base64");

    try {
        console.log("Iniciando requisição ao JasperReports...");

        const response = await axios.get("https://jasper.openget.com.br/rest_v2/reports/Reports/Rel_0027.pdf", {
            headers: {
                Authorization: `Basic ${credentials}`,
            },
            responseType: "arraybuffer"
        });

        console.log("Relatório recebido com sucesso!");

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "inline; filename=Rel_0027.pdf");
        res.send(response.data);
    } catch (error) {
        console.error("Erro ao obter o relatório:", error.message);
        res.status(500).send("Erro ao obter o relatório");
    }
});



module.exports = router;

