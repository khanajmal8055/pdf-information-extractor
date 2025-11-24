import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Document } from "../Models/documents.models.js";
import { Embedding } from "../Models/embedding.models.js";
import { extractTextFromFile } from "../utils/pdfParser.js";
import { chunkText } from "../utils/chunker.js";
import openai from '../utils/openaiClient.js'
import { model } from "mongoose";
import { Stream } from "openai/streaming";
import  ollama  from "ollama";
import mongoose from "mongoose";

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-3-small'


const uploadFile = asyncHandler(async (req, res) => {

    if (!req.file) {
        throw new ApiError(400, "File not uploaded");
    }

    const title = req.file.originalname;
    const fileUrl = req.file.path;

    // 1️⃣ Save document entry
    const document = await Document.create({
        title,
        fileUrl,
        userId: req.body.userId || null
    });

    // 2️⃣ Extract text from file
    const rawText = await extractTextFromFile(fileUrl);

    if (!rawText || rawText.trim().length === 0) {
        throw new ApiError(400, "No readable text found in the file");
    }

    // 3️⃣ Clean text
    const cleanedText = rawText.replace(/\s+/g, " ").trim();

    // 4️⃣ Chunking
    const chunks = chunkText(cleanedText, 1000, 200);

    if (!chunks.length) {
        throw new ApiError(400, "File produced no valid chunks");
    }

    const BATCH_SIZE = 10;

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {

        const batch = chunks.slice(i, i + BATCH_SIZE);

        // Extract pure chunk text
        const inputs = batch
            .map(b => b.chunk?.trim())
            .filter(c => c && c.length > 50); // skip empty/small chunks

        // 5️⃣ Generate embeddings one-by-one (Ollama does not support batching)
        const embeddings = [];
        for (let input of inputs) {
            try {
                const resEmb = await ollama.embeddings({
                    model: "nomic-embed-text",
                    prompt: input
                });

                embeddings.push(resEmb.embedding);
            } catch (e) {
                console.log("Embedding failed for chunk:", input.slice(0, 80));
                embeddings.push(null);
            }
        }

        // 6️⃣ Prepare documents for DB
        const docsToInsert = inputs.map((input, idx) => ({
            documentId: document._id,
            chunk: input,
            embedding: embeddings[idx],
            chunkIndex: i + idx
        }));

        await Embedding.insertMany(docsToInsert);
    }

    return res.json(
        new ApiResponse(
            200,
            { documentId: document._id, chunksCount: chunks.length },
            "Document uploaded & processed successfully"
        )
    );
});



const askQuestion = asyncHandler(async (req, res) => {
    const { question, documentId, topK = 5 } = req.body;

    if (!question) {
        throw new ApiError(400, "Question is required");
    }

    // 1️⃣ Generate embedding for question
    const qEmb = await ollama.embeddings({
        model: "nomic-embed-text",
        prompt: question
    });

    if (!qEmb || !qEmb.embedding) {
        throw new ApiError(500, "Failed to generate embedding");
    }

    const questionEmbedding = qEmb.embedding;

    const chunks = await Embedding.find({}).lean();
    console.log(chunks.map(c => c.embedding.length));

    // 2️⃣ Fetch relevant document chunks
    const searchFilter = documentId
        ? { documentId: new mongoose.Types.ObjectId(documentId) }
        : {};

    // 3️⃣ Semantic filtering: fetch all embeddings of that document
    const allChunks = await Embedding.find(searchFilter)
        .select("chunk embedding chunkIndex")
        .lean();

    if (!allChunks.length) {
        throw new ApiError(404, "No document chunks found");
    }

    // 4️⃣ Compute cosine similarity manually
    const cosineSim = (a, b) => {
        const dot = a.reduce((sum, v, i) => sum + v * b[i], 0);
        const magA = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
        const magB = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
        return dot / (magA * magB);
    };

    const ranked = allChunks
        .map(c => ({
            ...c,
            score: cosineSim(questionEmbedding, c.embedding)
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

    // 5️⃣ Build context
    const context = ranked
        .map(r => `Chunk ${r.chunkIndex}: \n${r.chunk}`)
        .join("\n\n---\n\n");

    
    

    // 6️⃣ Build chat prompt for Gemma-2 model
    const prompt = `
    You are an AI assistant. Use ONLY the given context to answer the question.
    If the answer is not present in the context, reply: "I don't know".

    === DOCUMENT CONTEXT ===
    ${context}

    === QUESTION ===
    ${question}
`;
    
        console.log(context);
        console.log(question);
        
    // 7️⃣ Call Gemma-2 as chat model
    const response = await fetch("http://localhost:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: "gemma:2b",
            messages: [{ role: "user", content: prompt }],
            stream: false
        })
    });

    const data = await response.json();
    console.log(data);
    
    const answer = data.message?.content;

    if (!answer) {
        throw new ApiError(500, "Chat model could not generate answer");
    }

    return res.json(
        new ApiResponse(200, { answer, sources: ranked }, "Answer delivered successfully")
    );
});


export {uploadFile , askQuestion}