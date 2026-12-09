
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
        npcSpawner = null
    }) {
        this.renderer = renderer;
        this.splitScreen = splitScreen;
        this.players = players;
        this.playerSettings = playerSettings;

        this.gameState = gameState;
        this.npcSpawner = npcSpawner;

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

        // Se han terminado las líneas de esta fase.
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

        // Navegación circular.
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
        if (this.dayMenus[playerNumber]) return;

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
        const remaining = Math.max(0, quota - money);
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

        this.dayMenus[playerNumber] = {
            container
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

        // Q / O cierra la interfaz sin cambiar el voto.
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

        const messages = {
            bad: {
                title: 'TE HAS QUEDADO SIN NADA',
                text: 'La casa siempre gana.'
            },
            good: {
                title: 'SEMANA COMPLETADA',
                text: 'Has conseguido sobrevivir a siete días de casino.'
            },
            secret: {
                title: '¿PERO CUÁNTO HAS GANADO?',
                text: 'Has conseguido una fortuna que nadie esperaba.'
            }
        };

        const ending = messages[type];

        const overlay = document.createElement('div');

        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '400000',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#000',
            color: '#fff',
            fontFamily: 'Arial, sans-serif',
            textAlign: 'center',
            padding: '30px',
            boxSizing: 'border-box'
        });

        const title = document.createElement('h1');
        title.textContent = ending.title;
        title.style.color = '#f0c75e';

        const text = document.createElement('p');
        text.textContent = ending.text;

        overlay.append(title, text);
        document.body.appendChild(overlay);

        this.endingOverlay = overlay;

        console.log(`[FINAL] ${type}`);
    }

    // =====================================
    // RESUMEN DE JORNADA
    // =====================================

    showDaySummary() {
        if (this.daySummary || this.changingDay || this.ending) return;

        for (const playerNumber of this.getActivePlayers()) {
            const player = this.players[playerNumber - 1];

            player.setMovementEnabled(false);
            player.clearActions();

            this.closeDayMenu(playerNumber);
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

        // Aparece el título con la pantalla negra.
        requestAnimationFrame(() => {
            titles.forEach(title => {
                title.style.opacity = '1';
            });
        });

        await new Promise(resolve => setTimeout(resolve, 1800));

        // Desaparece el título antes de quitar la pantalla negra.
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
    // ACTUALIZACIÓN
    // =====================================

    update() {
        if (this.daySummary || this.changingDay) return;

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
