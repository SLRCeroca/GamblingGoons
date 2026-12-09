import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { CrapsGame } from './CrapsGame.js';
import { CrapsUI } from './CrapsUI.js';

let nextCrapsId = 0;

export class Craps {
    constructor({
        scene,
        splitScreen,
        players,
        npcManager,
        gameState,

        position = new THREE.Vector3(-3.756, 0.295, -14.42),
        rotation = 0,
        scale = 1,

        tableModelPath = '/models/Juegos/dados/mesaDADOS.glb',
        diceModelPath = '/models/Juegos/dados/dado.glb',

        interactionWidth = 1.5,
        interactionDepth = 1.2,
        interactionGap = 0.15,
        interactionSide = 1,
        interactionFront = new THREE.Vector3(1, 0, 0),

        cameraFov = 35,
        cameraHeightMultiplier = 1,

        diceSize = 0.16,
        trayWidth = null,
        trayDepth = null,
        debugHitbox = true,
    }) {
        this.scene = scene;
        this.splitScreen = splitScreen;
        this.players = players;
        this.npcManager = npcManager;
        this.gameState = gameState;

        this.tableModelPath = tableModelPath;
        this.diceModelPath = diceModelPath;

        this.tablePosition = position.clone();
        this.tableRotation = rotation;
        this.tableScale = scale;

        this.interactionWidth = interactionWidth;
        this.interactionDepth = interactionDepth;
        this.interactionGap = interactionGap;
        this.interactionSide = interactionSide;

        this.interactionFront = interactionFront.clone()
            .normalize()
            .multiplyScalar(interactionSide);

        this.interactionRight = new THREE.Vector3(
            this.interactionFront.z,
            0,
            -this.interactionFront.x
        ).normalize();

        this.cameraFov = cameraFov;
        this.cameraHeightMultiplier = cameraHeightMultiplier;

        this.diceSize = diceSize;
        this.trayWidth = trayWidth;
        this.trayDepth = trayDepth;

        this.tableCenter = new THREE.Vector3();
        this.tableSize = new THREE.Vector3();
        this.tableSurfaceY = 0;

        this.table = null;
        this.dice = [];
        this.dicePositions = [];

        this.game = null;
        this.ui = null;

        this.activePlayer = null;
        this.camera = null;

        this.state = 'idle';
        this.transitionSpeed = 4;

        this.startPosition = new THREE.Vector3();
        this.startQuaternion = new THREE.Quaternion();

        this.targetPosition = new THREE.Vector3();
        this.targetQuaternion = new THREE.Quaternion();

        this.interactionPosition = new THREE.Vector3();

        this.promptOwner = `craps-${nextCrapsId++}`;

        this.hitboxHelper = null;
        this.debugHitbox = debugHitbox;
    }

    async load() {
        const loader = new GLTFLoader();

        // Cargar mesa.
        const gltf = await loader.loadAsync(this.tableModelPath);

        this.table = gltf.scene;

        this.table.scale.setScalar(this.tableScale);
        this.table.position.copy(this.tablePosition);
        this.table.rotation.y = this.tableRotation;

        this.table.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        this.scene.add(this.table);
        this.table.updateMatrixWorld(true);

        let box = new THREE.Box3().setFromObject(this.table);

        const floorY = 0.295;

        // Ajustar la mesa al suelo.
        this.table.position.y += floorY - box.min.y;
        this.table.updateMatrixWorld(true);

        box = new THREE.Box3().setFromObject(this.table);

        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        // Colisión de la mesa.
        this.tableCollider = {
            minX: box.min.x,
            maxX: box.max.x,
            minZ: box.min.z,
            maxZ: box.max.z
        };

        for (const player of this.players) {
            player.addStaticCollider(this.tableCollider);
        }

        // Calcular zona de interacción.
        this.interactionFront.normalize();

        this.interactionRight.set(
            this.interactionFront.z,
            0,
            -this.interactionFront.x
        ).normalize();

        const halfFront =
            Math.abs(this.interactionFront.x) * size.x / 2 +
            Math.abs(this.interactionFront.z) * size.z / 2;

        this.interactionPosition.copy(center);

        this.interactionPosition.addScaledVector(
            this.interactionFront,
            halfFront + this.interactionGap +
            this.interactionDepth / 2
        );

        this.interactionPosition.y = floorY;

        // Cargar los dos dados.
        await this.loadDice(center);

        this.tableSurfaceY = this.dicePositions.reduce(
            (sum, position) => sum + position.y,
            0
        ) / this.dicePositions.length - this.diceSize / 2;

        // Hitbox de depuración.
        if (this.debugHitbox) {
            const geometry = new THREE.BoxGeometry(
                this.interactionWidth,
                0.035,
                this.interactionDepth
            );

            const material = new THREE.MeshBasicMaterial({
                color: 0x00ff00,
                transparent: true,
                opacity: 0.35,
                depthWrite: false
            });

            this.hitboxHelper = new THREE.Mesh(
                geometry,
                material
            );

            this.hitboxHelper.position.copy(
                this.interactionPosition
            );

            this.hitboxHelper.position.y = floorY + 0.035;

            this.hitboxHelper.rotation.y = Math.atan2(
                this.interactionFront.x,
                this.interactionFront.z
            );

            this.scene.add(this.hitboxHelper);
        }

        console.log('Mesa de dados cargada.');
        console.log('Posición:', this.table.position);
        console.log('Interacción:', this.interactionPosition);
    }

