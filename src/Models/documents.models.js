import mongoose from "mongoose";

const documnetSchema = new mongoose.Schema(
    {
        title : {
            required : true,
            type : String,
            unique : true
        },

        fileUrl : {
            type : String,
            required : true
        },

        uplodedBy : {
            type : mongoose.Schema.Types.ObjectId,
            ref : "User"
        },

        uplodedAt : {
            type : Date,
            default : Date.now       
         }
    }
)

export const Document = mongoose.model("Document" , documnetSchema)