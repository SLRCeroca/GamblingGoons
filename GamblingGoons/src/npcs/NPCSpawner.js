
import { NPC } from './NPC.js';
import { habitualNPCs, randomNPCs } from './NPCData.js';

export class NPCSpawner {
    constructor(npcManager) {
        this.npcManager = npcManager;

        this.spawnPositions = [
            { x: 0, z: -2 },
            { x: 5, z: -3 },
            { x: -5, z: -3 },
            { x: 5, z: 4 },
            { x: -5, z: 4 },
            { x: 0, z: 6 },
            { x: 8, z: 0 },
            { x: -8, z: 0 }
        ];

        this.spawnedNPCs = [];
    }

    async spawnDay(day) {
        // Retirar únicamente los NPCs generados por este spawner.
        for (const npc of this.spawnedNPCs) {
            npc.model?.parent?.remove(npc.model);
        }

        const previousNPCs = new Set(this.spawnedNPCs);

        this.npcManager.npcs = this.npcManager.npcs.filter(
            npc => !previousNPCs.has(npc)
        );

        this.spawnedNPCs = [];

        // Los habituales conservan sus posiciones predeterminadas.
        const selectedNPCs = habitualNPCs.map(data => ({
            ...data,
            position: { ...data.position },
            lookAt: data.lookAt ? { ...data.lookAt } : null
        }));

        const occupiedPositions = [
            ...selectedNPCs.map(npc => npc.position)
        ];

        const isPositionOccupied = position => {
            return occupiedPositions.some(occupied =>
                occupied.x === position.x &&
                occupied.z === position.z
            );
        };

        const availablePositions = [...this.spawnPositions]
            .sort(() => Math.random() - 0.5);

        // Intentar generar un NPC aleatorio en una posición disponible.
        const trySpawnRandomNPC = data => {
            let position;
            let lookAt = data.lookAt
                ? { ...data.lookAt }
                : null;

            // NPC con posición fija.
            if (data.position) {
                if (isPositionOccupied(data.position)) return false;

                position = { ...data.position };
            }

            // NPC con posiciones personalizadas.
            else if (data.spawnOptions?.length) {
                const availableOptions = data.spawnOptions.filter(
                    option => !isPositionOccupied(option.position)
                );

                if (availableOptions.length === 0) return false;

                const selectedOption = availableOptions[
                    Math.floor(Math.random() * availableOptions.length)
                ];

                position = { ...selectedOption.position };

                lookAt = selectedOption.lookAt
                    ? { ...selectedOption.lookAt }
                    : null;
            }

            // NPC con posiciones generales.
            else {
                const availableIndex = availablePositions.findIndex(
                    pos => !isPositionOccupied(pos)
                );

                if (availableIndex === -1) return false;

                position = {
                    ...availablePositions.splice(availableIndex, 1)[0]
                };
            }

            occupiedPositions.push({ ...position });

            selectedNPCs.push({
                ...data,
                position,
                lookAt
            });

            return true;
        };

        // Comprobar qué NPCs aleatorios cumplen su probabilidad.
        const eligibleNPCs = randomNPCs.filter(
            data => Math.random() < data.spawnChance
        );

        // Generar todos los NPCs elegibles.
        // Cada entrada de randomNPCs solo se procesa una vez.
        for (const data of eligibleNPCs) {
            trySpawnRandomNPC(data);
        }

        // Crear y registrar los NPCs del nuevo día.
        selectedNPCs.forEach(data => {
            const npc = new NPC(data);

            this.npcManager.addNPC(npc);
            this.spawnedNPCs.push(npc);
        });

        await this.npcManager.load();

        console.log(
            `NPCs generados para el día ${day}:`,
            this.spawnedNPCs.map(npc => npc.name)
        );

        console.log(
            '[NPCManager] NPCs físicos:',
            this.npcManager.npcs.length,
            '| Fantasmas:',
            this.npcManager.ghosts.length
        );
    }
}
