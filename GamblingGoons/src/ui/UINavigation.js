
export class UINavigation {
    constructor({ playerNumber, container, onBack }) {
        this.playerNumber = playerNumber;
        this.container = container;
        this.onBack = onBack;

        this.elements = [];
        this.selectedIndex = 0;
        this.editingInput = false;

        this.handleKeyDown = this.handleKeyDown.bind(this);
        document.addEventListener('keydown', this.handleKeyDown);
    }

    refresh() {
        if (!this.container) return;

        // Buscar el modal correspondiente a este jugador.
        const modal = document.querySelector(
            `[data-ui-modal="true"][data-player-number="${this.playerNumber}"]`
        );

        // Si hay modal, navegar dentro de él.
        // Si no, navegar por la interfaz normal.
        const searchRoot = modal || this.container;

        this.elements = Array.from(
            searchRoot.querySelectorAll(
                'button:not(:disabled), input:not(:disabled)'
            )
        );

        this.selectedIndex = 0;
        this.editingInput = false;

        this.updateSelection();
    }

    updateSelection() {
        this.elements.forEach((element, index) => {
            element.classList.toggle(
                'ui-keyboard-selected',
                index === this.selectedIndex
            );
        });
    }

    getElementCenter(element) {
        const rect = element.getBoundingClientRect();

        return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        };
    }

    scrollContent(direction) {
        if (direction !== 'up' && direction !== 'down') return;

        const modal = document.querySelector(
            `[data-ui-modal="true"][data-player-number="${this.playerNumber}"]`
        );

        const target = modal || this.container;

        if (!target) return;

        const maxScroll = target.scrollHeight - target.clientHeight;

        // No hay contenido suficiente para necesitar scroll.
        if (maxScroll <= 1) return;

        const amount = Math.max(100, target.clientHeight * 0.65);

        const previousScroll = target.scrollTop;

        target.scrollTop += direction === 'down'
            ? amount
            : -amount;

        return target.scrollTop !== previousScroll;
    }

    move(direction) {
        if (this.elements.length === 0) return;

        if (this.editingInput) {
            const activeElement = document.activeElement;

            if (activeElement?.tagName === 'INPUT') {
                activeElement.blur();
            }

            this.editingInput = false;
        }

        const current = this.elements[this.selectedIndex];

        if (!current) return;

        const currentCenter = this.getElementCenter(current);

        let bestIndex = -1;
        let bestScore = Infinity;

        this.elements.forEach((element, index) => {
            if (index === this.selectedIndex) return;

            const center = this.getElementCenter(element);

            const dx = center.x - currentCenter.x;
            const dy = center.y - currentCenter.y;

            let primaryDistance;
            let secondaryDistance;

            // Solo se consideran elementos situados en la dirección pulsada.
            switch (direction) {
                case 'up':
                    if (dy >= -1) return;
                    primaryDistance = -dy;
                    secondaryDistance = Math.abs(dx);
                    break;

                case 'down':
                    if (dy <= 1) return;
                    primaryDistance = dy;
                    secondaryDistance = Math.abs(dx);
                    break;

                case 'left':
                    if (dx >= -1) return;
                    primaryDistance = -dx;
                    secondaryDistance = Math.abs(dy);
                    break;

                case 'right':
                    if (dx <= 1) return;
                    primaryDistance = dx;
                    secondaryDistance = Math.abs(dy);
                    break;

                default:
                    return;
            }

            // Prioriza la distancia en la dirección elegida.
            // Penaliza elementos que están demasiado desplazados lateralmente.
            const score =
                primaryDistance +
                secondaryDistance * 2.2;

            if (score < bestScore) {
                bestScore = score;
                bestIndex = index;
            }
        });

        if (bestIndex === -1) {
            this.scrollContent(direction);
            return;
        }

        this.selectedIndex = bestIndex;
        this.updateSelection();
    }

    confirm() {
        const selected = this.elements[this.selectedIndex];

        if (!selected) return;

        if (selected.tagName === 'INPUT') {
            if (!this.editingInput) {
                this.editingInput = true;
                selected.focus();
                selected.select();
                return;
            }

            this.editingInput = false;
            selected.blur();
            this.updateSelection();
            return;
        }

        selected.click();
    }

    handleKeyDown(event) {
        if (!this.container?.isConnected) return;

        const key = event.key.toLowerCase();

        const controls = this.playerNumber === 1
            ? {
                up: 'w',
                down: 's',
                left: 'a',
                right: 'd',
                confirm: 'e',
                back: 'q'
            }
            : {
                up: 'arrowup',
                down: 'arrowdown',
                left: 'arrowleft',
                right: 'arrowright',
                confirm: 'i',
                back: 'o'
            };

        // No navegar mientras el usuario está escribiendo en un input.
        if (
            this.editingInput &&
            document.activeElement?.tagName === 'INPUT'
        ) {
            if (key === controls.confirm) {
                event.preventDefault();
                if (!event.repeat) this.confirm();
            }

            if (key === controls.back) {
                event.preventDefault();

                if (!event.repeat) {
                    const modal = document.querySelector(
                        `[data-ui-modal="true"][data-player-number="${this.playerNumber}"]`
                    );

                    if (modal) {
                        const closeButton = modal.querySelector('button');

                        if (closeButton) {
                            closeButton.click();
                        }
                    } else {
                        this.onBack();
                    }
                }
            }

            return;
        }

        const directions = {
            [controls.up]: 'up',
            [controls.down]: 'down',
            [controls.left]: 'left',
            [controls.right]: 'right'
        };

        if (directions[key]) {
            event.preventDefault();

            if (!event.repeat) {
                this.move(directions[key]);
            }

            return;
        }

        if (key === controls.confirm) {
            event.preventDefault();

            if (!event.repeat) {
                this.confirm();
            }

            return;
        }

        if (key === controls.back) {
            event.preventDefault();

            if (!event.repeat) {
                const modal = document.querySelector(
                    `[data-ui-modal="true"][data-player-number="${this.playerNumber}"]`
                );

                if (modal) {
                    const closeButton = modal.querySelector('button');

                    if (closeButton) {
                        closeButton.click();
                    }
                } else {
                    this.onBack();
                }
            }
        }
    }

    destroy() {
        document.removeEventListener(
            'keydown',
            this.handleKeyDown
        );

        this.elements.forEach(element => {
            element.classList.remove('ui-keyboard-selected');
        });

        this.elements = [];
    }
}
