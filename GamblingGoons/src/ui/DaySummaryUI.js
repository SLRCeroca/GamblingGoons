
export class DaySummaryUI {
    constructor({
        day,
        startMoney,
        endMoney,
        stats,
        onContinue
    }) {
        this.day = day;
        this.startMoney = startMoney;
        this.endMoney = endMoney;
        this.stats = stats ?? {};
        this.onContinue = onContinue;

        this.container = null;
        this.continueButton = null;
    }

    formatMoney(amount = 0) {
        return `${Number(amount || 0).toLocaleString('es-ES')}$`;
    }

    createStat(label, value) {
        const row = document.createElement('div');

        Object.assign(row.style, {
            display: 'flex',
            justifyContent: 'space-between',
            gap: '20px',
            padding: '7px 0',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            fontSize: '14px'
        });

        const name = document.createElement('span');
        name.textContent = label;
        name.style.color = '#bbb';

        const amount = document.createElement('strong');
        amount.textContent = value;

        row.append(name, amount);

        return row;
    }

    createSection(title, entries) {
        const section = document.createElement('div');

        const heading = document.createElement('h3');
        heading.textContent = title;

        Object.assign(heading.style, {
            margin: '18px 0 8px',
            fontSize: '16px',
            color: '#f0c75e'
        });

        section.appendChild(heading);

        for (const [label, value] of entries) {
            section.appendChild(this.createStat(label, value));
        }

        return section;
    }

    show() {
        if (this.container) return;

        const blackjack = this.stats.blackjack ?? {};
        const slots = this.stats.slots ?? {};
        const craps = this.stats.craps ?? {};

        const balance = this.endMoney - this.startMoney;

        this.container = document.createElement('div');

        Object.assign(this.container.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '200000',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
            boxSizing: 'border-box',
            background: 'rgba(0,0,0,0.88)',
            color: '#fff',
            fontFamily: 'Arial, sans-serif'
        });

        const panel = document.createElement('div');

        Object.assign(panel.style, {
            width: 'min(650px, 100%)',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxSizing: 'border-box',
            border: '2px solid #c69b37',
            borderRadius: '12px',
            background: '#171717',
            boxShadow: '0 0 35px rgba(0,0,0,0.7)'
        });

        const title = document.createElement('h1');
        title.textContent = `DÍA ${this.day} COMPLETADO`;

        Object.assign(title.style, {
            textAlign: 'center',
            margin: '0 0 22px',
            color: '#f0c75e',
            fontSize: '28px'
        });

        panel.appendChild(title);

        panel.appendChild(this.createSection(
            'BALANCE DE LA JORNADA',
            [
                ['Dinero inicial', this.formatMoney(this.startMoney)],
                ['Dinero final', this.formatMoney(this.endMoney)],
                ['Balance', this.formatMoney(balance)]
            ]
        ));

        const balanceRow = panel.lastChild.lastChild;
        balanceRow.lastChild.style.color =
            balance >= 0 ? '#65d889' : '#ff6b6b';

        panel.appendChild(this.createSection(
            'BLACKJACK',
            [
                ['Manos jugadas', blackjack.gamesPlayed ?? 0],
                ['Dinero apostado', this.formatMoney(blackjack.wagered)],
                ['Dinero recibido', this.formatMoney(blackjack.returned)],
                ['Victorias', blackjack.wins ?? 0],
                ['Derrotas', blackjack.losses ?? 0],
                ['Empates', blackjack.draws ?? 0],
                ['Mayor apuesta', this.formatMoney(blackjack.biggestBet)],
                ['Mayor premio', this.formatMoney(blackjack.biggestPrize)]
            ]
        ));

        panel.appendChild(this.createSection(
            'TRAGAPERRAS',
            [
                ['Tiradas realizadas', slots.spins ?? 0],
                ['Dinero apostado', this.formatMoney(slots.wagered)],
                ['Dinero recibido', this.formatMoney(slots.returned)],
                ['Victorias', slots.wins ?? 0],
                ['Derrotas', slots.losses ?? 0],
                ['Jackpots', slots.jackpots ?? 0],
                ['Dinero obtenido en Jackpots', this.formatMoney(slots.jackpotWon)],
                ['Tiradas gratis concedidas', slots.freeSpinsAwarded ?? 0],
                ['Tiradas gratis utilizadas', slots.freeSpinsUsed ?? 0],
                ['Mayor apuesta', this.formatMoney(slots.biggestBet)],
                ['Mayor premio', this.formatMoney(slots.biggestPrize)]
            ]
        ));

        panel.appendChild(this.createSection(
            'CRAPS',
            [
                ['Partidas jugadas', craps.gamesPlayed ?? 0],
                ['Dinero apostado', this.formatMoney(craps.wagered)],
                ['Dinero recibido', this.formatMoney(craps.returned)],
                ['Victorias', craps.wins ?? 0],
                ['Derrotas', craps.losses ?? 0],
                ['Mayor apuesta', this.formatMoney(craps.biggestBet)],
                ['Mayor premio', this.formatMoney(craps.biggestPrize)]
            ]
        ));

        this.continueButton = document.createElement('button');
        this.continueButton.textContent = 'CONTINUAR';

        Object.assign(this.continueButton.style, {
            display: 'block',
            width: '100%',
            marginTop: '24px',
            padding: '14px',
            border: 'none',
            borderRadius: '6px',
            background: '#c69b37',
            color: '#171717',
            fontWeight: 'bold',
            fontSize: '16px',
            cursor: 'pointer',
            outline: 'none',
            transition: 'transform 0.12s, filter 0.12s, outline 0.12s'
        });

        this.continueButton.addEventListener('click', () => {
            this.hide();
            this.onContinue?.();
        });

        panel.appendChild(this.continueButton);
        this.container.appendChild(panel);
        document.body.appendChild(this.container);

        this.renderSelection();
    }

    renderSelection() {
        if (!this.continueButton) return;

        this.continueButton.style.outline = '3px solid #ffd166';
        this.continueButton.style.transform = 'scale(1.02)';
        this.continueButton.style.filter = 'brightness(1.2)';
    }

    moveSelection(direction) {
        // Solo hay una opción seleccionable: CONTINUAR.
        this.renderSelection();
    }

    activateSelection() {
        if (this.continueButton && this.container) {
            this.continueButton.click();
        }
    }

    hide() {
        this.container?.remove();
        this.container = null;
        this.continueButton = null;
    }
}
