import express from "express";
import cors from "cors"
import multer from "multer"
import cookieParser from "cookie-parser";

const app = express()

app.use(cors(
    {
        origin : process.env.CROSS_ORIGIN,
        credentials : true
    }
))


app.use(express.json())
app.use(express.urlencoded({extended:true }))
app.use(express.static('public'))
app.use(cookieParser())

import userRouter from "./Routes/user.routes.js"
import documentRouter from "./Routes/documents.routes.js"

app.use('/api/v1/users' , userRouter)
app.use('/api/v1/documents' , documentRouter)


export {app}