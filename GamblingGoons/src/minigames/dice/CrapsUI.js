
import { UINavigation } from '../../ui/UINavigation.js';

export class CrapsUI {
    constructor({
        playerNumber,
        getMoney,
        onStart,
        onRoll,
        onExit,
        isSolo = false
    }) {
        this.playerNumber = playerNumber;
        this.getMoney = getMoney;

        this.onStart = onStart;
        this.onRoll = onRoll;
        this.onExit = onExit;

        this.isSolo = isSolo;

        this.selectedBet = 50;
        this.container = null;
        this.keyboard = null;
        this.rulesModal = null;
    }

    create() {
        if (this.container) return;

        this.container = document.createElement('div');

        this.container.className = this.isSolo
            ? 'blackjack-ui blackjack-ui-solo'
            : 'blackjack-ui blackjack-ui-split';

        this.container.dataset.playerNumber = String(this.playerNumber);

        const left = this.isSolo
            ? '50%'
            : this.playerNumber === 1
                ? '25%'
                : '75%';

        Object.assign(this.container.style, {
            position: 'fixed',
            display: 'block',
            left,
            bottom: '8px',
            top: 'auto',
            right: 'auto',
            transform: 'translateX(-50%)',
            width: this.isSolo ? '680px' : '620px',
            maxWidth: this.isSolo ? '90vw' : 'calc(50vw - 24px)',
            height: 'auto',
            minHeight: '0',
            boxSizing: 'border-box',
            zIndex: '99999',
            visibility: 'visible',
            opacity: '1',
            pointerEvents: 'auto'
        });

        document.body.appendChild(this.container);

        this.keyboard = new UINavigation({
            playerNumber: this.playerNumber,
            container: this.container,
            onBack: () => this.onExit()
        });
    }

    createButton(text, callback, className = '') {
        const button = document.createElement('button');

        button.type = 'button';
        button.textContent = text;
        button.className = `blackjack-button ${className}`;
        button.addEventListener('click', callback);

        return button;
    }

    addRulesButton(panel) {
        panel.style.position = 'relative';

        const button = this.createButton(
            'REGLAS',
            () => this.showRules(),
            'craps-rules-button'
        );

        Object.assign(button.style, {
            position: 'absolute',
            top: '8px',
            right: '8px',
            zIndex: '2',
            fontSize: '12px',
            padding: '6px 10px',
            minWidth: 'auto'
        });

        panel.appendChild(button);
    }

    createNumberGroup(title, numbers, type) {
        const group = document.createElement('div');

        Object.assign(group.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            flex: '1',
            minWidth: '0'
        });

        const heading = document.createElement('p');
        heading.textContent = title;

        Object.assign(heading.style, {
            margin: '0',
            fontSize: '12px',
            fontWeight: 'bold',
            textAlign: 'center',
            color: type === 'win' ? '#4ade80' : '#f87171'
        });

        const numberRow = document.createElement('div');

        Object.assign(numberRow.style, {
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '6px'
        });

        numbers.forEach(number => {
            const badge = document.createElement('div');

            badge.textContent = String(number);

            Object.assign(badge.style, {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '32px',
                height: '32px',
                padding: '0 6px',
                boxSizing: 'border-box',
                borderRadius: '6px',
                fontSize: '16px',
                fontWeight: 'bold',
                color: type === 'win' ? '#86efac' : '#fca5a5',
                background: type === 'win'
                    ? 'rgba(34, 197, 94, 0.16)'
                    : 'rgba(239, 68, 68, 0.16)',
                border: `1px solid ${type === 'win'
                    ? 'rgba(74, 222, 128, 0.4)'
                    : 'rgba(248, 113, 113, 0.4)'
                    }`
            });

            numberRow.appendChild(badge);
        });

        group.append(heading, numberRow);

