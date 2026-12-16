
import { NPCDialogue } from './NPCDialogue.js';
import { ghostPrompts } from './GhostPrompts.js';
import { DaySummaryUI } from '../ui/DaySummaryUI.js';

export class NPCManager {
    constructor({
        renderer,
        splitScreen,
        players,
        playerSettings,
        gameState = null,
        npcSpawner = null,
        onGameOver = null,
        onGoodEnding = null,
        onSecretEnding = null
    }) {
        this.renderer = renderer;
        this.splitScreen = splitScreen;
        this.players = players;
        this.playerSettings = playerSettings;

        this.gameState = gameState;
        this.npcSpawner = npcSpawner;
        this.onGameOver = onGameOver;
        this.onGoodEnding = onGoodEnding;
        this.onSecretEnding = onSecretEnding;

        this.npcs = [];
        this.ghosts = [...ghostPrompts];

        this.sessions = {
            1: null,
            2: null
        };

        this.prompts = {
            1: this.createOverlay(1),
            2: this.createOverlay(2)
        };

        this.externalPrompts = {
            1: null,
            2: null
        };

        // Interfaces de salida del casino.
        this.dayMenus = {
            1: null,
            2: null
        };

        // Votos para abandonar el casino.
        this.dayVotes = {
            1: false,
            2: false
        };

        this.daySummary = null;
        this.dayStartMoney = this.gameState?.money ?? 0;
        this.changingDay = false;
        this.ending = false;
        this.goldenFreddyActive = false;
        this.goldenFreddyRewardClaimed = false;
    }

    // =====================================
    // CONFIGURACIÓN DEL SISTEMA DE DÍAS
    // =====================================

    setDaySystem({ gameState, npcSpawner }) {
        this.gameState = gameState;
        this.npcSpawner = npcSpawner;

        this.dayStartMoney = gameState.money;
    }

    getActivePlayers() {
        return this.splitScreen.renderSolo
            ? [1]
            : [1, 2];
    }

    // =====================================
    // OVERLAYS
    // =====================================

    createOverlay(playerNumber) {
        const container = document.createElement('div');
        const isSolo = this.splitScreen.renderSolo;

        Object.assign(container.style, {
            position: 'fixed',
            bottom: '0',
            left: isSolo ? '0' : (playerNumber === 1 ? '0' : '50%'),
            width: isSolo ? '100%' : '50%',
            boxSizing: 'border-box',
            padding: '18px 22px',
            zIndex: '1000',
            color: '#fff',
            background: 'linear-gradient(transparent, rgba(0,0,0,.94))',
            fontFamily: 'Arial, sans-serif',
            pointerEvents: 'none',
            display: 'none'
        });

        container.innerHTML = `
            <div class="npc-dialogue-speaker"
                style="font-weight:900;color:#ffd166;margin-bottom:8px"></div>

            <div class="npc-dialogue-text"
                style="font-size:16px;line-height:1.45"></div>

            <div class="npc-dialogue-options"
                style="
                    display:none;
                    flex-direction:column;
                    gap:7px;
                    margin-top:14px;
                ">
            </div>

            <div class="npc-dialogue-hint"
                style="font-size:11px;color:#ccc;margin-top:12px"></div>
        `;

        document.body.appendChild(container);

        return {
            container,
            speaker: container.querySelector('.npc-dialogue-speaker'),
            text: container.querySelector('.npc-dialogue-text'),
            options: container.querySelector('.npc-dialogue-options'),
            hint: container.querySelector('.npc-dialogue-hint')
        };
    }

    showOverlay(playerNumber, speaker, text, hint) {
        const overlay = this.prompts[playerNumber];

        overlay.container.style.display = 'block';
        overlay.speaker.textContent = speaker;
        overlay.text.textContent = text;
        overlay.hint.textContent = hint;
    }

    hideOverlay(playerNumber) {
        const overlay = this.prompts[playerNumber];

        overlay.container.style.display = 'none';
        overlay.speaker.textContent = '';
        overlay.text.textContent = '';
        overlay.options.style.display = 'none';
        overlay.options.innerHTML = '';
        overlay.hint.textContent = '';
    }

    // =====================================
    // PROMPTS EXTERNOS
    // =====================================

    setExternalPrompt(playerNumber, prompt, owner = 'default') {
        this.externalPrompts[playerNumber] = {
            ...prompt,
            owner
        };
    }

    clearExternalPrompt(playerNumber, owner = null) {
        const currentPrompt = this.externalPrompts[playerNumber];

        if (!currentPrompt) return;

        if (owner !== null && currentPrompt.owner !== owner) {
            return;
        }

        this.externalPrompts[playerNumber] = null;
    }

