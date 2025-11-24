import multer from "multer"

const storage = multer.diskStorage({
    destination : function(req,res,cb){
        cb(null , './public')
    },
    filename : function(req,file,cb){
        cb(null,file.originalname)
    }
})

// const fileFilter =  (req,res,cb) => {
//     if(file.mimetype === 'application/pdf'){
//         cb(null , true)
//     }
//     else{
//         cb(new Error("Only pdf file are allowed") , false)
//     }
// }

export const upload = multer(
    {
        storage,
        // fileFilter
    }
)