        return group;
    }

    createRollRules(point) {
        const wrapper = document.createElement('div');

        Object.assign(wrapper.style, {
            display: 'flex',
            gap: '12px',
            margin: '10px 0',
            padding: '10px',
            borderRadius: '8px',
            background: 'rgba(0, 0, 0, 0.16)'
        });

        if (point === null) {
            wrapper.append(
                this.createNumberGroup(
                    'GANAS',
                    [7, 11],
                    'win'
                ),
                this.createNumberGroup(
                    'PIERDES',
                    [2, 3, 12],
                    'loss'
                )
            );
        } else {
            wrapper.append(
                this.createNumberGroup(
                    'GANAS',
                    [point],
                    'win'
                ),
                this.createNumberGroup(
                    'PIERDES',
                    [7],
                    'loss'
                )
            );
        }

        return wrapper;
    }

    showRules() {
        if (!this.container || this.rulesModal) return;

        const overlay = document.createElement('div');
        overlay.dataset.uiModal = 'true';
        overlay.dataset.playerNumber = String(this.playerNumber);

        const overlayLeft = this.isSolo
            ? '0'
            : this.playerNumber === 1
                ? '0'
                : '50%';

        Object.assign(overlay.style, {
            position: 'fixed',
            top: '0',
            left: overlayLeft,
            right: 'auto',
            bottom: '0',
            width: this.isSolo ? '100%' : '50%',
            zIndex: '100000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            boxSizing: 'border-box',
            background: 'rgba(0, 0, 0, 0.82)',
            border: '2px solid #d6a83c',
        });

        const modal = document.createElement('div');

        Object.assign(modal.style, {
            width: '100%',
            maxWidth: '420px',
            maxHeight: '85vh',
            overflowY: 'auto',
            boxSizing: 'border-box',
            padding: '22px',
            borderRadius: '12px',
            background: '#171717',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff',
            textAlign: 'left',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6)'
        });

        const title = document.createElement('h2');
        title.textContent = 'REGLAS DEL CRAPS';

        Object.assign(title.style, {
            textAlign: 'center',
            margin: '0 0 16px',
            fontSize: '22px'
        });

        const intro = document.createElement('p');
        intro.textContent =
            'Tu apuesta es PASS LINE. Tienes que conseguir que salga tu Point antes de que salga un 7.';

        const phaseOneTitle = document.createElement('h3');
        phaseOneTitle.textContent = '1. TIRADA DE SALIDA';

        const phaseOne = document.createElement('div');

        Object.assign(phaseOne.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            marginBottom: '12px'
        });

        const winBox = document.createElement('div');
        winBox.textContent = 'GANAS\n7 u 11';

        Object.assign(winBox.style, {
            whiteSpace: 'pre-line',
            padding: '10px',
            borderRadius: '8px',
            textAlign: 'center',
            fontWeight: 'bold',
            color: '#86efac',
            background: 'rgba(34,197,94,0.15)'
        });

        const loseBox = document.createElement('div');
        loseBox.textContent = 'PIERDES\n2, 3 o 12';

        Object.assign(loseBox.style, {
            whiteSpace: 'pre-line',
            padding: '10px',
            borderRadius: '8px',
            textAlign: 'center',
            fontWeight: 'bold',
            color: '#fca5a5',
            background: 'rgba(239,68,68,0.15)'
        });

        phaseOne.append(winBox, loseBox);

        const pointInfo = document.createElement('p');
        pointInfo.textContent =
            'Si sale 4, 5, 6, 8, 9 o 10, ese número se convierte en tu POINT.';

        const phaseTwoTitle = document.createElement('h3');
        phaseTwoTitle.textContent = '2. CONSEGUIR EL POINT';

        const phaseTwo = document.createElement('div');

        Object.assign(phaseTwo.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            marginBottom: '12px'
        });

        const pointWin = document.createElement('div');
        pointWin.textContent = 'GANAS\nSi repites el POINT';

        Object.assign(pointWin.style, {
            whiteSpace: 'pre-line',
            padding: '10px',
            borderRadius: '8px',
            textAlign: 'center',
            fontWeight: 'bold',
            color: '#86efac',
            background: 'rgba(34,197,94,0.15)'
        });

        const sevenLose = document.createElement('div');
        sevenLose.textContent = 'PIERDES\nSi sale un 7';

        Object.assign(sevenLose.style, {
            whiteSpace: 'pre-line',
            padding: '10px',
            borderRadius: '8px',
            textAlign: 'center',
            fontWeight: 'bold',
            color: '#fca5a5',
            background: 'rgba(239,68,68,0.15)'
        });

        phaseTwo.append(pointWin, sevenLose);

        const paymentTitle = document.createElement('h3');
        paymentTitle.textContent = '3. PAGO';

        const payment = document.createElement('p');
        payment.textContent =
            'PASS LINE paga 1:1. Si apuestas 100$ y ganas, recibes 200$ en total: recuperas tu apuesta y ganas otros 100$. Si pierdes, pierdes la apuesta.';

        const closeButton = this.createButton(
            'CERRAR',
            () => this.closeRules(),
            'blackjack-primary'
        );

        Object.assign(closeButton.style, {
            display: 'block',
            width: '100%',
            marginTop: '18px'
        });

        modal.append(
            title,
            intro,
            phaseOneTitle,
            phaseOne,
            pointInfo,
            phaseTwoTitle,
            phaseTwo,
            paymentTitle,
            payment,
            closeButton
        );

        overlay.appendChild(modal);

        overlay.addEventListener('click', event => {
            if (event.target === overlay) {
                this.closeRules();
            }
        });

        this.rulesModal = overlay;
        document.body.appendChild(overlay);

        this.keyboard?.refresh();
    }

    closeRules() {
        if (!this.rulesModal) return;

        this.rulesModal.remove();
        this.rulesModal = null;

        this.keyboard?.refresh();
    }

    showBetting() {
        this.create();
        this.closeRules();
        this.container.style.visibility = 'visible';
        this.container.style.pointerEvents = 'auto';
        this.container.replaceChildren();

        this.selectedBet = 50;

        const panel = document.createElement('div');
        panel.className = 'blackjack-panel';

        Object.assign(panel.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            alignItems: 'center',
            gap: '8px 16px',
            padding: '16px 20px',
            boxSizing: 'border-box'
        });


        const title = document.createElement('h2');
        title.textContent = 'CRAPS';

        const money = document.createElement('p');
        money.className = 'blackjack-money';
        money.textContent = `CARTERA: ${this.getMoney()}$`;

        const subtitle = document.createElement('p');
        subtitle.className = 'blackjack-subtitle';
        subtitle.textContent = 'ELIGE TU APUESTA';

        const betOptions = document.createElement('div');
        betOptions.className = 'blackjack-bets';

        const presetButtons = [];

        const customBetInput = document.createElement('input');
        customBetInput.id = `craps-custom-bet-${this.playerNumber}`;
        customBetInput.type = 'number';
        customBetInput.min = '1';
        customBetInput.step = '1';
        customBetInput.max = String(this.getMoney());
        customBetInput.placeholder = 'Introduce tu apuesta...';

        [25, 50, 100].forEach(amount => {
            const button = this.createButton(
                `${amount}$`,
                () => {
                    if (amount > this.getMoney()) return;

                    this.selectedBet = amount;
                    customBetInput.value = '';

                    presetButtons.forEach(btn =>
                        btn.classList.remove('selected')
                    );

                    button.classList.add('selected');
                    updateStartButton();
                },
                amount === this.selectedBet ? 'selected' : ''
            );

            presetButtons.push(button);
            betOptions.appendChild(button);
        });

        const customBetContainer = document.createElement('div');
        customBetContainer.className = 'blackjack-custom-bet';

        const customBetLabel = document.createElement('label');
        customBetLabel.textContent = 'O APUESTA OTRA CANTIDAD';
        customBetLabel.htmlFor = customBetInput.id;

        customBetInput.addEventListener('input', () => {
            const amount = Number(customBetInput.value);

            presetButtons.forEach(btn =>
                btn.classList.remove('selected')
            );

            if (
                customBetInput.value.trim() !== '' &&
                Number.isInteger(amount) &&
                amount > 0 &&
                amount <= this.getMoney()
            ) {
                this.selectedBet = amount;
            } else {
                this.selectedBet = 0;
            }

            updateStartButton();
        });

        customBetContainer.append(
            customBetLabel,
            customBetInput
        );

        const startButton = this.createButton(
            'EMPEZAR',
            () => {
                const amount = this.selectedBet;

                if (
                    !Number.isInteger(amount) ||
                    amount <= 0 ||
                    amount > this.getMoney()
                ) {
                    return;
                }

                this.onStart(amount);
            },
            'blackjack-primary'
        );

        const exitButton = this.createButton(
            'SALIR',
            () => this.onExit()
        );

        const updateStartButton = () => {
            const validBet =
                Number.isInteger(this.selectedBet) &&
                this.selectedBet > 0 &&
                this.selectedBet <= this.getMoney();

            startButton.disabled = !validBet;

            startButton.classList.toggle(
                'blackjack-disabled',
                !validBet
            );
        };

        updateStartButton();

        const disclaimer = document.createElement('p');
        disclaimer.className = 'blackjack-disclaimer';
        disclaimer.textContent =
            'PASS LINE: 7 U 11 GANAN EN LA SALIDA. 2, 3 Y 12 PIERDEN.';


        title.style.gridColumn = '1 / -1';
        money.style.gridColumn = '1 / -1';
        subtitle.style.gridColumn = '1 / -1';

        betOptions.style.gridColumn = '1';
        customBetContainer.style.gridColumn = '2';

        startButton.style.gridColumn = '1';
        exitButton.style.gridColumn = '2';

        disclaimer.style.gridColumn = '1 / -1';
        disclaimer.style.margin = '4px 0 0';

        panel.append(
            title,
            money,
            subtitle,
            betOptions,
            customBetContainer,
            startButton,
            exitButton,
            disclaimer
        );

        this.addRulesButton(panel);

        this.container.appendChild(panel);
        this.keyboard?.refresh();
    }

    showGame({
        bet,
        point,
        total,
        diceValues,
        message,
        canRoll
    }) {
        this.create();
        this.closeRules();
        this.container.style.visibility = 'visible';
        this.container.style.pointerEvents = 'auto';
        this.container.replaceChildren();

        const panel = document.createElement('div');
        panel.className = 'blackjack-panel';

        Object.assign(panel.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            alignItems: 'center',
            gap: '8px 16px',
            padding: '16px 20px',
            boxSizing: 'border-box'
        });

        const title = document.createElement('h2');
        title.textContent = 'CRAPS';

        const betText = document.createElement('p');
        betText.className = 'blackjack-money';
        betText.textContent = `APUESTA: ${bet}$`;

        const status = document.createElement('p');
        status.className = 'blackjack-subtitle';
        status.textContent = message;

        const result = document.createElement('div');
        result.className = 'blackjack-scores';

        if (diceValues && total !== null) {
            const diceText = document.createElement('p');
            diceText.textContent =
                `DADOS: ${diceValues[0]} + ${diceValues[1]} = ${total}`;

            result.appendChild(diceText);
        }

        const pointText = document.createElement('p');
        pointText.textContent = point !== null
            ? `PUNTO: ${point}`
            : 'PUNTO: —';

        result.appendChild(pointText);

        // Indicadores de números ganadores y perdedores.
        result.appendChild(this.createRollRules(point));

        const rollButton = this.createButton(
            'TIRAR DADOS',
            () => this.onRoll(),
            'blackjack-primary'
        );

        rollButton.disabled = !canRoll;

        rollButton.classList.toggle(
            'blackjack-disabled',
            !canRoll
        );

        const hint = document.createElement('p');
        hint.className = 'blackjack-disclaimer';

        const key = this.playerNumber === 1 ? 'E' : 'I';

        hint.textContent = canRoll
            ? `PULSA ${key} O TIRAR DADOS PARA LANZAR`
            : 'ESPERANDO RESULTADO...';


        title.style.gridColumn = '1 / -1';
        betText.style.gridColumn = '1';
        status.style.gridColumn = '2';
        status.style.margin = '0';

        result.style.gridColumn = '1 / -1';

        rollButton.style.gridColumn = '1 / -1';

        hint.style.gridColumn = '1 / -1';
        hint.style.margin = '0';

        panel.append(
            title,
            betText,
            status,
            result,
            rollButton,
            hint
        );

        this.addRulesButton(panel);

        this.container.appendChild(panel);
        this.keyboard?.refresh();
    }

    showResult({
        message,
        bet,
        total,
        diceValues,
        payout,
        money
    }) {
        this.create();
        this.closeRules();
        this.container.style.visibility = 'visible';
        this.container.style.pointerEvents = 'auto';
        this.container.replaceChildren();

        const panel = document.createElement('div');
        panel.className = 'blackjack-panel';

        Object.assign(panel.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            alignItems: 'center',
            gap: '8px 16px',
            padding: '16px 20px',
            boxSizing: 'border-box'
        });

        const title = document.createElement('h2');
        title.textContent = message;

        const diceText = document.createElement('p');
        diceText.textContent =
            `DADOS: ${diceValues[0]} + ${diceValues[1]} = ${total}`;

        const betText = document.createElement('p');
        betText.textContent = `APUESTA: ${bet}$`;

        const payoutText = document.createElement('p');
        payoutText.textContent = `PREMIO: ${payout}$`;

        const moneyText = document.createElement('p');
        moneyText.className = 'blackjack-money';
        moneyText.textContent = `CARTERA: ${money}$`;

        const exitButton = this.createButton(
            'CONTINUAR',
            () => this.onExit(),
            'blackjack-primary'
        );

        title.style.gridColumn = '1 / -1';

        diceText.style.gridColumn = '1';
        betText.style.gridColumn = '2';

        payoutText.style.gridColumn = '1';
        moneyText.style.gridColumn = '2';

        exitButton.style.gridColumn = '1 / -1';

        panel.append(
            title,
            diceText,
            betText,
            payoutText,
            moneyText,
            exitButton
        );

        this.addRulesButton(panel);

        this.container.appendChild(panel);
        this.keyboard?.refresh();
    }

    hideForRoll() {
        if (!this.container) return;

        this.container.style.visibility = 'hidden';
        this.container.style.pointerEvents = 'none';
    }

    hide() {
        if (!this.container) return;

        this.rulesModal = null;

        this.keyboard?.destroy();
        this.keyboard = null;

        this.container.remove();
        this.container = null;
    }
}