    // =====================================
    // REGISTRO DE NPCs
    // =====================================

    addNPC(npc) {
        if (npc.isGhost) {
            if (!this.ghosts.includes(npc)) {
                this.ghosts.push(npc);
            }
            return;
        }

        if (!this.npcs.includes(npc)) {
            this.npcs.push(npc);
        }
    }

    async load() {
        const realNPCs = this.npcs.filter(npc => !npc.isGhost);

        await Promise.all(
            realNPCs.map(npc => npc.load(this.splitScreen.scene))
        );
    }

    findNearestNPC(player) {
        let nearest = null;
        let shortestDistance = Infinity;

        const allInteractables = [
            ...this.npcs,
            ...this.ghosts
        ];

        for (const npc of allInteractables) {
            if (!npc.canInteract(player)) continue;

            const distance = npc.distanceTo(player);

            if (distance < shortestDistance) {
                shortestDistance = distance;
                nearest = npc;
            }
        }

        return nearest;
    }

    // =====================================
    // DIÁLOGOS
    // =====================================

    async startDialogue(playerNumber, npc) {
        if (this.sessions[playerNumber]) return;

        const player = this.players[playerNumber - 1];
        const settings = this.playerSettings[playerNumber - 1];

        player.setMovementEnabled(false);
        player.clearActions();

        const view = new NPCDialogue({
            playerNumber,
            isSolo: this.splitScreen.renderSolo,
            playerName: settings.name,
            playerModelPath: settings.secretSkin || (
                playerNumber === 1
                    ? '/models/Personajes/Rojo.glb'
                    : '/models/Personajes/Negro.glb'
            ),
            npc
        });

        const session = {
            npc,
            view,
            phase: 'intro',
            lineIndex: 0,
            responseLines: [],
            selectedOptionIndex: 0,
            typing: false,
            characterIndex: 0,
            timer: null,
            fullText: ''
        };

        this.sessions[playerNumber] = session;
        this.splitScreen.setDialogueView(playerNumber, view);

        this.prompts[playerNumber].container.style.display = 'block';

        try {
            await view.load();

            if (this.sessions[playerNumber] !== session) {
                view.dispose();
                return;
            }

            this.showLine(playerNumber);
        } catch (error) {
            console.error('No se pudo cargar el diálogo:', error);
            this.endDialogue(playerNumber);
        }
    }

    showLine(playerNumber) {
        const session = this.sessions[playerNumber];
        if (!session) return;

        let lines;

        if (session.phase === 'intro') {
            lines = session.npc.dialogues;
        } else if (session.phase === 'response') {
            lines = session.responseLines;
        } else {
            return;
        }

        const line = lines?.[session.lineIndex];

        if (!line) {
            clearInterval(session.timer);

            if (
                session.phase === 'intro' &&
                session.npc.dialogueOptions?.length
            ) {
                this.showChoices(playerNumber);
                return;
            }

            if (session.phase === 'response') {
                this.showChoices(playerNumber);
                return;
            }

            this.endDialogue(playerNumber);
            return;
        }

        const overlay = this.prompts[playerNumber];

        overlay.options.style.display = 'none';
        overlay.options.innerHTML = '';

        overlay.speaker.textContent =
            line.speaker === 'PLAYER'
                ? this.playerSettings[playerNumber - 1].name
                : (line.speaker || session.npc.name);

        overlay.text.textContent = '';

        overlay.hint.textContent =
            playerNumber === 1
                ? 'E: CONTINUAR   ·   Q: SALIR'
                : 'I: CONTINUAR   ·   O: SALIR';

        session.typing = true;
        session.characterIndex = 0;
        session.fullText = line.text;

        clearInterval(session.timer);

        session.timer = setInterval(() => {
            if (this.sessions[playerNumber] !== session) {
                clearInterval(session.timer);
                return;
            }

            session.characterIndex++;

            overlay.text.textContent =
                session.fullText.slice(0, session.characterIndex);

            if (session.characterIndex >= session.fullText.length) {
                clearInterval(session.timer);
                session.typing = false;
            }
        }, 24);
    }

    showChoices(playerNumber) {
        const session = this.sessions[playerNumber];
        if (!session) return;

        const options = session.npc.dialogueOptions;

        if (!options?.length) {
            this.endDialogue(playerNumber);
            return;
        }

        clearInterval(session.timer);

        session.phase = 'choices';
        session.typing = false;
        session.lineIndex = 0;
        session.selectedOptionIndex = 0;

        const overlay = this.prompts[playerNumber];

        overlay.speaker.textContent = session.npc.name;
        overlay.text.textContent = '';
        overlay.options.style.display = 'flex';

        this.renderChoices(playerNumber);

        overlay.hint.textContent =
            playerNumber === 1
                ? 'W / S: ELEGIR   ·   E: HABLAR   ·   Q: SALIR'
                : '↑ / ↓: ELEGIR   ·   I: HABLAR   ·   O: SALIR';
    }

