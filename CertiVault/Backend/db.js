const mongoose = require("mongoose");

mongoose.connect("mongodb://localhost:27017/CVS").then(() => {
    console.log("Database Connected");
}).catch((e) => {
    console.log(e);
});