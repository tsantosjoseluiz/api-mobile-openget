const crypto = require("crypto");
require("dotenv").config(); // Carrega variáveis do .env

const algorithm = "aes-256-cbc";
const secretKey = Buffer.from(process.env.SECRET_KEY, "hex"); // Chave de 32 bytes vinda do .env

// Criptografar a senha
const encryptPassword = (password) => {
    const iv = crypto.randomBytes(16); // IV único para cada senha
    const cipher = crypto.createCipheriv(algorithm, secretKey, iv);
    let encrypted = cipher.update(password, "utf-8", "hex");
    encrypted += cipher.final("hex");
    return `${iv.toString("hex")}:${encrypted}`; // Retorna IV + Senha Criptografada
};

// Descriptografar a senha
const decryptPassword = (encryptedPassword) => {
    try {
        const [ivHex, encryptedText] = encryptedPassword.split(":");
        if (!ivHex || !encryptedText) {
            throw new Error("Formato inválido de senha criptografada");
        }

        const decipher = crypto.createDecipheriv(algorithm, secretKey, Buffer.from(ivHex, "hex"));
        let decrypted = decipher.update(encryptedText, "hex", "utf-8");
        decrypted += decipher.final("utf-8");
        return decrypted;
    } catch (error) {
        console.error("Erro ao descriptografar a senha:", error.message);
        return "Erro ao descriptografar"; // Para evitar falha na API
    }
};

module.exports = { encryptPassword, decryptPassword };