    renderChoices(playerNumber) {
        const session = this.sessions[playerNumber];
        if (!session || session.phase !== 'choices') return;

        const overlay = this.prompts[playerNumber];
        const options = session.npc.dialogueOptions;

        overlay.options.innerHTML = '';

        options.forEach((option, index) => {
            const selected = index === session.selectedOptionIndex;

            const element = document.createElement('div');

            element.textContent =
                `${selected ? '▶ ' : '   '}${option.text}`;

            Object.assign(element.style, {
                padding: '7px 10px',
                borderRadius: '4px',
                background: selected
                    ? 'rgba(255,209,102,.2)'
                    : 'rgba(255,255,255,.05)',
                color: selected ? '#ffd166' : '#ddd',
                fontWeight: selected ? 'bold' : 'normal',
                fontSize: '14px',
                lineHeight: '1.4'
            });

            overlay.options.appendChild(element);
        });
    }

    moveChoiceSelection(playerNumber, direction) {
        const session = this.sessions[playerNumber];
        if (!session || session.phase !== 'choices') return;

        const options = session.npc.dialogueOptions;
        if (!options?.length) return;

        session.selectedOptionIndex += direction;

        if (session.selectedOptionIndex < 0) {
            session.selectedOptionIndex = options.length - 1;
        }

        if (session.selectedOptionIndex >= options.length) {
            session.selectedOptionIndex = 0;
        }

        this.renderChoices(playerNumber);
    }

    selectDialogueOption(playerNumber) {
        const session = this.sessions[playerNumber];
        if (!session || session.phase !== 'choices') return;

        const option =
            session.npc.dialogueOptions[session.selectedOptionIndex];

        if (!option) return;

        if (!Array.isArray(option.response) || !option.response.length) {
            console.warn(
                `[DIÁLOGO] La opción "${option.text}" no tiene respuesta.`
            );
            return;
        }

        session.phase = 'response';
        session.responseLines = option.response;
        session.lineIndex = 0;

        this.showLine(playerNumber);
    }

    advanceDialogue(playerNumber) {
        const session = this.sessions[playerNumber];
        if (!session) return;

        if (session.phase === 'choices') {
            this.selectDialogueOption(playerNumber);
            return;
        }

        if (session.typing) {
            clearInterval(session.timer);

            this.prompts[playerNumber].text.textContent =
                session.fullText;

            session.typing = false;
            return;
        }

        session.lineIndex++;
        this.showLine(playerNumber);
    }

    endDialogue(playerNumber) {
        const session = this.sessions[playerNumber];
        const player = this.players[playerNumber - 1];

        if (session) {
            clearInterval(session.timer);
            session.view.dispose();
        }

        this.sessions[playerNumber] = null;
        this.splitScreen.clearDialogueView(playerNumber);

        this.hideOverlay(playerNumber);

        player.clearActions();
        player.setMovementEnabled(true);
    }

    // =====================================
    // SALIDA DEL CASINO
    // =====================================

