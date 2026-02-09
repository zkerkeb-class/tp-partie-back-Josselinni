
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
        const page = parseInt(req.query.page, 10) || 1;
        const limit = 20;
        const skip = (page - 1) * limit;

        // Récupération des Pokémon paginés
        const pokemons = await pokemon.find()
            .sort({ id: 1 })
            .skip(skip)
            .limit(limit);

        // Nombre total de Pokémon
        const total = await pokemon.countDocuments();

        res.json({
            page,
            totalPages: Math.ceil(total / limit),
            count: total,
            results: pokemons
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


app.get('/pokemon/search/:name', async (req, res) => {
    try {
        const nameToSearch = req.params.name;

        // Utilisatoin d'une Regex pour ignorer majuscules/minuscules
        const poke = await pokemon.findOne({ 
            'name.english': { $regex: new RegExp(`^${nameToSearch}$`, 'i') }
        });

        if (!poke) {
            return res.status(404).json({ message: "Pokemon not found" });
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
            return res.status(404).json({ message: "Impossible modification : Pokemon not found" });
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
            return res.status(404).json({ message: "Impossible deletion : Pokemon not found" });
        }
        res.json({ message: "Pokemon deleted successfully!" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

console.log('Server is set up. Ready to start listening on a port.');

const startServer = async () => {
  await connectDB();
  app.listen(3000, () => {
    console.log('Server is running on http://localhost:3000');
  });
};

startServer();

// Récupérer le détail d'un Pokémon par son ID
app.get('/pokemon/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid id' });

        const poke = await pokemon.findOne({ id: id });
        if (!poke) return res.status(404).json({ message: 'Pokemon not found' });

        res.json(poke);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});