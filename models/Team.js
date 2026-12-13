const mongoose = require("mongoose");

const teamsSchema = new mongoose.Schema({
   teamName: {
      type: String,
      required: true
   },
   trainerName: {
      type: String,
      required: true
   },
   pokemon: {
      type: Array,
      default: []
   },
   created: {
      type: Date,
      default: () => Date.now(),
      immutable: true
   }
});

const Team = mongoose.model("Team", teamsSchema);
module.exports = Team;