    openDayMenu(playerNumber) {
        if (this.changingDay || this.daySummary || this.ending) return;

        const player = this.players[playerNumber - 1];

        // Si está arruinado al intentar salir, se activa el final malo.
        if (this.gameState.money <= 0) {
            this.triggerEnding('bad');
            return;
        }

        player.setMovementEnabled(false);
        player.clearActions();

        const quota = this.gameState.getDailyQuota();
        const money = this.gameState.money;
        const progress = Math.min(100, (money / quota) * 100);
        const canLeave = true;

        const container = document.createElement('div');
        const isSolo = this.splitScreen.renderSolo;

        Object.assign(container.style, {
            position: 'fixed',
            inset: '0 auto 0 ' + (
                isSolo ? '0' : playerNumber === 1 ? '0' : '50%'
            ),
            width: isSolo ? '100%' : '50%',
            zIndex: '3000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            boxSizing: 'border-box',
            background: 'rgba(0,0,0,.88)',
            color: '#fff',
            fontFamily: 'Arial, sans-serif',
            pointerEvents: 'auto'
        });

        const panel = document.createElement('div');

        Object.assign(panel.style, {
            width: 'min(480px, 100%)',
            padding: '28px',
            boxSizing: 'border-box',
            border: '2px solid #c69b37',
            borderRadius: '12px',
            background: '#171717',
            boxShadow: '0 0 35px rgba(0,0,0,.7)'
        });

        const title = document.createElement('h1');
        title.textContent = '¿QUIERES SALIR DEL CASINO?';

        Object.assign(title.style, {
            textAlign: 'center',
            color: '#f0c75e',
            fontSize: 'clamp(20px, 3vw, 26px)',
            margin: '0 0 24px'
        });

        const formatMoney = amount =>
            `${amount.toLocaleString('es-ES')}$`;

        const moneyText = document.createElement('div');
        moneyText.textContent = `DINERO ACTUAL: ${formatMoney(money)}`;

        const quotaText = document.createElement('div');
        quotaText.textContent = `CUOTA DIARIA: ${formatMoney(quota)}`;

        for (const element of [moneyText, quotaText]) {
            Object.assign(element.style, {
                fontSize: '15px',
                fontWeight: 'bold',
                marginBottom: '12px'
            });
        }

        const progressTrack = document.createElement('div');

        Object.assign(progressTrack.style, {
            width: '100%',
            height: '16px',
            background: '#444',
            borderRadius: '20px',
            overflow: 'hidden',
            margin: '18px 0 10px'
        });

        const progressBar = document.createElement('div');

        Object.assign(progressBar.style, {
            width: `${progress}%`,
            height: '100%',
            background: canLeave ? '#65d889' : '#d69e36',
            transition: 'width .3s ease'
        });

        progressTrack.appendChild(progressBar);

        const progressText = document.createElement('div');

        progressText.textContent = money >= quota
            ? '¡CUOTA SUPERADA!'
            : 'Puedes abandonar el casino cuando quieras.';

        Object.assign(progressText.style, {
            fontSize: '13px',
            color: canLeave ? '#65d889' : '#ccc',
            marginBottom: '24px',
            lineHeight: '1.5'
        });

        const status = document.createElement('div');

        status.textContent = this.dayVotes[playerNumber]
            ? 'YA HAS VOTADO PARA SALIR. Puedes cambiar tu decisión.'
            : 'Debéis alcanzar la cuota y aceptar salir para terminar la jornada.';

        Object.assign(status.style, {
            fontSize: '12px',
            color: '#aaa',
            textAlign: 'center',
            marginBottom: '18px',
            lineHeight: '1.5'
        });

        const createButton = (text, background, color) => {
            const button = document.createElement('button');
            button.textContent = text;

            Object.assign(button.style, {
                display: 'block',
                width: '100%',
                padding: '14px',
                marginTop: '10px',
                border: 'none',
                borderRadius: '6px',
                background,
                color,
                fontWeight: 'bold',
                fontSize: '14px',
                cursor: 'pointer'
            });

            return button;
        };

        const advanceButton = createButton(
            this.dayVotes[playerNumber]
                ? 'VOTO REGISTRADO'
                : 'SALIR DEL CASINO',
            canLeave ? '#c69b37' : '#444',
            canLeave ? '#171717' : '#999'
        );

        advanceButton.disabled = !canLeave || this.dayVotes[playerNumber];

        if (advanceButton.disabled) {
            advanceButton.style.cursor = 'not-allowed';
        }

        const continueButton = createButton(
            'SEGUIR JUGANDO',
            '#333',
            '#fff'
        );

        // Botones navegables con W/S o flechas.
        const buttons = [advanceButton, continueButton];

        const menuState = {
            selectedIndex: advanceButton.disabled ? 1 : 0
        };

        const renderSelection = () => {
            buttons.forEach((button, index) => {
                const selected = index === menuState.selectedIndex;

                button.style.outline = selected
                    ? '3px solid #ffd166'
                    : 'none';

                button.style.transform = selected
                    ? 'scale(1.03)'
                    : 'scale(1)';

                button.style.filter = selected
                    ? 'brightness(1.2)'
                    : 'brightness(1)';
            });
        };

        renderSelection();

        advanceButton.addEventListener('click', () => {
            if (advanceButton.disabled) return;
            this.voteNextDay(playerNumber);
        });

        continueButton.addEventListener('click', () => {
            this.cancelDayVote();
        });

        panel.append(
            title,
            moneyText,
            quotaText,
            progressTrack,
            progressText,
            status,
            advanceButton,
            continueButton
        );

        container.appendChild(panel);
        document.body.appendChild(container);

        // Guardamos también los botones y el estado de selección.
        this.dayMenus[playerNumber] = {
            container,
            buttons,
            menuState,
            renderSelection
        };
    }

