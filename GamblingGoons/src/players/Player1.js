
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Player1 {
    constructor(scene, modelPath, position, controls) {
        this.scene = scene;
        this.modelPath = modelPath;
        this.position = position.clone();
        this.controls = controls;

        this.model = null;
        this.camera = null;

        this.cameraTransparency = {
            startDistance: 1.2,
            fullDistance: 2.2,
            minOpacity: 0.2,
            smoothing: 12
        };

        this.currentOpacity = 1;
        this.transparencyMaterials = [];

        this.speed = 5;
        this.npcManager = null;
        this.collisionRadius = 0.4;
        this.staticColliders = [];

        this.collisionsEnabled = true;

        this.playerNumber = controls.confirm === 'e' ? 1 : 2;

        this.debugControls = this.playerNumber === 1
            ? { toggleCollisions: 'F6', logPosition: 'F7' }
            : { toggleCollisions: 'F8', logPosition: 'F9' };

        this.movementEnabled = true;

        this.actions = {
            confirm: false,
            cancel: false,
            up: false,
            down: false,
            left: false,
            right: false
        };

        this.minX = -12.35;
        this.maxX = 12.08;
        this.minZ = -18;
        this.maxZ = 18;

        this.keys = {};

        this.isTypingInField = () => {
            const element = document.activeElement;

            return element instanceof HTMLInputElement ||
                element instanceof HTMLTextAreaElement ||
                element instanceof HTMLSelectElement ||
                element?.isContentEditable;
        };

        // Comprueba si hay una interfaz de minijuego abierta.
        this.isGameUIOpen = () => {
            return Boolean(
                document.querySelector(
                    `.blackjack-ui[data-player-number="${this.playerNumber}"]`
                )
            );
        };

        this.clearKeys = () => {
            this.keys = {};
        };

        this.handleKeyDown = (event) => {
            if (this.isTypingInField()) {
                this.clearKeys();
                return;
            }

            const key = event.key.toLowerCase();
            const isPlayerKey = Object.values(this.controls).includes(key);

            if (!isPlayerKey) return;

            // La navegación de la UI tiene prioridad sobre el jugador.
            if (this.isGameUIOpen()) {
                this.clearKeys();
                return;
            }

            event.preventDefault();

            const justPressed = !this.keys[key];
            this.keys[key] = true;

            if (!justPressed || event.repeat) return;

            if (key === this.controls.confirm) {
                this.actions.confirm = true;
            }

            if (key === this.controls.cancel) {
                this.actions.cancel = true;
            }

            if (key === this.controls.forward) {
                this.actions.up = true;
            }

            if (key === this.controls.backward) {
                this.actions.down = true;
            }

            if (key === this.controls.left) {
                this.actions.left = true;
            }

            if (key === this.controls.right) {
                this.actions.right = true;
            }
        };

        this.handleKeyUp = (event) => {
            const key = event.key.toLowerCase();
            this.keys[key] = false;

            if (this.isTypingInField() || this.isGameUIOpen()) {
                this.clearKeys();
            }
        };

        this.handleFocusIn = (event) => {
            const element = event.target;

            if (
                element instanceof HTMLInputElement ||
                element instanceof HTMLTextAreaElement ||
                element instanceof HTMLSelectElement ||
                element?.isContentEditable
            ) {
                this.clearKeys();
                this.clearActions();
            }
        };

        this.handleWindowBlur = () => {
            this.clearKeys();
            this.clearActions();
        };

        this.handleDebugKeyDown =
            this.handleDebugKeyDown.bind(this);

        window.addEventListener(
            'keydown',
            this.handleKeyDown
        );

        window.addEventListener(
            'keydown',
            this.handleDebugKeyDown
        );

        window.addEventListener(
            'keyup',
            this.handleKeyUp
        );

        window.addEventListener(
            'blur',
            this.handleWindowBlur
        );

        document.addEventListener(
            'focusin',
            this.handleFocusIn
        );
    }

    setSkin(modelPath) {
        if (this.model) {
            console.warn(
                'No se puede cambiar la skin después de cargar el modelo.'
            );
            return;
        }

        if (typeof modelPath !== 'string' || !modelPath.trim()) {
            console.warn('La ruta de la skin no es válida.');
            return;
        }

        this.modelPath = modelPath;
    }

    async load() {
        if (this.model) {
            this.unload();
        }
        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync(this.modelPath);

        this.model = gltf.scene;

        const box = new THREE.Box3().setFromObject(this.model);
        const size = box.getSize(new THREE.Vector3());

        if (size.y > 0) {
            this.model.scale.multiplyScalar(2 / size.y);
        }

        const scaledBox = new THREE.Box3().setFromObject(this.model);
        const center = scaledBox.getCenter(new THREE.Vector3());

        this.model.position.x -= center.x;
        this.model.position.z -= center.z;

        const finalBox = new THREE.Box3().setFromObject(this.model);
        this.model.position.y -= finalBox.min.y;

        this.model.position.add(this.position);

        this.model.traverse((object) => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        this.scene.add(this.model);
        this.setupCameraTransparency();

        const worldColliders =
            this.scene.userData.staticColliders ?? [];

        for (const collider of worldColliders) {
            this.addStaticCollider(collider);
        }

        console.log(
            `[COLISIONES P${this.playerNumber}] ${worldColliders.length} objetos del mapa cargados.`
        );

        return this.model;
    }

    setCamera(camera) {
        this.camera = camera;
    }

    setupCameraTransparency() {
        this.transparencyMaterials = [];

        this.model.traverse(object => {
            if (!object.isMesh || !object.material) return;

            const originalMaterials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            const clonedMaterials = originalMaterials.map(original => {
                const material = original.clone();

                this.transparencyMaterials.push({
                    material,
                    originalOpacity: original.opacity,
                    originalTransparent: original.transparent,
                    originalDepthWrite: original.depthWrite
                });

                return material;
            });

            object.material = Array.isArray(object.material)
                ? clonedMaterials
                : clonedMaterials[0];
        });
    }

    updateCameraTransparency(deltaTime) {
        if (!this.model || !this.camera) return;

        const cameraPosition = new THREE.Vector3();
        const playerPosition = new THREE.Vector3();

        this.camera.getWorldPosition(cameraPosition);
        this.model.getWorldPosition(playerPosition);

        const distance = cameraPosition.distanceTo(playerPosition);

        const {
            startDistance,
            fullDistance,
            minOpacity,
            smoothing
        } = this.cameraTransparency;

        const progress = THREE.MathUtils.clamp(
            (distance - startDistance) /
            (fullDistance - startDistance),
            0,
            1
        );

        const eased = progress * progress * (3 - 2 * progress);

        const targetOpacity = THREE.MathUtils.lerp(
            minOpacity,
            1,
            eased
        );

        this.currentOpacity +=
            (targetOpacity - this.currentOpacity) *
            (1 - Math.exp(-smoothing * deltaTime));

        for (const item of this.transparencyMaterials) {
            const material = item.material;

            material.opacity =
                item.originalOpacity * this.currentOpacity;

            const shouldBeTransparent = this.currentOpacity < 0.999;

            if (material.transparent !== (
                shouldBeTransparent || item.originalTransparent
            )) {
                material.transparent =
                    shouldBeTransparent || item.originalTransparent;

                material.needsUpdate = true;
            }

            material.depthWrite = shouldBeTransparent
                ? false
                : item.originalDepthWrite;
        }
    }

    setMovementEnabled(enabled) {
        this.movementEnabled = enabled;

        if (!enabled) {
            for (const key of [
                this.controls.forward,
                this.controls.backward,
                this.controls.left,
                this.controls.right
            ]) {
                this.keys[key] = false;
            }
        }
    }

    consumeAction(action) {
        if (!(action in this.actions)) return false;

        const pressed = this.actions[action];
        this.actions[action] = false;

        return pressed;
    }

    clearActions() {
        this.actions.confirm = false;
        this.actions.cancel = false;
        this.actions.up = false;
        this.actions.down = false;
        this.actions.left = false;
        this.actions.right = false;
    }

    addStaticCollider(collider) {
        this.staticColliders.push(collider);
    }

    removeStaticCollider(collider) {
        this.staticColliders = this.staticColliders.filter(
            item => item !== collider
        );
    }

    collidesWithStaticObject(position) {
        return this.staticColliders.some(collider => {
            const closestX = THREE.MathUtils.clamp(
                position.x,
                collider.minX,
                collider.maxX
            );

            const closestZ = THREE.MathUtils.clamp(
                position.z,
                collider.minZ,
                collider.maxZ
            );

            const dx = position.x - closestX;
            const dz = position.z - closestZ;

            return (
                dx * dx + dz * dz <
                this.collisionRadius * this.collisionRadius
            );
        });
    }

    setCollisionsEnabled(enabled) {
        this.collisionsEnabled = enabled;

        console.log(
            `[DEBUG P${this.playerNumber}] Colisiones: ${enabled ? 'ACTIVADAS' : 'DESACTIVADAS'
            }`
        );
    }

    toggleCollisions() {
        this.setCollisionsEnabled(!this.collisionsEnabled);
    }

    debugLogPosition() {
        const position = this.getPosition();

        const coordinates = {
            x: Number(position.x.toFixed(3)),
            y: Number(position.y.toFixed(3)),
            z: Number(position.z.toFixed(3))
        };

        console.log(
            `[DEBUG P${this.playerNumber}] Posición actual:`,
            coordinates
        );

        return coordinates;
    }

    handleDebugKeyDown(event) {
        if (this.isTypingInField()) return;
        if (event.repeat) return;

        if (event.code === this.debugControls.toggleCollisions) {
            event.preventDefault();
            this.toggleCollisions();
        }

        if (event.code === this.debugControls.logPosition) {
            event.preventDefault();
            this.debugLogPosition();
        }
    }

    update(deltaTime) {
        if (!this.model || !this.camera) return;

        this.updateCameraTransparency(deltaTime);

        if (this.isTypingInField()) {
            this.clearKeys();
            this.clearActions();
            return;
        }

        // No mover al personaje mientras se usa una UI.
        if (this.isGameUIOpen()) {
            this.clearKeys();
            this.clearActions();
            return;
        }

        if (!this.movementEnabled) return;

        let inputX = 0;
        let inputZ = 0;

        if (this.keys[this.controls.left]) inputX -= 1;
        if (this.keys[this.controls.right]) inputX += 1;
        if (this.keys[this.controls.forward]) inputZ += 1;
        if (this.keys[this.controls.backward]) inputZ -= 1;

        const forward = new THREE.Vector3();

        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        const right = new THREE.Vector3()
            .crossVectors(
                forward,
                new THREE.Vector3(0, 1, 0)
            )
            .normalize();

        const direction = new THREE.Vector3();

        direction.addScaledVector(forward, inputZ);
        direction.addScaledVector(right, inputX);

        if (direction.lengthSq() > 0) {
            direction.normalize();

            const movement = direction.clone()
                .multiplyScalar(this.speed * deltaTime);

            const nextPosition = this.model.position.clone()
                .add(movement);

            const collidesWithNPC = this.collisionsEnabled &&
                this.npcManager?.npcs.some(npc => {
                    return npc.collidesWith(
                        nextPosition,
                        this.collisionRadius
                    );
                });

            const collidesWithObject = this.collisionsEnabled &&
                this.collidesWithStaticObject(nextPosition);

            if (!collidesWithNPC && !collidesWithObject) {
                this.model.position.copy(nextPosition);
            }

            const targetAngle = Math.atan2(
                direction.x,
                direction.z
            );

            let angleDifference =
                targetAngle - this.model.rotation.y;

            angleDifference = Math.atan2(
                Math.sin(angleDifference),
                Math.cos(angleDifference)
            );

            const rotationSpeed = 8;

            this.model.rotation.y +=
                angleDifference *
                (1 - Math.exp(-rotationSpeed * deltaTime));
        }

        if (this.collisionsEnabled) {
            this.model.position.x = THREE.MathUtils.clamp(
                this.model.position.x,
                this.minX,
                this.maxX
            );

            this.model.position.z = THREE.MathUtils.clamp(
                this.model.position.z,
                this.minZ,
                this.maxZ
            );
        }
    }

    getPosition() {
        if (!this.model) return this.position.clone();

        return this.model.position.clone();
    }


    unload() {
        if (!this.model) return;

        // Desconectar el modelo de la escena.
        this.scene.remove(this.model);

        // Liberar geometrías, materiales y texturas.
        this.model.traverse((object) => {
            if (!object.isMesh) return;

            object.geometry?.dispose();

            const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            for (const material of materials) {
                if (!material) continue;

                for (const value of Object.values(material)) {
                    if (value?.isTexture) {
                        value.dispose();
                    }
                }

                material.dispose();
            }
        });

        // Limpiar referencias y estado visual.
        this.model = null;
        this.transparencyMaterials = [];
        this.currentOpacity = 1;
        this.staticColliders = [];

        this.clearKeys();
        this.clearActions();

        console.log(`[PLAYER P${this.playerNumber}] Modelo eliminado.`);
    }


    dispose() {
        this.unload();

        window.removeEventListener(
            'keydown',
            this.handleKeyDown
        );

        window.removeEventListener(
            'keyup',
            this.handleKeyUp
        );

        window.removeEventListener(
            'blur',
            this.handleWindowBlur
        );

        document.removeEventListener(
            'focusin',
            this.handleFocusIn
        );

        window.removeEventListener(
            'keydown',
            this.handleDebugKeyDown
        );

        this.clearKeys();
        this.clearActions();
    }
}