    async loadDice(center) {
        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync(this.diceModelPath);

        const originalBox = new THREE.Box3().setFromObject(gltf.scene);

        const originalSize = originalBox.getSize(
            new THREE.Vector3()
        );

        const originalCenter = originalBox.getCenter(
            new THREE.Vector3()
        );

        const largestDimension = Math.max(
            originalSize.x,
            originalSize.y,
            originalSize.z
        );

        if (largestDimension <= 0) {
            throw new Error('El modelo del dado tiene dimensiones inválidas.');
        }

        const modelScale = this.diceSize / largestDimension;

        const positions = [
            center.clone().addScaledVector(this.interactionRight, -0.13),
            center.clone().addScaledVector(this.interactionRight, 0.13)
        ];

        for (let i = 0; i < 2; i++) {
            // Grupo que representa el centro físico del dado.
            const die = new THREE.Group();

            const model = gltf.scene.clone(true);

            model.scale.setScalar(modelScale);

            // Centrar el modelo dentro del grupo.
            model.position.copy(originalCenter)
                .multiplyScalar(-modelScale);

            model.traverse(object => {
                if (object.isMesh) {
                    object.castShadow = true;
                    object.receiveShadow = true;
                }
            });

            die.add(model);

            const surfacePosition = positions[i];

            surfacePosition.y = this.getTableSurfaceY(
                surfacePosition
            );

            surfacePosition.y += this.diceSize / 2;

            die.position.copy(surfacePosition);

            this.scene.add(die);

            this.dice.push(die);
            this.dicePositions.push(surfacePosition.clone());
        }
    }

    getTableSurfaceY(position) {
        const raycaster = new THREE.Raycaster();

        const box = new THREE.Box3().setFromObject(this.table);

        const origin = new THREE.Vector3(
            position.x,
            box.max.y + 5,
            position.z
        );

        raycaster.set(
            origin,
            new THREE.Vector3(0, -1, 0)
        );

        const intersections = raycaster.intersectObject(
            this.table,
            true
        );

        if (intersections.length === 0) {
            return box.max.y;
        }

        return intersections[0].point.y;
    }

    isPlayerNear(player) {
        const difference = new THREE.Vector3().subVectors(
            player.getPosition(),
            this.interactionPosition
        );

        difference.y = 0;

        const horizontal = difference.dot(this.interactionRight);
        const depth = difference.dot(this.interactionFront);

        return (
            Math.abs(horizontal) <= this.interactionWidth / 2 &&
            Math.abs(depth) <= this.interactionDepth / 2
        );
    }

    showInteractionPrompt(playerNumber) {
        const key = playerNumber === 1 ? 'E' : 'I';

        this.npcManager.setExternalPrompt(
            playerNumber,
            {
                speaker: 'DADOS',
                text: '¿Probamos suerte?',
                hint: `${key}: JUGAR`
            },
            this.promptOwner
        );
    }

    hideInteractionPrompt(playerNumber) {
        if (playerNumber !== undefined) {
            this.npcManager.clearExternalPrompt(
                playerNumber,
                this.promptOwner
            );
            return;
        }

        this.npcManager.clearExternalPrompt(1, this.promptOwner);
        this.npcManager.clearExternalPrompt(2, this.promptOwner);
    }

    checkInteraction() {
        const activePlayers = this.splitScreen.renderSolo
            ? [1]
            : [1, 2];

        for (const playerNumber of activePlayers) {
            const player = this.players[playerNumber - 1];

            if (!player.model) continue;

            if (this.npcManager.findNearestNPC(player)) {
                this.hideInteractionPrompt(playerNumber);
                continue;
            }

            if (!this.isPlayerNear(player)) {
                this.hideInteractionPrompt(playerNumber);
                continue;
            }

            this.showInteractionPrompt(playerNumber);

            if (player.consumeAction('confirm')) {
                this.hideInteractionPrompt(playerNumber);
                this.enter(playerNumber);
                return;
            }
        }
    }

