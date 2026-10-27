

/*
    SERVER OPERATIONS

    This page is only focused on handling the state of the server.

    It should not do much beyond this.
 */

// Make a config.env file and make the environment variables necessary for the project to work.
// Read the readme.txt
const dotenv = require("dotenv");
const mongoose = require("mongoose");

// Requiring project modules.
const app = require("../backend/app"); 

dotenv.config({path:"../config.env"});

// Using Environment Variables.
// mongo server values. url string and database name.
const DB_URL = process.env.DB_URL;
const DB_NAME = process.env.DB_NAME;
const PORT = process.env.PORT;

mongoose.connect(DB_URL,
    {dbName: DB_NAME})
    .then((connectionObject)=>{
    //console.log(connectionObject);
    console.log("DB Successfully connected. ");
}).catch((error)=>{
    console.log(error);
    console.log("There's an error! ");
});

app.listen(PORT, () => {
    console.log("Server has started. ");
});