    closeDayMenu(playerNumber) {
        const menu = this.dayMenus[playerNumber];

        if (!menu) return;

        menu.container.remove();
        this.dayMenus[playerNumber] = null;

        const player = this.players[playerNumber - 1];

        player.clearActions();
        player.setMovementEnabled(true);
    }

    updateDayMenuInput(playerNumber) {
        const menu = this.dayMenus[playerNumber];
        if (!menu) return;

        const player = this.players[playerNumber - 1];
        const { buttons, menuState, renderSelection } = menu;

        // W / flecha arriba: opción anterior.
        if (player.consumeAction('up')) {
            menuState.selectedIndex =
                (menuState.selectedIndex - 1 + buttons.length) %
                buttons.length;

            renderSelection();
        }

        // S / flecha abajo: opción siguiente.
        if (player.consumeAction('down')) {
            menuState.selectedIndex =
                (menuState.selectedIndex + 1) %
                buttons.length;

            renderSelection();
        }

        // E / I: activar la opción seleccionada.
        if (player.consumeAction('confirm')) {
            const selectedButton = buttons[menuState.selectedIndex];

            if (selectedButton && !selectedButton.disabled) {
                selectedButton.click();
            }
        }

        // Q / O: cerrar la interfaz.
        if (player.consumeAction('cancel')) {
            this.closeDayMenu(playerNumber);
        }
    }

    // =====================================
    // VOTACIÓN PARA SALIR
    // =====================================

    voteNextDay(playerNumber) {
        if (this.changingDay || this.daySummary || this.ending) return;

        this.dayVotes[playerNumber] = true;

        this.closeDayMenu(playerNumber);

        const activePlayers = this.getActivePlayers();

        const everyoneAgreed = activePlayers.every(
            number => this.dayVotes[number]
        );

        if (everyoneAgreed) {
            this.showDaySummary();
            return;
        }

        this.showOverlay(
            playerNumber,
            'VOTO REGISTRADO',
            'Has aceptado abandonar el casino.',
            'Esperando a que el otro jugador decida.'
        );

        console.log(`[DÍA] Jugador ${playerNumber} acepta salir.`);
    }

    cancelDayVote() {
        this.dayVotes = {
            1: false,
            2: false
        };

        for (const playerNumber of [1, 2]) {
            this.closeDayMenu(playerNumber);
            this.hideOverlay(playerNumber);
        }

        console.log('[DÍA] Votación cancelada.');
    }

    // =====================================
    // FINALES
    // =====================================

    triggerEnding(type) {
        if (this.ending) return;

        this.ending = true;

        for (const playerNumber of this.getActivePlayers()) {
            const player = this.players[playerNumber - 1];

            this.closeDayMenu(playerNumber);
            player.clearActions();
            player.setMovementEnabled(false);
            this.hideOverlay(playerNumber);
        }

        if (type === 'bad') {
            if (typeof this.onGameOver === 'function') {
                this.onGameOver();
            } else {
                console.error('[FINAL] No se ha configurado onGameOver.');
            }

            return;
        }

        if (type === 'good') {
            if (typeof this.onGoodEnding === 'function') {
                this.onGoodEnding();
            } else {
                console.error('[FINAL] No se ha configurado onGoodEnding.');
            }

            return;
        }

        if (type === 'secret') {
            if (typeof this.onSecretEnding === 'function') {
                this.onSecretEnding();
            } else {
                console.error('[FINAL] No se ha configurado onSecretEnding.');
            }

            return;
        }
    }

    // =====================================
    // RESUMEN DE JORNADA
    // =====================================

    showDaySummary() {
        if (this.daySummary || this.changingDay || this.ending) return;

        const activePlayers = this.getActivePlayers();

        for (const playerNumber of activePlayers) {
            // Primero cerramos el menú, que restaura el movimiento.
            this.closeDayMenu(playerNumber);

            const player = this.players[playerNumber - 1];

            // Después volvemos a bloquear al jugador para el resumen.
            player.setMovementEnabled(false);
            player.clearActions();

            this.hideOverlay(playerNumber);
        }

        this.daySummary = new DaySummaryUI({
            day: this.gameState.day,
            startMoney: this.dayStartMoney,
            endMoney: this.gameState.money,
            stats: this.gameState.dailyStats,

            onContinue: () => {
                this.daySummary = null;

                if (this.gameState.day === 7) {
                    const quota = this.gameState.getDailyQuota();
                    const money = this.gameState.money;

                    // Final secreto: al menos el doble de la cuota.
                    if (money >= quota * 2) {
                        this.triggerEnding('secret');
                    } else {
                        this.triggerEnding('good');
                    }

                    return;
                }

                this.startNextDay();
            }
        });

        this.daySummary.show();

        console.log(`[DÍA] Día ${this.gameState.day} completado.`);
    }

