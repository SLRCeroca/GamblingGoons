
import { IntroScene } from './IntroScene.js';
import { DialogueBox } from '../ui/DialogueBox.js';

export class FinalSequence {
    constructor(renderer, onReturnToTitle) {
        this.renderer = renderer;
        this.onReturnToTitle = onReturnToTitle;

        this.introScene = new IntroScene();
        this.dialogue = new DialogueBox();

        this.running = false;
        this.frameId = null;
        this.endCard = null;

        this.handleResize = () => {
            this.introScene.resize();

            this.renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );
        };
    }

    renderLoop() {
        if (!this.running) return;

        this.renderer.setViewport(
            0,
            0,
            window.innerWidth,
            window.innerHeight
        );

        this.renderer.setScissorTest(false);
        this.renderer.clear();

        this.renderer.render(
            this.introScene.scene,
            this.introScene.camera
        );

        this.frameId = requestAnimationFrame(
            () => this.renderLoop()
        );
    }

    async run() {
        if (this.running) return;

        this.running = true;

        window.addEventListener(
            'resize',
            this.handleResize
        );

        this.handleResize();
        this.renderLoop();

        try {
            await this.introScene.load();

            const dialogues = [
                {
                    speaker: 'CAPO',
                    id: 'boss',
                    text: '¡JAJAJA! ¡Así se hace, muchachos!'
                },
                {
                    speaker: 'CAPO',
                    id: 'boss',
                    text: 'Habéis conseguido lo que os pedí. Sabía que podía confiar en vosotros... más o menos.'
                },
                {
                    speaker: 'GOON 1',
                    id: 'goon1',
                    text: '¿Eso significa que hemos terminado?'
                },
                {
                    speaker: 'GOON 2',
                    id: 'goon2',
                    text: 'Espero que también signifique que nos toca una buena recompensa.'
                },
                {
                    speaker: 'CAPO',
                    id: 'boss',
                    text: 'Os habéis ganado algo de reconocimiento. Disfrutadlo.'
                },
                {
                    speaker: 'CAPO',
                    id: 'boss',
                    text: 'Aunque recordad una cosa, muchachos... la codicia nunca descansa.'
                },
                {
                    speaker: 'Los Gambling Goons',
                    id: 'goon1',
                    text: '¡¡¡GAMBLIIIIIIIIING!!!'
                }
            ];

            for (const line of dialogues) {
                if (!this.running) return;

                this.introScene.setSpeaker(line.id);

                await this.dialogue.say(
                    line.speaker,
                    line.text
                );
            }

            if (!this.running) return;

            this.dialogue.dispose();
            this.dialogue = null;

            this.showEndCard();

        } catch (error) {
            console.error(
                'Error en la cinemática del final normal:',
                error
            );

            this.cleanup();
        }
    }

    showEndCard() {
        this.endCard = document.createElement('div');

        Object.assign(this.endCard.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '20000',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '18px',
            background: 'rgba(0, 0, 0, 0.82)',
            fontFamily: 'Arial, sans-serif',
            opacity: '0',
            transition: 'opacity 1.5s ease'
        });

        const title = document.createElement('h1');

        title.textContent = '¡Bien hecho!';

        Object.assign(title.style, {
            color: '#ffffff',
            fontSize: 'clamp(48px, 8vw, 90px)',
            fontWeight: '900',
            margin: '0',
            textAlign: 'center',
            textShadow: '0 4px 20px rgba(255,255,255,0.2)'
        });

        const subtitle = document.createElement('p');

        subtitle.textContent =
            'Pero la codicia es recompensada...';

        Object.assign(subtitle.style, {
            color: '#d0d0d0',
            fontSize: 'clamp(16px, 2.5vw, 25px)',
            fontStyle: 'italic',
            margin: '0 0 25px',
            textAlign: 'center'
        });

        const button = document.createElement('button');

        button.textContent = 'VOLVER AL TÍTULO';

        Object.assign(button.style, {
            padding: '14px 32px',
            border: '2px solid white',
            background: '#171717',
            color: 'white',
            fontSize: '17px',
            fontWeight: 'bold',
            cursor: 'pointer'
        });

        button.addEventListener('click', () => {
            this.cleanup();
            this.onReturnToTitle?.();
        });

        this.endCard.appendChild(title);
        this.endCard.appendChild(subtitle);
        this.endCard.appendChild(button);

        document.body.appendChild(this.endCard);

        requestAnimationFrame(() => {
            if (this.endCard) {
                this.endCard.style.opacity = '1';
            }
        });
    }

    cleanup() {
        this.running = false;

        if (this.frameId !== null) {
            cancelAnimationFrame(this.frameId);
            this.frameId = null;
        }

        window.removeEventListener(
            'resize',
            this.handleResize
        );

        this.dialogue?.dispose();
        this.dialogue = null;

        this.endCard?.remove();
        this.endCard = null;

        this.introScene.dispose();
    }
}
