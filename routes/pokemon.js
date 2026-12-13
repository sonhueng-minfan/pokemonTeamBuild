"use strict";

const express = require("express");
const Team = require("../models/Team");
const router = express.Router();

const apiBase = "https://pokeapi.co/api/v2";

router.get("/", (request, response) => {
   response.render("search");
});

router.get("/search", (request, response) => {
   if (!request.query.name || !request.query.name.trim()) {
      response.redirect("/pokemon");
      return;
   }

   const name = request.query.name.trim().toLowerCase().split(" ").join("-");
   response.redirect(`/pokemon/${name}`);
});

router.get("/:name", async (request, response) => {
   try {
      const apiResponse = await fetch(`${apiBase}/pokemon/${request.params.name}`);
      if (!apiResponse.ok) {
         response.status(404).render("message", {
            title: "Pokémon not found",
            message: `No Pokémon named "${request.params.name}" was found. Check the spelling or try a number (e.g., 25).`,
            links: `<a href="/pokemon">Search again</a>`
         });
         return;
      }
      const data = await apiResponse.json();

      let image = data.sprites.front_default;
      if (data.sprites.other && data.sprites.other["official-artwork"].front_default) {
         image = data.sprites.other["official-artwork"].front_default;
      }

      const types = [];
      data.types.forEach(entry => {
         types.push(entry.type.name);
      });

      let abilities = "";
      data.abilities.forEach(entry => {
         abilities += `<li>${entry.ability.name}</li>`;
      });

      let statsTable = "<table border='1'>";
      statsTable += "<tr><th>Stat</th><th>Base Value</th></tr>";
      let total = 0;
      data.stats.forEach(entry => {
         total += entry.base_stat;
         statsTable += `<tr><td>${entry.stat.name}</td><td>${entry.base_stat}</td></tr>`;
      });
      statsTable += `<tr><td><strong>total</strong></td><td><strong>${total}</strong></td></tr>`;
      statsTable += "</table>";

      const myTeams = await Team.find({});
      let addForm = "";
      if (myTeams.length === 0) {
         addForm = `You need a team first. <a href="/teams/new">Create a team</a>`;
      } else {
         let teamOptions = "";
         myTeams.forEach(team => {
            teamOptions += `<option value="${team._id}">${team.teamName} (${team.pokemon.length} / 6)</option>`;
         });
         addForm += `<form action="/teams/addPokemon" method="post">`;
         addForm += `<input type="hidden" name="pokemonId" value="${data.id}">`;
         addForm += `<input type="hidden" name="name" value="${data.name}">`;
         addForm += `<input type="hidden" name="sprite" value="${data.sprites.front_default}">`;
         addForm += `<input type="hidden" name="types" value="${types.join(",")}">`;
         addForm += `<label for="teamId">Team: </label>`;
         addForm += `<select id="teamId" name="teamId">${teamOptions}</select> `;
         addForm += `<input type="submit" value="Add to Team">`;
         addForm += "</form>";
      }

      const variables = {
         id: data.id,
         name: data.name,
         image: image,
         types: types.join(", "),
         height: data.height / 10,
         weight: data.weight / 10,
         abilities: abilities,
         statsTable: statsTable,
         addForm: addForm
      };
      response.render("pokemon", variables);
   } catch (e) {
      console.error(e);
      response.render("message", {
         title: "Something went wrong",
         message: "Could not get information from PokéAPI. Please try again.",
         links: `<a href="/pokemon">Search again</a>`
      });
   }
});

module.exports = router;
