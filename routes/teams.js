"use strict";

const express = require("express");
const Team = require("../models/Team");
const router = express.Router();

const maxTeamSize = 6;

router.get("/", async (request, response) => {
   try {
      const teams = await Team.find({});

      let teamsTable = "";
      if (teams.length === 0) {
         teamsTable = "<p>You have not created any teams yet.</p>";
      } else {
         teamsTable += "<table border='1'>";
         teamsTable += "<tr><th>Team</th><th>Trainer</th><th>Pokémon</th><th>Size</th></tr>";
         teams.forEach(team => {
            let sprites = "";
            team.pokemon.forEach(pokemon => {
               sprites += `<img src="${pokemon.sprite}" alt="${pokemon.name}" width="48">`;
            });
            teamsTable += "<tr>";
            teamsTable += `<td><a href="/teams/${team._id}">${team.teamName}</a></td>`;
            teamsTable += `<td>${team.trainerName}</td>`;
            teamsTable += `<td>${sprites}</td>`;
            teamsTable += `<td>${team.pokemon.length} / ${maxTeamSize}</td>`;
            teamsTable += "</tr>";
         });
         teamsTable += "</table>";
      }

      response.render("teams", { teamsTable: teamsTable });
   } catch (e) {
      console.error(e);
      response.send("<h1>Error retrieving the teams</h1>");
   }
});

router.get("/new", (request, response) => {
   response.render("newTeam");
});

router.post("/new", async (request, response) => {
   const { teamName, trainerName } = request.body;

   if (!teamName.trim() || !trainerName.trim()) {
      response.render("message", {
         title: "Invalid team",
         message: "Please provide a team name and a trainer name.",
         links: `<a href="/teams/new">Try again</a>`
      });
      return;
   }

   try {
      const team = await Team.create({
         teamName: teamName.trim(),
         trainerName: trainerName.trim()
      });
      response.redirect(`/teams/${team._id}`);
   } catch (e) {
      console.error(e);
      response.send("<h1>Error creating the team</h1>");
   }
});

router.post("/addPokemon", async (request, response) => {
   const { teamId, pokemonId, name, sprite, types } = request.body;

   try {
      const found = await Team.find({ _id: teamId });
      const team = found[0];
      if (!team) {
         response.status(404).render("message", {
            title: "Team not found",
            message: "That team no longer exists.",
            links: `<a href="/teams">My Teams</a>`
         });
         return;
      }

      const alreadyAdded = team.pokemon.find(pokemon => pokemon.pokemonId === Number(pokemonId));

      let message = "";
      if (alreadyAdded) {
         message = `${name} is already on ${team.teamName}.`;
      } else if (team.pokemon.length >= maxTeamSize) {
         message = `${team.teamName} already has ${maxTeamSize} Pokémon. Remove one first.`;
      } else {
         team.pokemon.push({
            pokemonId: Number(pokemonId),
            name: name,
            sprite: sprite,
            types: types.split(",")
         });
         await team.save();
         message = `${name} was added to ${team.teamName}.`;
      }

      response.render("message", {
         title: "Add Pokémon",
         message: message,
         links: `<a href="/teams/${team._id}">View ${team.teamName}</a> | <a href="/pokemon">Search for more Pokémon</a>`
      });
   } catch (e) {
      console.error(e);
      response.send("<h1>Error adding the Pokémon</h1>");
   }
});

router.get("/:id", async (request, response) => {
   try {
      const found = await Team.find({ _id: request.params.id });
      const team = found[0];
      if (!team) {
         response.status(404).render("message", {
            title: "Team not found",
            message: "That team does not exist.",
            links: `<a href="/teams">My Teams</a>`
         });
         return;
      }

      let teamTable = "";
      const typeCounts = {};
      if (team.pokemon.length === 0) {
         teamTable = "<p>This team has no Pokémon yet.</p>";
      } else {
         teamTable += "<table border='1'>";
         teamTable += "<tr><th>Pokémon</th><th>Name</th><th>Number</th><th>Types</th><th>Remove</th></tr>";
         team.pokemon.forEach(pokemon => {
            pokemon.types.forEach(type => {
               if (typeCounts[type]) {
                  typeCounts[type]++;
               } else {
                  typeCounts[type] = 1;
               }
            });

            teamTable += "<tr>";
            teamTable += `<td><img src="${pokemon.sprite}" alt="${pokemon.name}" width="72"></td>`;
            teamTable += `<td><a href="/pokemon/${pokemon.name}">${pokemon.name}</a></td>`;
            teamTable += `<td>${pokemon.pokemonId}</td>`;
            teamTable += `<td>${pokemon.types.join(", ")}</td>`;
            teamTable += "<td>";
            teamTable += `<form action="/teams/${team._id}/remove" method="post">`;
            teamTable += `<input type="hidden" name="pokemonId" value="${pokemon.pokemonId}">`;
            teamTable += `<input type="submit" value="Remove">`;
            teamTable += "</form>";
            teamTable += "</td>";
            teamTable += "</tr>";
         });
         teamTable += "</table>";
      }

      let typeSummary = "";
      for (const type in typeCounts) {
         typeSummary += `<li>${type}: ${typeCounts[type]}</li>`;
      }
      if (typeSummary === "") {
         typeSummary = "<li>None yet</li>";
      }

      const variables = {
         id: team._id,
         teamName: team.teamName,
         trainerName: team.trainerName,
         size: team.pokemon.length,
         maxTeamSize: maxTeamSize,
         teamTable: teamTable,
         typeSummary: typeSummary
      };
      response.render("team", variables);
   } catch (e) {
      console.error(e);
      response.status(404).render("message", {
         title: "Team not found",
         message: "That team does not exist.",
         links: `<a href="/teams">My Teams</a>`
      });
   }
});

router.post("/:id/remove", async (request, response) => {
   try {
      const found = await Team.find({ _id: request.params.id });
      const team = found[0];
      const kept = [];
      team.pokemon.forEach(pokemon => {
         if (pokemon.pokemonId !== Number(request.body.pokemonId)) {
            kept.push(pokemon);
         }
      });
      team.pokemon = kept;
      await team.save();
      response.redirect(`/teams/${team._id}`);
   } catch (e) {
      console.error(e);
      response.send("<h1>Error removing the Pokémon</h1>");
   }
});

router.post("/:id/delete", async (request, response) => {
   try {
      const found = await Team.find({ _id: request.params.id });
      const team = found[0];
      await Team.deleteMany({ _id: request.params.id });
      response.render("message", {
         title: "Team Deleted",
         message: `${team.teamName} was deleted.`,
         links: `<a href="/teams">My Teams</a>`
      });
   } catch (e) {
      console.error(e);
      response.send("<h1>Error deleting the team</h1>");
   }
});

module.exports = router;
