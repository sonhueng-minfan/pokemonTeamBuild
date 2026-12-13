"use strict";

const path = require("path");
require("dotenv").config({
   path: path.resolve(__dirname, "credentialsDontPost/.env"),
});
const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const pokemon = require("./routes/pokemon");
const teams = require("./routes/teams");
const app = express();
const portNumber = process.env.PORT || 5001;

app.set("view engine", "ejs");
app.set("views", path.resolve(__dirname, "templates"));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static(path.resolve(__dirname, "cssFile")));

app.use("/pokemon", pokemon);
app.use("/teams", teams);

app.get("/", (request, response) => {
   response.render("index");
});

(async () => {
   try {
      await mongoose.connect(process.env.MONGO_CONNECTION_STRING);
      app.listen(portNumber);
      console.log(`Web server started and running at http://localhost:${portNumber}`);
   } catch (err) {
      console.error(err);
   }
})();
