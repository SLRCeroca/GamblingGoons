export const habitualNPCs = [
    {
        id: 'Hakari',
        name: 'Restless Gambler',
        modelPath: '/models/Personajes/hakari.glb',
        interactionRadius: 1.5,
        position: { x: -10, z: 15.5 },
        lookAt: {
            x: -11.607,
            z: 15.414
        },
        rotationOffset: 0,
        dialogues: [
            {
                speaker: 'Restless Gambler',
                text: "AIN'T NOBODY TAKING MY SPOT"
            }
        ]
    },
    {
        id: 'Luigi',
        name: 'Luigi',
        modelPath: '/models/Personajes/Croupier(Luigi).glb',
        interactionRadius: 5,
        position: { x: -9.442, z: -0.629},
        lookAt: { x: -1, z: 0.630 },
        rotationOffset: 0,
        dialogues:[
            {
                speaker: 'Luigi',
                text: "Muy buenas, paisanos! Que bueno volver a veros por aqui."
            },
            {
                speaker: 'Luigi',
                text: "Espero que tengais la cartera preparada para vuestro gran amigo Luigi."
            },
            {
                speaker: 'Luigi',
                text: "El bar esta cerrado, pero espero que sepais que seriais los primeros en probar mi nuevo cóctel: El Champiñon Verde."
            },
            {
                speaker: 'Luigi',
                text: "Bueno, igualmente mucha suerte en las mesas!"
            }

        ]
    },
    {
        id: 'Dice',
        name: 'Emperor Dice',
        modelPath: '/models/Personajes/EmperorDice.glb',
        interactionRadius: 1.5,
        position: { x: -11.2, z: -12.6 },
        lookAt: { x: 0, z: 0 },
        rotationOffset: Math.PI /4,
        dialogues: [
            {
                speaker: 'Emperor Dice',
                text: "YO SOY EMPEROR DICE!"
            },
            {
                speaker: 'Emperor Dice',
                text: "Que? 'King Dice'? No, no, no. Ese es mi hermano, yo trabajo en D.Evil Casino y el trabaja en Devil Casino."
            },
            {
                speaker: 'Emperor Dice',
                text: "Porfavor, no nos confundas."
            }
        ]
    },
    {
        id: 'Gyro',
        name: 'Gyro Zeppeli',
        modelPath: '/models/Personajes/gyro.glb',
        interactionRadius: 1.5,
        position: { x: 5.7, z: 5.9 },
        lookAt: { x: 4.731, y: 0.295, z: 7.988 },
        rotationOffset: 0,
        dialogues: [
            {
                speaker: 'Gyro Zeppeli',
                text: "Asi que esto es lo que la gente llama 'ludopatia', eh?"
            },
            {
                speaker: 'Gyro Zeppeli',
                text: "Cuando gane la Steel Ball Run... Puede que me gaste el dinero en este casino."
            },
        ]
    }
];

export const randomNPCs = [
    {
        id: 'Goonster',
        name: 'W.D GOONSTER',
        modelPath: '/models/Personajes/gasterfromdeltarune.glb',
        interactionRadius: 1.5,
        spawnChance: 100,

        spawnOptions: [
            {
                position: { x: -6.3, z: 4.4 },
                lookAt: { x: -6.2, z: 4.4 }
            },
            {
                position: { x: -11.5, z: 6.9 },
                lookAt: { x: -10.5, z: 7.9 }
            },
            {
                position: { x: -6.496, z: -7.755 },
                lookAt: { x: 6.496, z: -7.755 }
            },
            {
            position: { x: 0, z: 17 },
            lookAt: { x: 0, z: 0 }
            }
        ],

        rotationOffset: 0,
        dialogues: [
            {
                speaker: 'W.D GOONSTER',
                text: ' GOON. GOONING. YET GOONER.'
            },
            {
                speaker: 'W.D GOONSTER',
                text: 'THE GOONER KEEPS GAMBLING. THE GAMBLING KEEPS GOONING.'
            },
            {
                speaker: 'W.D GOONSTER',
                text: 'LUCK READINGS NEGATIVE. THIS NEXT ROLL WILL BE...'
            },
            {
                speaker: 'W.D GOONSTER',
                text: 'VERY. VERY. UNLUCKY... WHAT DO YOU TWO THINK?'
            },
            {
                speaker: 'W.D GOONSTER',
                text: '❄︎☟︎✋︎💧︎ 🕈︎✌︎💧︎ ⚐︎🕆︎☼︎ ☝︎✌︎💣︎👌︎☹︎✋︎☠︎☝︎ ☝︎⚐︎⚐︎☠︎💧︎🖳︎ 👍︎✌︎💧︎✋︎☠︎⚐︎ ☠︎✋︎☝︎☟︎❄︎✏︎✏︎✏︎.'
            }
        ]
    }
];