    enter(playerNumber) {
        if (this.state !== 'idle') return;

        this.activePlayer = playerNumber;

        const player = this.players[playerNumber - 1];
        const defaultCamera = player.camera;

        if (!defaultCamera) {
            this.activePlayer = null;
            return;
        }

        player.setMovementEnabled(false);
        player.clearActions();

        this.camera = new THREE.PerspectiveCamera(
            this.cameraFov,
            defaultCamera.aspect,
            0.1,
            1000
        );

        this.camera.position.copy(defaultCamera.position);
        this.camera.quaternion.copy(defaultCamera.quaternion);

        this.startPosition.copy(defaultCamera.position);
        this.startQuaternion.copy(defaultCamera.quaternion);

        const box = new THREE.Box3().setFromObject(this.table);

        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        this.tableSize.copy(size);
        this.tableCenter.copy(center);

        const cameraHeight = Math.max(
            3,
            Math.max(size.x, size.z) * this.cameraHeightMultiplier
        );

        const lookTarget = new THREE.Vector3(
            center.x,
            box.max.y,
            center.z
        );

        this.targetPosition.copy(lookTarget);
        this.targetPosition.y += cameraHeight;

        this.targetPosition.addScaledVector(
            this.interactionFront,
            cameraHeight * 0.2
        );

        this.camera.position.copy(this.targetPosition);
        this.camera.lookAt(lookTarget);

        this.targetQuaternion.copy(this.camera.quaternion);

        this.camera.position.copy(this.startPosition);
        this.camera.quaternion.copy(this.startQuaternion);

        this.splitScreen.setCameraOverride(
            playerNumber,
            this.camera
        );

        this.state = 'entering';
    }

    createCrapsGame() {
        this.ui = new CrapsUI({
            playerNumber: this.activePlayer,
            getMoney: () => this.gameState.money,

            onStart: bet => {
                this.game.startGame(bet);
            },

            onRoll: () => {
                this.game.roll();
            },

            onExit: () => {
                this.requestExit();
            },

            isSolo: this.splitScreen.renderSolo
        });

        this.game = new CrapsGame({
            scene: this.scene,
            gameState: this.gameState,
            player: this.players[this.activePlayer - 1],
            ui: this.ui,

            dice: this.dice,
            dicePositions: this.dicePositions,

            diceSize: this.diceSize,

            tableCenter: this.tableCenter,
            tableRotation: this.tableRotation,

            trayWidth: this.trayWidth ?? this.tableSize.x * 0.70,
            trayDepth: this.trayDepth ?? this.tableSize.z * 0.70,

            floorY: this.tableSurfaceY
        });

        this.ui.showBetting();
    }

    requestExit() {
        if (this.state !== 'playing') return;

        this.state = 'exiting';
    }

    checkExit() {
        const player = this.players[this.activePlayer - 1];

        if (player.consumeAction('cancel')) {
            this.requestExit();
        }
    }

    animateCamera(deltaTime, entering) {
        const player = this.players[this.activePlayer - 1];

        const destinationPosition = entering
            ? this.targetPosition
            : this.startPosition;

        const destinationQuaternion = entering
            ? this.targetQuaternion
            : this.startQuaternion;

        const alpha = 1 - Math.exp(
            -this.transitionSpeed * deltaTime
        );

        this.camera.position.lerp(destinationPosition, alpha);
        this.camera.quaternion.slerp(destinationQuaternion, alpha);

        if (
            this.camera.position.distanceTo(destinationPosition) < 0.025 &&
            this.camera.quaternion.angleTo(destinationQuaternion) < 0.01
        ) {
            this.camera.position.copy(destinationPosition);
            this.camera.quaternion.copy(destinationQuaternion);

            if (entering) {
                this.state = 'playing';
                this.createCrapsGame();
            } else {
                if (this.game) {
                    this.game.endGame();
                    this.game = null;
                }

                if (this.ui) {
                    this.ui.hide();
                    this.ui = null;
                }

                this.splitScreen.setCameraOverride(
                    this.activePlayer,
                    null
                );

                player.setMovementEnabled(true);
                player.clearActions();

                this.camera = null;
                this.activePlayer = null;

                this.state = 'idle';
            }
        }
    }

    update(deltaTime) {
        if (!this.table) return;

        if (this.state === 'idle') {
            this.checkInteraction();
        }

        if (this.state === 'entering') {
            this.animateCamera(deltaTime, true);
        }

        if (this.state === 'playing') {
            this.checkExit();

            if (this.game) {
                this.game.update(deltaTime);

                // E para el jugador 1 / I para el jugador 2.
                const player = this.players[this.activePlayer - 1];

                if (player.consumeAction('confirm')) {
                    this.game.roll();
                }
            }
        }

        if (this.state === 'exiting') {
            this.animateCamera(deltaTime, false);
        }
    }
}
