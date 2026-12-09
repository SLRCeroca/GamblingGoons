// GameOverSequence.js

import { GameOverScene } from './GameOverScene.js';

export class GameOverSequence {
    constructor(renderer, onReturnToTitle) {
        this.renderer = renderer;
        this.onReturnToTitle = onReturnToTitle;

        this.gameOverScene = new GameOverScene();

        this.running = false;
        this.frameId = null;
        this.lastTime = 0;
        this.finished = false;
        this.introOverlay = null;

        this.overlay = null;

        this.handleResize = () => {
            this.gameOverScene.resize();

            this.renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );
        };
    }

    createIntroOverlay() {
        this.introOverlay = document.createElement('div');

        Object.assign(this.introOverlay.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '20000',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none'
        });

        // Fondo independiente del texto.
        this.introBackground = document.createElement('div');

        Object.assign(this.introBackground.style, {
            position: 'absolute',
            inset: '0',
            background: '#000',
            opacity: '1',
            transition: 'opacity 1.8s ease'
        });

        const text = document.createElement('div');

        text.textContent = 'Aquella noche,\nen un lago cercano...';

        Object.assign(text.style, {
            position: 'relative',
            zIndex: '1',
            color: '#fff',
            fontFamily: 'Georgia, serif',
            fontSize: 'clamp(22px, 3vw, 36px)',
            fontStyle: 'italic',
            textAlign: 'center',
            whiteSpace: 'pre-line',
            lineHeight: '1.6',
            textShadow: '0 2px 12px rgba(0,0,0,.9)',
            opacity: '0',
            transition: 'opacity 1s ease'
        });

        this.introText = text;

        this.introOverlay.appendChild(this.introBackground);
        this.introOverlay.appendChild(text);

        document.body.appendChild(this.introOverlay);
    }

    delay(ms) {
        return new Promise(resolve => {
            setTimeout(resolve, ms);
        });
    }

    async playIntro() {
        if (!this.running) return;

        // 1. Fundido de entrada: aparece el lago.
        await new Promise(resolve => requestAnimationFrame(resolve));

        if (!this.running) return;

        this.introBackground.style.opacity = '0';

        await this.delay(2000);

        if (!this.running) return;

        // 2. Aparece el texto.
        this.introText.style.opacity = '1';

        await this.delay(3200);

        if (!this.running) return;

        // 3. Desaparece el texto.
        this.introText.style.opacity = '0';

        await this.delay(1100);

        if (!this.running) return;

        this.introOverlay.remove();

        this.introOverlay = null;
        this.introBackground = null;
        this.introText = null;

        // 4. Comienza la caída física.
        this.gameOverScene.startFall();
    }

    createGameOverUI() {
        this.overlay = document.createElement('div');

        Object.assign(this.overlay.style, {
            position: 'fixed',
            inset: '0',
            display: 'none',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '25px',
            background: 'rgba(0, 0, 0, 0.35)',
            zIndex: '10000',
            fontFamily: 'Arial, sans-serif'
        });

        const title = document.createElement('h1');

        title.textContent = 'GAME OVER';

        Object.assign(title.style, {
            color: '#ffffff',
            fontSize: '64px',
            fontWeight: '900',
            margin: '0',
            textShadow: '0 4px 12px rgba(0,0,0,0.8)'
        });

        const button = document.createElement('button');

        button.textContent = 'VOLVER AL TÍTULO';

        Object.assign(button.style, {
            padding: '15px 35px',
            border: '2px solid white',
            background: '#171717',
            color: 'white',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: 'pointer'
        });

        button.addEventListener('click', () => {
            this.stop();
            this.onReturnToTitle?.();
        });

        this.overlay.appendChild(title);
        this.overlay.appendChild(button);

        document.body.appendChild(this.overlay);
    }

    renderLoop(timestamp) {
        if (!this.running) return;

        const delta = this.lastTime
            ? (timestamp - this.lastTime) / 1000
            : 0;

        this.lastTime = timestamp;

        this.gameOverScene.update(delta);

        if (
            !this.finished &&
            this.gameOverScene.areCharactersFinished()
        ) {
            this.finished = true;
            this.showGameOverUI();
        }

        this.renderer.setViewport(
            0,
            0,
            window.innerWidth,
            window.innerHeight
        );

        this.renderer.setScissorTest(false);
        this.renderer.clear();

        this.renderer.render(
            this.gameOverScene.scene,
            this.gameOverScene.camera
        );

        this.frameId = requestAnimationFrame(
            timestamp => this.renderLoop(timestamp)
        );
    }

    showGameOverUI() {
        if (!this.overlay) return;

        this.overlay.style.display = 'flex';
    }

    async run() {
        if (this.running) return;

        this.running = true;
        this.finished = false;
        this.lastTime = 0;

        window.addEventListener(
            'resize',
            this.handleResize
        );

        this.handleResize();

        this.createGameOverUI();
        this.createIntroOverlay();

        try {
            await this.gameOverScene.load();

            if (!this.running) return;

            // Empezamos a renderizar detrás de la pantalla negra.
            this.renderLoop(0);

            // Introducción narrativa y comienzo de la caída.
            await this.playIntro();

        } catch (error) {
            console.error(
                'Error en la cinemática de Game Over:',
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

        window.removeEventListener(
            'resize',
            this.handleResize
        );

        this.overlay?.remove();
        this.overlay = null;
        this.introOverlay?.remove();
        this.introOverlay = null;
        this.introBackground = null;
        this.introText = null;


        this.gameOverScene.dispose();
    }
}