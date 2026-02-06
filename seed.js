import mongoose from 'mongoose';
import pokemon from './schema/pokemon.js';
import fs from 'fs';

// On lit ton fichier JSON
const pokemons = JSON.parse(fs.readFileSync('./pokemon.json', 'utf-8'));

const seedDB = async () => {
    try {
        await mongoose.connect("mongodb://localhost:27017/pokemon-db");
        console.log("Connecté à MongoDB...");

        // On vide la collection avant de la remplir pour éviter les doublons
        await pokemon.deleteMany({});
        
        // On insère tout
        await pokemon.insertMany(pokemons);
        console.log("Base de données peuplée avec succès !");
        
        mongoose.connection.close();
    } catch (error) {
        console.error("Erreur:", error);
    }
};

seedDB();