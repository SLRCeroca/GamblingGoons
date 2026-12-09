
import * as THREE from 'three';
import { IntroScene } from './IntroScene.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { habitualNPCs, randomNPCs } from '../npcs/NPCData.js';

export class SecretEndingSequence {
    constructor(renderer, onReturnToTitle) {
        this.renderer = renderer;
        this.onReturnToTitle = onReturnToTitle;

        this.introScene = new IntroScene();
        this.dialogue = new DialogueBox();

        this.scene = this.introScene.scene;
        this.camera = this.introScene.camera;

        this.running = false;
        this.frameId = null;
        this.finished = false;

        this.secretNPCs = [];
        this.spotlight = null;
        this.spotlightTarget = null;
        this.endCard = null;

        this.handleResize = () => {
            this.introScene.resize();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        };
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    renderLoop = () => {
        if (!this.running) return;

        this.frameId = requestAnimationFrame(this.renderLoop);

        this.renderer.setViewport(
            0, 0,
            window.innerWidth,
            window.innerHeight
        );

        this.renderer.setScissorTest(false);
        this.renderer.render(this.scene, this.camera);
    };

    async load() {
        await this.introScene.load();

        // Capo permanece oculto hasta su revelación.
        this.introScene.models.boss.visible = false;

        // El foco general se mantiene, pero se apagará antes
        // de iluminar a Capo.
        this.introScene.mainSpotlight.intensity = 180;

        await this.loadSecretNPCs();

        this.createBossSpotlight();
    }

    async loadSecretNPCs() {
        const allNPCs = [
            ...habitualNPCs,
            ...randomNPCs
        ];

        const secretCharacters = [
            {
                id: 'Hakari',
                position: { x: -5.2, z: -1.5 },
                dialogue: '¡Felicidades! ¡Sabía que llegaríais hasta aquí!'
            },
            {
                id: 'Luigi',
                position: { x: 5.2, z: -1.5 },
                dialogue: '¡Muy bien hecho, paisanos! ¡Qué gran trabajo!'
            },
            {
                id: 'Dice',
                position: { x: -5.8, z: -4 },
                dialogue: 'YOU DID IT! MAGNIFICENT!'
            },
            {
                id: 'Gyro',
                position: { x: 5.8, z: -4 },
                dialogue: 'Vaya... Parece que realmente lo habéis conseguido.'
            },
            {
                id: 'Goonster',
                position: { x: -3.2, z: -5.5 },
                dialogue: 'THE GAMBLING... WAS A SUCCESS.'
            },
            {
                id: 'Unscrew',
                position: { x: 3.2, z: -5.5 },
                dialogue: '¿Lo veis? Al final sí que había una salida...'
            }
        ];

        for (const character of secretCharacters) {
            const data = allNPCs.find(npc => npc.id === character.id);

            if (!data) {
                console.warn(
                    `[SECRET ENDING] No se encontró el NPC ${character.id}`
                );
                continue;
            }

            const model = await this.introScene.loadCharacter(
                `secret_${character.id}`,
                data.modelPath,
                character.position
            );

            // Los NPCs miran hacia los Goons.
            model.lookAt(
                new THREE.Vector3(0, 0, 0)
            );

            model.rotateY(data.rotationOffset ?? Math.PI);

            model.visible = false;

            this.secretNPCs.push({
                id: character.id,
                name: data.name,
                dialogue: character.dialogue,
                model
            });
        }
    }

    createBossSpotlight() {
        this.spotlight = new THREE.SpotLight(
            0xffe6b0,
            0,
            30,
            Math.PI / 7,
            0.35,
            1
        );

        this.spotlight.position.set(0, 9, -0.5);

        this.spotlightTarget = new THREE.Object3D();
        this.spotlightTarget.position.set(0, 0, -1.2);

        this.spotlight.target = this.spotlightTarget;
        this.spotlight.castShadow = true;

        this.scene.add(this.spotlight);
        this.scene.add(this.spotlightTarget);
    }

    async revealCharacter(character) {
        character.model.visible = true;

        const originalScale = this.introScene.originalScales.get(
            `secret_${character.id}`
        );

        if (!originalScale) return;

        character.model.scale.set(0, 0, 0);

        const duration = 650;
        const start = performance.now();

        await new Promise(resolve => {
            const animate = (now) => {
                const progress = Math.min(
                    (now - start) / duration,
                    1
                );

                // Aparición progresiva con un pequeño rebote.
                const eased = 1 - Math.pow(1 - progress, 3);

                character.model.scale
                    .copy(originalScale)
                    .multiplyScalar(eased);

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    character.model.scale.copy(originalScale);
                    resolve();
                }
            };

            requestAnimationFrame(animate);
        });
    }

    async revealNPCs() {
        for (const character of this.secretNPCs) {
            await this.revealCharacter(character);

            await this.dialogue.say(
                character.name,
                character.dialogue
            );

            await this.wait(350);
        }
    }

