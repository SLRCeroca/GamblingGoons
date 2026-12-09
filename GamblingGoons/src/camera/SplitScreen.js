
import * as THREE from 'three';

export class SplitScreen {
    constructor(renderer, scene, player1, player2) {
        this.renderer = renderer;
        this.scene = scene;
        this.player1 = player1;
        this.player2 = player2;
        this.renderer.autoClear = false;
        this.camera1 = this.createCamera();
        this.camera2 = this.createCamera();

        this.camera1.layers.enable(1);
        this.camera2.layers.enable(1);

        this.cameraOffset = new THREE.Vector3(6, 8, 6);

        this.cameraTargetHeight = 1.2;
        this.cameraCollisionPadding = 0.35;

        this.cameraRaycaster = new THREE.Raycaster();
        this.cameraCollisionObjects = [];

        this.refreshCameraCollisionObjects();

        this.renderSolo = false;
        this.cameraOverrides = {
            1: null,
            2: null
        };

        // Escenas temporales para diálogos individuales.
        this.dialogueViews = {
            1: null,
            2: null
        };

        this.resize();
    }

    createCamera() {
        return new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    }

    refreshCameraCollisionObjects() {
        this.cameraCollisionObjects = [];

        const casino = this.scene.getObjectByName('CasinoMap');

        if (!casino) {
            console.warn('[CAMERA] No se ha encontrado CasinoMap.');
            return;
        }

        this.cameraCollisionObjects.push(casino);
        console.log('[CAMERA] Colisiones del mapa registradas.');
    }

    getCollisionSafeCameraPosition(target, desiredPosition) {
        const direction = new THREE.Vector3()
            .subVectors(desiredPosition, target);

        const desiredDistance = direction.length();

        if (desiredDistance <= 0) {
            return desiredPosition;
        }

        direction.normalize();

        this.cameraRaycaster.set(target, direction);
        this.cameraRaycaster.near = 0;
        this.cameraRaycaster.far = desiredDistance;

        const intersections = this.cameraRaycaster.intersectObjects(
            this.cameraCollisionObjects,
            true
        );

        if (intersections.length === 0) {
            return desiredPosition;
        }

        const hit = intersections[0];

        const safeDistance = Math.max(
            0.25,
            hit.distance - this.cameraCollisionPadding
        );

        return target.clone().addScaledVector(direction, safeDistance);
    }

    updateCamera(camera, player) {
        if (!player.model) return;

        const playerPosition = player.getPosition();

        // Punto hacia el que mira la cámara, a la altura del torso.
        const target = playerPosition.clone();
        target.y += this.cameraTargetHeight;

        // Posición habitual de la cámara.
        const desiredPosition = playerPosition.clone()
            .add(this.cameraOffset);

        // Ajustar la cámara si hay una pared entre ella y el jugador.
        const safePosition = this.getCollisionSafeCameraPosition(
            target,
            desiredPosition
        );

        camera.position.copy(safePosition);
        camera.lookAt(target);
    }

    // Registrar una escena/cámara para el diálogo de un jugador.
    setDialogueView(playerNumber, view) {
        if (playerNumber !== 1 && playerNumber !== 2) {
            throw new Error('El jugador debe ser 1 o 2.');
        }

        this.dialogueViews[playerNumber] = view;
    }

    clearDialogueView(playerNumber) {
        if (playerNumber !== 1 && playerNumber !== 2) return;

        this.dialogueViews[playerNumber] = null;
    }

    setCameraOverride(playerNumber, camera) {
        this.cameraOverrides[playerNumber] = camera;

        if (camera) {
            const width = this.getViewportWidth(playerNumber);
            camera.aspect = width / this.height;
            camera.updateProjectionMatrix();
        }
    }

    getActiveCamera(playerNumber) {
        return this.cameraOverrides[playerNumber] ||
            (playerNumber === 1 ? this.camera1 : this.camera2);
    }

    resize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.width = width;
        this.height = height;
        this.leftWidth = Math.floor(width / 2);
        this.rightWidth = width - this.leftWidth;

        this.renderer.setSize(width, height, false);

        this.camera1.aspect = this.renderSolo
            ? width / height
            : this.leftWidth / height;

        this.camera1.updateProjectionMatrix();

        this.camera2.aspect = this.rightWidth / height;
        this.camera2.updateProjectionMatrix();

        // Actualizar también las cámaras de diálogo si existen.
        for (const view of Object.values(this.dialogueViews)) {
            if (!view?.camera) continue;

            const viewportWidth = this.getViewportWidth(view.playerNumber);
            view.camera.aspect = viewportWidth / height;
            view.camera.updateProjectionMatrix();

            if (typeof view.resize === 'function') {
                view.resize(viewportWidth, height);
            }
        }
        //Actualizar también las cámaras de minijuegos si existen.
        for (const playerNumber of [1, 2]) {
            const camera = this.cameraOverrides[playerNumber];

            if (!camera) continue;

            const viewportWidth = this.getViewportWidth(playerNumber);
            camera.aspect = viewportWidth / height;
            camera.updateProjectionMatrix();
        }
    }

    getViewportWidth(playerNumber) {
        if (this.renderSolo && playerNumber === 1) {
            return this.width;
        }

        return playerNumber === 1
            ? this.leftWidth
            : this.rightWidth;
    }


    renderViewport(playerNumber, x, width, height) {
        const player = playerNumber === 1
            ? this.player1
            : this.player2;

        const camera = this.getActiveCamera(playerNumber);
        const usingOverride = !!this.cameraOverrides[playerNumber];

        this.renderer.setViewport(x, 0, width, height);
        this.renderer.setScissor(x, 0, width, height);
        this.renderer.clear(true, true, true);

        // Solo actualizar automáticamente las cámaras normales.
        if (!usingOverride) {
            this.updateCamera(camera, player);
        }

        this.renderer.render(this.scene, camera);

        const view = this.dialogueViews[playerNumber];

        if (view?.scene && view?.camera) {
            this.renderer.clearDepth();
            this.renderer.render(view.scene, view.camera);
        }
    }


    render() {
        const { width, height, leftWidth, rightWidth } = this;

        this.renderer.setScissorTest(false);
        this.renderer.setViewport(0, 0, width, height);
        this.renderer.clear(true, true, true);

        if (this.renderSolo) {
            this.renderer.setScissorTest(false);
            this.renderer.setViewport(0, 0, width, height);
            this.renderer.clear(true, true, true);

            const camera = this.getActiveCamera(1);

            if (!this.cameraOverrides[1]) {
                this.updateCamera(camera, this.player1);
            }

            this.renderer.render(this.scene, camera);

            const view = this.dialogueViews[1];

            if (view?.scene && view?.camera) {
                this.renderer.clearDepth();
                this.renderer.render(view.scene, view.camera);
            }

            return;
        }

        this.renderer.setScissorTest(true);

        this.renderViewport(1, 0, leftWidth, height);
        this.renderViewport(2, leftWidth, rightWidth, height);

        this.renderer.setScissorTest(false);
    }
}
