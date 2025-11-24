import mongoose from "mongoose";

import  {DB_NAME}  from "../constant.js";

const databaseConnection = async() => {
    try {
      const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
      console.log(`Mongo DB connected successfully || DB Host ${connectionInstance.connection.host}`);
        
    } catch (error) {
        console.log(`Mongo DB connectivity error :` , error);
        process.exit(1);
        
    }
}

export default databaseConnection;