    updateDaySummaryInput() {
        if (!this.daySummary) return;

        for (const playerNumber of this.getActivePlayers()) {
            const player = this.players[playerNumber - 1];
            if (!player) continue;

            // W / flecha arriba: opción anterior.
            if (player.consumeAction('up')) {
                this.daySummary.moveSelection(-1);
            }

            // S / flecha abajo: opción siguiente.
            if (player.consumeAction('down')) {
                this.daySummary.moveSelection(1);
            }

            // E / I: activar la opción seleccionada.
            if (player.consumeAction('confirm')) {
                this.daySummary.activateSelection();
            }

            // Evita que cancelar se arrastre a la siguiente pantalla.
            player.consumeAction('cancel');
        }
    }

    // =====================================
    // TRANSICIONES ENTRE DÍAS
    // =====================================

    async fadeScreenOut() {
        const overlays = [];

        for (const playerNumber of this.getActivePlayers()) {
            const overlay = document.createElement('div');

            Object.assign(overlay.style, {
                position: 'fixed',
                top: '0',
                left: this.splitScreen.renderSolo
                    ? '0'
                    : playerNumber === 1 ? '0' : '50%',
                width: this.splitScreen.renderSolo ? '100%' : '50%',
                height: '100%',
                background: '#000',
                opacity: '0',
                zIndex: '100000',
                pointerEvents: 'all',
                transition: 'opacity 0.8s ease'
            });

            document.body.appendChild(overlay);
            overlays.push(overlay);
        }

        requestAnimationFrame(() => {
            overlays.forEach(overlay => {
                overlay.style.opacity = '1';
            });
        });

        await new Promise(resolve => setTimeout(resolve, 850));

        return overlays;
    }

    async fadeScreenIn(overlays) {
        overlays.forEach(overlay => {
            overlay.style.opacity = '0';
        });

        await new Promise(resolve => setTimeout(resolve, 850));

        overlays.forEach(overlay => overlay.remove());
    }

    async showDayTitle(day, overlays) {
        const titles = [];

        for (const playerNumber of this.getActivePlayers()) {
            const title = document.createElement('div');

            Object.assign(title.style, {
                position: 'fixed',
                top: '50%',
                left: this.splitScreen.renderSolo
                    ? '0'
                    : playerNumber === 1 ? '0' : '50%',
                width: this.splitScreen.renderSolo ? '100%' : '50%',
                transform: 'translateY(-50%)',
                color: '#FFD700',
                fontFamily: 'Arial, sans-serif',
                fontSize: '64px',
                fontWeight: '900',
                textAlign: 'center',
                letterSpacing: '5px',
                opacity: '0',
                zIndex: '100001',
                transition: 'opacity 0.6s ease',
                pointerEvents: 'none'
            });

            title.textContent = `DÍA ${day}`;
            document.body.appendChild(title);
            titles.push(title);
        }

        requestAnimationFrame(() => {
            titles.forEach(title => {
                title.style.opacity = '1';
            });
        });

        await new Promise(resolve => setTimeout(resolve, 1800));

        titles.forEach(title => {
            title.style.opacity = '0';
        });

        await new Promise(resolve => setTimeout(resolve, 600));

        titles.forEach(title => title.remove());
    }

    async startNextDay() {
        if (this.changingDay || this.gameState.day >= 7) return;

        this.changingDay = true;

        const overlays = await this.fadeScreenOut();

        try {
            const nextDay = this.gameState.day + 1;

            this.gameState.setDay(nextDay);
            this.gameState.resetDailyStats();

            this.dayStartMoney = this.gameState.money;
            this.dayVotes = { 1: false, 2: false };

            await this.npcSpawner.spawnDay(nextDay);
            await this.showDayTitle(nextDay, overlays);

            for (const playerNumber of this.getActivePlayers()) {
                this.players[playerNumber - 1].clearActions();
                this.players[playerNumber - 1].setMovementEnabled(true);
            }
        } catch (error) {
            console.error('Error al iniciar el siguiente día:', error);
        }

        await this.fadeScreenIn(overlays);

        this.changingDay = false;
    }

    // =====================================
    // GOLDEN FREDDY - JUMPSCARE
    // =====================================