    async revealBoss() {
        // Oscurecer el escenario.
        this.introScene.mainSpotlight.intensity = 0;

        await this.wait(900);

        const boss = this.introScene.models.boss;
        boss.visible = true;

        this.spotlight.intensity = 0;

        // Encender progresivamente el foco sobre Capo.
        const duration = 1800;
        const start = performance.now();
        const targetIntensity = 220;

        await new Promise(resolve => {
            const animate = (now) => {
                const progress = Math.min(
                    (now - start) / duration,
                    1
                );

                this.spotlight.intensity =
                    targetIntensity * progress;

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };

            requestAnimationFrame(animate);
        });

        await this.wait(700);
    }

    async playDialogue() {
        // Los Goons descubren que Capo no está.
        this.introScene.setSpeaker('goon1');

        await this.dialogue.say(
            'GOON 1',
            '¿Dónde está el Capo? ¿No se suponía que iba a estar aquí?'
        );

        this.introScene.setSpeaker('goon2');

        await this.dialogue.say(
            'GOON 2',
            'No tengo ni idea... Espera, ¿qué está pasando?'
        );

        this.introScene.setSpeaker('goon1');

        // Empiezan las felicitaciones.
        await this.revealNPCs();

        // El foco revela a Capo.
        await this.revealBoss();

        this.introScene.setSpeaker('boss');

        await this.dialogue.say(
            'CAPO',
            'La verdad, no iba a enseñaros esto... pero me habéis sorprendido.'
        );

        await this.dialogue.say(
            'CAPO',
            'Debo reconocer que habéis superado todas mis expectativas.'
        );

        await this.dialogue.say(
            'GOON 1',
            '¿De qué estás hablando?'
        );

        this.introScene.setSpeaker('goon2');

        await this.dialogue.say(
            'GOON 2',
            '¿Y por qué están todos aquí?'
        );

        this.introScene.setSpeaker('boss');

        await this.dialogue.say(
            'CAPO',
            'Todos ellos estaban pagados. Cada jugador, cada personaje, cada encuentro...'
        );

        await this.dialogue.say(
            'CAPO',
            'El casino entero era una prueba. Quería descubrir hasta dónde podíais llegar.'
        );

        await this.dialogue.say(
            'CAPO',
            'Y después de siete días, habéis demostrado que sois mucho más de lo que parecéis.'
        );

        this.introScene.setSpeaker('goon1');

        await this.dialogue.say(
            'GOON 1',
            '¿¡TODO ESTO ERA UNA PRUEBA!?'
        );

        this.introScene.setSpeaker('goon2');

        await this.dialogue.say(
            'GOON 2',
            '...No sé si sentirme orgulloso o estafado.'
        );

        this.introScene.setSpeaker('boss');

        await this.dialogue.say(
            'CAPO',
            'JA, JA, JA. Digamos que habéis conseguido algo que muy pocos consiguen.'
        );

        await this.dialogue.say(
            'LOS GAMBLING GOONS',
            '¡¡¡GAMBLIIIIIIIIING!!!'
        );

        this.dialogue.hide();
    }

    createEndCard() {
        const overlay = document.createElement('div');

        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '20000',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'rgba(0,0,0,0)',
            color: '#fff',
            fontFamily: 'Arial, sans-serif',
            textAlign: 'center',
            opacity: '0',
            transition: 'opacity 1.5s ease',
            padding: '30px',
            boxSizing: 'border-box'
        });

        const title = document.createElement('h1');
        title.textContent = 'ENHORABUENA!!!';

        Object.assign(title.style, {
            color: '#f0c75e',
            fontSize: 'clamp(36px, 6vw, 76px)',
            margin: '0 0 20px'
        });

        const subtitle = document.createElement('p');
        subtitle.textContent =
            'La codicia os llego a la cima. Final secreto encontrado!';

        Object.assign(subtitle.style, {
            fontSize: 'clamp(16px, 2vw, 24px)',
            maxWidth: '750px',
            lineHeight: '1.5'
        });

        const button = document.createElement('button');
        button.textContent = 'VOLVER AL TÍTULO';

        Object.assign(button.style, {
            marginTop: '45px',
            padding: '16px 32px',
            border: '2px solid #f0c75e',
            background: 'transparent',
            color: '#f0c75e',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: 'pointer'
        });

        button.addEventListener('click', () => {
            if (this.finished) return;

            this.finished = true;
            this.stop();

            this.onReturnToTitle?.();
        });

        overlay.append(title, subtitle, button);
        document.body.appendChild(overlay);

        this.endCard = overlay;

        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            overlay.style.background = 'rgba(0,0,0,0.88)';
        });
    }

    async run() {
        if (this.running) return;

        this.running = true;

        window.addEventListener('resize', this.handleResize);

        try {
            await this.load();

            this.renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );

            this.renderLoop();

            await this.playDialogue();

            if (!this.running) return;

            this.createEndCard();
        } catch (error) {
            console.error(
                '[SECRET ENDING] Error durante la cinemática:',
                error
            );

            this.stop();
        }
    }

    stop() {
        this.running = false;

        if (this.frameId !== null) {
            cancelAnimationFrame(this.frameId);
            this.frameId = null;
        }

        window.removeEventListener('resize', this.handleResize);

        this.dialogue?.dispose();
        this.dialogue = null;

        this.endCard?.remove();
        this.endCard = null;

        this.introScene?.dispose();
        this.introScene = null;
    }
}
