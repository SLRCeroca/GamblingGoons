// src/players/SecretSkins.js

export const SECRET_SKINS = {
    GOON1: '/models/Personajes/Rojo.glb',
    GOON2: '/models/Personajes/Negro.glb',
    DICE: '/models/Personajes/EmperorDice.glb',
    GAMBLER: '/models/Personajes/hakari.glb',
    PLACEHOLDER: '/models/Personajes/pjBASE.glb',
    OHYEAH: '/models/Personajes/Croupier(Luigi).glb',
    BOSSMAN: '/models/Personajes/Capo.glb',
    SPIN: '/models/Personajes/gyro.glb'
};

// Nombres que aparecerán durante las interacciones.
export const SECRET_SKIN_NAMES = {
    GOON1: 'Rojo',
    GOON2: 'Negro',
    DICE: 'Emperor',
    GAMBLER: 'Hakari',
    PLACEHOLDER: 'Placeholder',
    OHYEAH: 'Luigi',
    BOSSMAN: 'El Capo',
    SPIN: 'Gyro Zeppeli'
};

export function getSecretSkin(name) {
    const normalizedName = name.trim().toUpperCase();
    return SECRET_SKINS[normalizedName] ?? null;
}

export function getSecretSkinName(name) {
    const normalizedName = name.trim().toUpperCase();
    return SECRET_SKIN_NAMES[normalizedName] ?? name;
}