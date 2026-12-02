import * as THREE from 'three';

export const ghostPrompts = [
    {
        id: 'sticky',
        name: 'Inspeccionar',
        isGhost: true,

        position: new THREE.Vector3(
            -10.956,
            0.295,
            17.53
        ),

        interactionRadius: 1.5,

        dialogues: [
            {
                speaker: 'PLAYER',
                text: 'Parece pegajoso... Y huele un poco mal.'
            }
        ],

        canInteract(player) {
            return this.position.distanceTo(player.getPosition())
                <= this.interactionRadius;
        },

        distanceTo(player) {
            return this.position.distanceTo(player.getPosition());
        },

        load() {
            return Promise.resolve();
        }
    },

    {
        id: 'casino_exit',
        name: 'Puerta del casino',
        isGhost: true,
        type: 'casinoExit',

        position: new THREE.Vector3(
            10.743,
            0.295,
            0.506
        ),

        interactionRadius: 1.5,

        canInteract(player) {
            const playerPosition = player.getPosition();

            const dx = playerPosition.x - this.position.x;
            const dz = playerPosition.z - this.position.z;

            return Math.sqrt(dx * dx + dz * dz)
                <= this.interactionRadius;
        },

        distanceTo(player) {
            const playerPosition = player.getPosition();

            const dx = playerPosition.x - this.position.x;
            const dz = playerPosition.z - this.position.z;

            return Math.sqrt(dx * dx + dz * dz);
        },

        load() {
            return Promise.resolve();
        }
    }
];