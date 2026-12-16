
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
        position: { x: -9.442, z: -0.629 },
        lookAt: { x: -1, z: 0.630 },
        rotationOffset: 0,
        dialogues: [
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
        ],
        dialogueOptions: [
            {
                text: '¿Qué lleva el Champiñón Verde?',
                response: [
                    {
                        speaker: 'Luigi',
                        text: '¡Ah, mi especialidad! Es una receta que llevo mucho tiempo perfeccionando.'
                    },
                    {
                        speaker: 'Luigi',
                        text: 'Tiene un toque de champiñón, un poco de lima y un ingrediente secreto.'
                    },
                    {
                        speaker: 'Luigi',
                        text: '¡Pero no pienso revelar mis secretos tan fácilmente!'
                    }
                ]
            },
            {
                text: '¿Eres el dueño de este casino?',
                response: [
                    {
                        speaker: 'Luigi',
                        text: '¡Ja, ja! No exactamente, paisano.'
                    },
                    {
                        speaker: 'Luigi',
                        text: 'Digamos que tengo mis contactos por aquí y que conozco bastante bien este lugar.'
                    }
                ]
            },
            {
                text: '¿Qué opinas de los jugadores de aquí?',
                response: [
                    {
                        speaker: 'Luigi',
                        text: '¡Hay de todo! Algunos vienen a divertirse y otros creen que pueden vencer a la suerte.'
                    },
                    {
                        speaker: 'Luigi',
                        text: 'Aunque, entre nosotros, la casa siempre tiene algún as bajo la manga.'
                    }
                ]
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
        rotationOffset: Math.PI / 4,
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
            }
        ]
    },
    {
        id: 'Husk',
        name: 'Husk',
        modelPath: '/models/Personajes/husk.glb',
        interactionRadius: 1.5,
        position: {
            x: -1.174,
            y: 0.295,
            z: 7.786
        },
        lookAt: {
            x: -1.4,
            z: 9.2
        },
        rotationOffset: 0,
        dialogues: [
            {
                speaker: 'Husk',
                text: 'No te hace falta el amor cuando viene en botella.'
            }
        ]
    }
];

export const randomNPCs = [
    {
        id: 'Goonster',
        name: 'W.D GOONSTER',
        modelPath: '/models/Personajes/gasterfromdeltarune.glb',
        interactionRadius: 1.5,
        spawnChance: 0.15,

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
                text: '❄︎☟︎✋︎💧︎ 🕈︎✌︎💧︎ ⚐︎🕆︎☼︎ ☝︎✌︎💣︎👌︎☹︎✋︎☠︎☝︎ ☝︎⚐︎⚐︎☠︎💧︎🖳︎ 👍︎✌︎💣︎👌︎✋︎☠︎⚐︎ ☠︎✋︎☝︎☟︎❄︎✏︎✏︎✏︎.'
            }
        ],
        dialogueOptions: [
            {
                text: 'Khe?',
                response: [
                    {
                        speaker: 'W.D GOONSTER',
                        text: 'Juega mi deltarune'
                    }
                ]
            }
        ]
    },
    {
        id: 'Unscrew',
        name: 'Withered Bonnie',
        modelPath: '/models/Personajes/witheredBonnie.glb',
        interactionRadius: 1.5,
        spawnChance: 0.25,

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
                speaker: 'Withered Bonnie',
                text: '¿Que es estas nueva prision?'
            },
            {
                speaker: 'Withered Bonnie',
                text: '¿Estoy yo atrapado o quizas lo estas tu?'
            },
            {
                speaker: 'Withered Bonnie',
                text: 'Quizas seamos los dos...'
            },
            {
                speaker: 'Withered Bonnie',
                text: '...'
            },
            {
                speaker: 'Withered Bonnie',
                text: 'Le hice unscrew a la maquina esa de la esquina y desde ahi no ha funcionado...'
            },
            {
                speaker: 'Withered Bonnie',
                text: '¿Si le hago unscrew a la tragaperras, crees que nos sale jackpot?'
            }
        ]
    },
    {
        id: 'NoxPresidente',
        name: 'Torrente - Presidente de Nox',
        modelPath: '/models/Personajes/torrente.glb',
        interactionRadius: 1.5,
        spawnChance: 0.35,
        isSecret: true,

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
                speaker: 'Torrente - Presidente de Nox',
                text: '¡HOMBRE, HOMBRE! ¿QUÉ PASA, MUCHACHOS? ¡SOY TORRENTE, PRESIDENTE DE NOX! ¡AQUÍ ESTAMOS, DÁNDOLO TODO, COÑO!'
            }
        ],
        dialogueOptions: [
            {
                text: '¡TORRENTE PRESIDENTE! ¡TE VOTÉ!',
                response: [
                    {
                        speaker: 'Torrente - Presidente de Nox',
                        text: '¡QUÉ BIEN, PISHILLA! ¡PERO YO NO HE ESTAO POR AQUÍ, EH! ¡TÚ NO HAS VISTO NÁ, JA, JA, JA!'
                    }
                ]
            }
        ]

    },
    {
        id: 'GoldenFreddy',
        name: 'Golden Freddy',
        modelPath: '/models/Personajes/goldenFreddy.glb',

        position: {
            x: 6.023,
            y: 0.20,
            z: -16.781
        },

        lookAt: {
            x: 6.023,
            z: -17.781
        },

        spawnChance: 0.001,
        isSecret: true,

        specialInteraction: 'goldenFreddy',

        dialogues: [],
        dialogueOptions: []
    }
];
