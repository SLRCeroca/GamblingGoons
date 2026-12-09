
import * as THREE from 'three';

export class SlotMachineEffects {
    constructor(machine, color = 'Verde') {
        this.machine = machine;
        this.color = color;

        // Cada modelo utiliza los mismos nombres, con el sufijo de su color.
        this.parts = {
            leverBall: machine.getObjectByName(`bolaPalanca${color}`),
            lever: machine.getObjectByName(`manilla${color}`),
            button: machine.getObjectByName(`boton${color}`),
            screen: machine.getObjectByName(`pantalla${color}`)
        };

        this.original = {};
        this.animation = null;

        this.config = {
            leverAngle: -0.65,
            leverAxis: 'x',
            leverDuration: 0.22,
            buttonDistance: 0.025,
            buttonDuration: 0.10,
            screenColor: 0x168cff,
            screenIntensity: 2.5
        };

        this.buttonOriginalPosition = null;

        this.prepare();

        console.log(`[SLOTS ${color}] Piezas encontradas:`, {
            palanca: !!this.parts.lever,
            bola: !!this.parts.leverBall,
            boton: !!this.parts.button,
            pantalla: !!this.parts.screen
        });
    }

    prepare() {
        const { lever, leverBall, button, screen } = this.parts;

        if (lever) {
            this.original.leverRotation = lever.rotation.clone();
        }

        if (leverBall) {
            this.original.leverBallRotation = leverBall.rotation.clone();
        }

        if (button) {
            this.buttonOriginalPosition = button.position.clone();
        }

        if (screen) {
            this.prepareScreen(screen);
        }
    }

    prepareScreen(screen) {
        this.original.screenMaterials = [];

        // traverse incluye también al propio objeto, evitando procesarlo dos veces.
        screen.traverse(object => {
            if (!object.isMesh || !object.material) return;

            const originalMaterials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            const clonedMaterials = originalMaterials.map(material => {
                const clone = material.clone();

                this.original.screenMaterials.push({
                    mesh: object,
                    original: material,
                    clone
                });

                if (clone.emissive) {
                    clone.emissive.set(this.config.screenColor);
                    clone.emissiveIntensity = 0;
                }

                return clone;
            });

            object.material = Array.isArray(object.material)
                ? clonedMaterials
                : clonedMaterials[0];
        });
    }

    setScreenOn(enabled) {
        for (const item of this.original.screenMaterials || []) {
            if (item.clone.emissive) {
                item.clone.emissiveIntensity = enabled
                    ? this.config.screenIntensity
                    : 0;
            }
        }
    }

    startLever() {
        if (this.animation) return;

        const { lever, leverBall } = this.parts;

        if (!lever || !leverBall) {
            console.warn(
                `[SLOTS ${this.color}] No se puede animar la palanca. ` +
                `Faltan bolaPalanca${this.color} o manilla${this.color}.`
            );
            return;
        }

        this.animation = {
            type: 'lever',
            elapsed: 0,
            duration: this.config.leverDuration,
            phase: 'down'
        };
    }

    pressButton() {
        const button = this.parts.button;

        if (!button || this.animation) return;

        this.animation = {
            type: 'button',
            elapsed: 0,
            duration: this.config.buttonDuration,
            phase: 'down'
        };
    }

    update(deltaTime) {
        if (!this.animation) return false;

        const animation = this.animation;
        animation.elapsed += deltaTime;

        const progress = Math.min(
            animation.elapsed / animation.duration,
            1
        );

        const eased = progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        if (animation.type === 'lever') {
            this.updateLever(eased, animation.phase);
        }

        if (animation.type === 'button') {
            this.updateButton(eased, animation.phase);
        }

        if (progress >= 1) {
            if (animation.phase === 'down') {
                animation.phase = 'up';
                animation.elapsed = 0;
            } else {
                this.resetAnimation(animation.type);
                this.animation = null;
                return true;
            }
        }

        return false;
    }

    updateLever(progress, phase) {
        const angle = -this.config.leverAngle * (
            phase === 'down' ? progress : 1 - progress
        );

        const { lever, leverBall } = this.parts;
        const axis = this.config.leverAxis;

        lever.rotation.copy(this.original.leverRotation);
        leverBall.rotation.copy(this.original.leverBallRotation);

        lever.rotation[axis] += angle;
        leverBall.rotation[axis] += angle;
    }

    updateButton(progress, phase) {
        const button = this.parts.button;
        if (!button) return;

        const movement = phase === 'down'
            ? this.config.buttonDistance * progress
            : this.config.buttonDistance * (1 - progress);

        button.position.copy(this.buttonOriginalPosition);
        button.position.y -= movement;
    }

    resetAnimation(type) {
        if (type === 'lever') {
            this.parts.lever.rotation.copy(
                this.original.leverRotation
            );

            this.parts.leverBall.rotation.copy(
                this.original.leverBallRotation
            );
        }

        if (type === 'button') {
            this.parts.button.position.copy(
                this.buttonOriginalPosition
            );
        }
    }

    isAnimating() {
        return this.animation !== null;
    }

    dispose() {
        this.setScreenOn(false);

        for (const item of this.original.screenMaterials || []) {
            item.mesh.material = item.original;
            item.clone.dispose();
        }

        if (this.parts.lever) {
            this.parts.lever.rotation.copy(
                this.original.leverRotation
            );
        }

        if (this.parts.leverBall) {
            this.parts.leverBall.rotation.copy(
                this.original.leverBallRotation
            );
        }

        if (this.parts.button) {
            this.parts.button.position.copy(
                this.buttonOriginalPosition
            );
        }

        this.animation = null;
    }
}
