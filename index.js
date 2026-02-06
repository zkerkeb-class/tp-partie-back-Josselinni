
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB } from './connect.js';
import pokemon from './schema/pokemon.js';

const app = express();

app.use(cors());             // Autorise le Frontend à se connecter
app.use(express.json());     // Permet de lire le body des requêtes POST/PUT

app.use('/assets', express.static('assets'));

connectDB();

app.get('/pokemon', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1; // Page 1 par défaut
        const limit = 20; 
        const skip = (page - 1) * limit; // Calcul de combien on en saute

        // On récupère les Pokémon et le nombre total (pour savoir combien de pages il y a)
        const pokemon = await pokemon.find()
            .sort({ id: 1 })
            .skip(skip)
            .limit(limit);
        
        const total = await pokemon.countDocuments();

        res.json({
            page: page,
            totalPages: Math.ceil(total / limit),
            count: total,
            results: pokemon
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.get('/pokemon/search/:name', async (req, res) => {
    try {
        const nameToSearch = req.params.name;

        // On utilise une Regex pour ignorer majuscules/minuscules (ex: bulbasaur marchera pour Bulbasaur)
        const poke = await pokemon.findOne({ 
            'name.english': { $regex: new RegExp(`^${nameToSearch}$`, 'i') } 
        });

        if (!poke) {
            return res.status(404).json({ message: "Pokémon non trouvé" });
        }
        res.json(poke);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.post('/pokemon', async (req, res) => {
    try {
        // On doit calculer le prochain ID disponible
        // On prend le dernier Pokémon par ID décroissant
        const lastPokemon = await pokemon.findOne().sort({ id: -1 });
        const newId = lastPokemon ? lastPokemon.id + 1 : 1;

        const newPokemon = new pokemon({
            id: newId,
            ...req.body // On récupère les infos envoyées (name, type, base...)
        });

        const savedPokemon = await newPokemon.save();
        res.status(201).json(savedPokemon); // 201 = Créé avec succès
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

app.put('/pokemon/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);

        const updatedPokemon = await pokemon.findOneAndUpdate(
            { id: id }, 
            req.body, 
            { new: true } 
        );

        if (!updatedPokemon) {
            return res.status(404).json({ message: "Impossible de modifier : Pokémon introuvable" });
        }
        res.json(updatedPokemon);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

app.delete('/pokemon/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const result = await pokemon.findOneAndDelete({ id: id });

        if (!result) {
            return res.status(404).json({ message: "Impossible de supprimer : Pokémon introuvable" });
        }
        res.json({ message: "Pokémon supprimé avec succès !" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

console.log('Server is set up. Ready to start listening on a port.');

app.listen(3000, () => {
  console.log('Server is running on http://localhost:3000');
});