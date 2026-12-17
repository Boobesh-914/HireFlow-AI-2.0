
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const WordExtractor = require("word-extractor");
const fs = require("fs");
const path = require("path");
const os = require("os");

require("dotenv").config();

const employeeRoutes = require("./routes/employeeRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "8mb" }));

// Home API
app.get("/", (req, res) => {
  res.send("HireFlow AI Backend is running!");
});

// Health Check API
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    database:
      mongoose.connection.readyState === 1
        ? "Connected"
        : "Disconnected",
    message: "HireFlow AI API is working!"
  });
});
// Authentication APIs
app.use("/api/auth", authRoutes);
// Employee APIs
app.use("/api/employees", employeeRoutes);

// Resume Extraction API
app.post("/api/resume/extract", async (req, res) => {
  let tempFilePath;

  try {
    const { fileName, mimeType, data } = req.body;

    if (!fileName || !data) {
      return res.status(400).json({
        success: false,
        message: "Resume fileName and Base64 data are required."
      });
    }

    const base64 = data.replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(base64, "base64");

    if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: "Resume must be non-empty and no larger than 5 MB."
      });
    }

    const extension = path.extname(fileName).toLowerCase();
    let extractedText = "";

    if (extension === ".pdf") {
      const result = await pdfParse(buffer);
      extractedText = result.text;
    } else if (extension === ".docx") {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (extension === ".doc") {
      const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), "hireflow-")
      );

      tempFilePath = path.join(tempDir, "resume.doc");
      fs.writeFileSync(tempFilePath, buffer);

      const extractor = new WordExtractor();
      const document = await extractor.extract(tempFilePath);
      extractedText = document.getBody();
    } else if (extension === ".txt") {
      extractedText = buffer.toString("utf8");
    } else {
      return res.status(400).json({
        success: false,
        message: "Supported formats: PDF, DOC, DOCX and TXT."
      });
    }

    if (!extractedText.trim()) {
      return res.status(422).json({
        success: false,
        message: "No readable text found in the resume."
      });
    }

    return res.json({
      success: true,
      fileName,
      mimeType,
      extractedText
    });

  } catch (error) {
    console.error("Resume extraction error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Resume extraction failed."
    });

  } finally {
    if (tempFilePath) {
      fs.rmSync(path.dirname(tempFilePath), {
        recursive: true,
        force: true
      });
    }
  }
});

// Start Server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
      console.log(
        `HireFlow AI Backend running on http://localhost:${PORT}`
      );
    });

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

startServer();
