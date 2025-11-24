import mongoose from "mongoose";


const embeddingSchema = new mongoose.Schema(
    {
        documentId : {
            type : mongoose.Schema.Types.ObjectId,
            ref : 'Document'
        },

        chunk : {
            type : String,
            required : true
        },

        embedding : {
            type : [Number],
            required : true
        },

        chunkIndex : {
            type : Number,
            required : true
        }
    }
)

export const Embedding = mongoose.model("Embedding" , embeddingSchema)