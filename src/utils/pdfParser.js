// import fs from "fs";
// import { createRequire } from "module";
// const require = createRequire(import.meta.url);

// const pdfParse = require("pdf-parse");

// export const extractTextFromFile = async (filePath) => {
//     const buffer = fs.readFileSync(filePath);

//     const result = await pdfParse(buffer);

//     // Ensure clean output
//     return result.text?.replace(/\s+/g, " ").trim() || "";
// };

import {PDFParse} from "pdf-parse";

export const extractTextFromFile = async (filePath) => {
    const parser = new PDFParse({url : filePath})

    const result = await parser.getText()

    return result.text?.replace(/\s+/g, " ").trim() || "";
}