    async fadeOutGoldenFreddy(npc, duration = 2500) {
        if (!npc?.model) return;

        const model = npc.model;
        const materials = [];

        model.traverse(object => {
            if (!object.isMesh || !object.material) return;

            const meshMaterials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            meshMaterials.forEach(material => {
                materials.push({
                    material,
                    originalOpacity: material.opacity,
                    originalTransparent: material.transparent
                });

                material.transparent = true;
                material.depthWrite = false;
            });
        });

        const startTime = performance.now();

        await new Promise(resolve => {
            const animate = currentTime => {
                const progress = Math.min(
                    (currentTime - startTime) / duration,
                    1
                );

                // Desvanecimiento progresivo.
                const opacity = 1 - progress;

                materials.forEach(({ material }) => {
                    material.opacity = opacity;
                });

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };

            requestAnimationFrame(animate);
        });

        // Retirar completamente el modelo de la escena.
        model.parent?.remove(model);

        // Marcarlo como desaparecido.
        npc.goldenFreddyDisappeared = true;
    }

    async triggerGoldenFreddy(playerNumber, npc) {
        if (this.goldenFreddyActive) return;
        if (npc.specialInteractionUsed) return;
        if (this.goldenFreddyRewardClaimed) return;

        this.goldenFreddyActive = true;
        npc.specialInteractionUsed = true;

        // Bloquear a todos los jugadores activos.
        const activePlayers = this.getActivePlayers();

        activePlayers.forEach(number => {
            const player = this.players[number - 1];

            player.clearActions();
            player.setMovementEnabled(false);
        });

        // Ocultar los diálogos normales.
        activePlayers.forEach(number => {
            this.hideOverlay(number);
        });

        // Crear overlay del jumpscare.
        const jumpscare = document.createElement('div');

        Object.assign(jumpscare.style, {
            position: 'fixed',
            inset: '0',
            width: '100vw',
            height: '100vh',
            zIndex: '99999',
            background: '#000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            pointerEvents: 'none'
        });

        const image = document.createElement('img');

        image.src = '/textures/jumpscares/goldenFreddy.png';

        Object.assign(image.style, {
            width: '100%',
            height: '100%',
            objectFit: 'cover'
        });

        jumpscare.appendChild(image);
        document.body.appendChild(jumpscare);

        // Reproducir sonido.
        const sound = new Audio(
            '/audio/sfx/goldenFreddyJumpscare.mp3'
        );

        sound.volume = 1;
        sound.loop = false;

        // Empezar desde el segundo 1.
        sound.addEventListener('loadedmetadata', () => {
            sound.currentTime = 1;

            sound.play().catch(error => {
                console.warn('[GOLDEN FREDDY] Error de audio:', error);
            });
        }, { once: true });

        // Por si el audio ya está cargado en caché.
        if (sound.readyState >= 1) {
            sound.currentTime = 1;

            sound.play().catch(error => {
                console.warn('[GOLDEN FREDDY] Error de audio:', error);
            });
        }

        // Mantener el jumpscare visible.
        await new Promise(resolve => setTimeout(resolve, 2500));

        // Retirar imagen y detener sonido.
        jumpscare.remove();

        sound.pause();
        sound.currentTime = 0;

        // Golden Freddy comienza a desaparecer.
        await this.fadeOutGoldenFreddy(npc, 3000);

        // Entregar recompensa.
        if (!this.goldenFreddyRewardClaimed) {
            this.gameState.addMoney(1000);
            this.goldenFreddyRewardClaimed = true;

            console.log(
                '[GOLDEN FREDDY] ¡Recompensa obtenida: 1000$!'
            );
        }

        // Mostrar recompensa.
        const reward = document.createElement('div');

        reward.textContent = '+1.000$';

        Object.assign(reward.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '99999',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,.92)',
            color: '#ffd700',
            fontFamily: 'Arial, sans-serif',
            fontSize: 'clamp(24px, 5vw, 52px)',
            fontWeight: '900',
            textAlign: 'center',
            textShadow: '0 0 20px rgba(255,215,0,.8)',
            pointerEvents: 'none'
        });

        document.body.appendChild(reward);

        await new Promise(resolve => setTimeout(resolve, 1800));

        reward.remove();

        // Recuperar control.
        activePlayers.forEach(number => {
            const player = this.players[number - 1];

            player.clearActions();
            player.setMovementEnabled(true);
        });

        this.goldenFreddyActive = false;
    }

    // =====================================
    // ACTUALIZACIÓN
    // =====================================

    update() {
        // El resumen tiene prioridad sobre el resto de interacciones.
        if (this.daySummary) {
            this.updateDaySummaryInput();
            return;
        }

        if (this.changingDay) return;
        if (this.goldenFreddyActive) return;

        const activePlayers = this.getActivePlayers();

        for (const playerNumber of activePlayers) {
            const player = this.players[playerNumber - 1];

            // Menú de la puerta abierto.
            if (this.dayMenus[playerNumber]) {
                this.updateDayMenuInput(playerNumber);
                continue;
            }

            // Diálogo activo.
            const session = this.sessions[playerNumber];

            if (session) {
                if (player.consumeAction('cancel')) {
                    this.endDialogue(playerNumber);
                    continue;
                }

                if (session.phase === 'choices') {
                    if (player.consumeAction('up')) {
                        this.moveChoiceSelection(playerNumber, -1);
                    }

                    if (player.consumeAction('down')) {
                        this.moveChoiceSelection(playerNumber, 1);
                    }
                }

                if (player.consumeAction('confirm')) {
                    this.advanceDialogue(playerNumber);
                }

                continue;
            }

            const npc = this.findNearestNPC(player);

            // NPCs y fantasmas tienen prioridad sobre máquinas.
            if (npc) {
                this.clearExternalPrompt(playerNumber);

                // Interacción especial de Golden Freddy.
                if (
                    npc.specialInteraction === 'goldenFreddy' &&
                    !npc.goldenFreddyDisappeared
                ) {
                    this.showOverlay(
                        playerNumber,
                        npc.name,
                        '...',
                        playerNumber === 1
                            ? 'E: MIRAR'
                            : 'I: MIRAR'
                    );

                    if (player.consumeAction('confirm')) {
                        this.triggerGoldenFreddy(playerNumber, npc);
                    }

                    continue;
                }

                if (npc.type === 'casinoExit') {
                    this.showOverlay(
                        playerNumber,
                        npc.name,
                        '¿Quieres salir del casino?',
                        playerNumber === 1
                            ? 'E: ABRIR'
                            : 'I: ABRIR'
                    );

                    if (player.consumeAction('confirm')) {
                        this.openDayMenu(playerNumber);
                    }

                    continue;
                }

                this.showOverlay(
                    playerNumber,
                    npc.name,
                    'Pulsa para hablar.',
                    playerNumber === 1
                        ? 'E: HABLAR'
                        : 'I: HABLAR'
                );

                if (player.consumeAction('confirm')) {
                    this.startDialogue(playerNumber, npc);
                }

                continue;
            }

            // No hay NPC cercano: comprobar prompts externos.
            const externalPrompt = this.externalPrompts[playerNumber];

            if (externalPrompt) {
                this.showOverlay(
                    playerNumber,
                    externalPrompt.speaker,
                    externalPrompt.text,
                    externalPrompt.hint
                );
            } else {
                this.hideOverlay(playerNumber);
                player.clearActions();
            }
        }
    }

    // =====================================
    // APAGADO DEL SISTEMA
    // =====================================

    shutdown() {
        this.ending = true;
        this.changingDay = true;

        for (const playerNumber of [1, 2]) {
            const session = this.sessions[playerNumber];

            // Detener diálogos activos.
            if (session) {
                clearInterval(session.timer);
                session.view?.dispose();
                this.sessions[playerNumber] = null;
            }

            // Limpiar la vista de diálogo de cada jugador.
            this.splitScreen.clearDialogueView(playerNumber);

            // Eliminar menús de salida.
            const menu = this.dayMenus[playerNumber];

            if (menu) {
                menu.container.remove();
                this.dayMenus[playerNumber] = null;
            }

            // Limpiar prompts y referencias externas.
            this.externalPrompts[playerNumber] = null;
            this.hideOverlay(playerNumber);

            // Bloquear al jugador.
            const player = this.players[playerNumber - 1];

            if (player) {
                player.clearActions();
                player.setMovementEnabled(false);
            }

            // Eliminar definitivamente el overlay del jugador.
            this.prompts[playerNumber].container.remove();
        }

        // Cerrar cualquier resumen o final pendiente.
        this.daySummary?.hide();
        this.daySummary = null;

        this.endingOverlay?.remove();
        this.endingOverlay = null;

        this.dayVotes = {
            1: false,
            2: false
        };
    }

    // =====================================
    // LIMPIEZA
    // =====================================

    dispose() {
        this.endDialogue(1);
        this.endDialogue(2);

        this.endingOverlay?.remove();
        this.endingOverlay = null;

        for (const playerNumber of [1, 2]) {
            this.closeDayMenu(playerNumber);
        }

        this.daySummary?.hide();
        this.daySummary = null;

        for (const overlay of Object.values(this.prompts)) {
            overlay.container.remove();
        }
    }

    showExternalPrompt(playerNumber, speaker, message, hint) {
        this.showOverlay(playerNumber, speaker, message, hint);
    }

    hideExternalPrompt(playerNumber) {
        if (this.sessions[playerNumber]) return;
        if (this.dayMenus[playerNumber]) return;

        this.hideOverlay(playerNumber);
    }
}
