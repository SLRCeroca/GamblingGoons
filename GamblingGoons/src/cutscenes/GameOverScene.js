import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as CANNON from 'cannon-es';

export class GameOverScene {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x030711);

        this.camera = new THREE.PerspectiveCamera(
            45,
            window.innerWidth / window.innerHeight,
            0.1,
            200
        );

        // CONFIGURACIÓN DE LA ESCENA
        // Estos valores seguramente habrá que ajustarlos
        // cuando podamos comprobar el modelo del muelle.
        this.config = {
            waterY: 0,
            waterSize: 200,
            spawnHeight: 18,
            sinkDepth: 7,
            characterScale: 2,

            cameraPosition: new THREE.Vector3(0, 5, 14),
            cameraTarget: new THREE.Vector3(0, 1, 0)
        };

        this.camera.position.copy(this.config.cameraPosition);
        this.camera.lookAt(this.config.cameraTarget);

        this.loader = new GLTFLoader();

        this.models = {};
        this.bodies = {};
        this.fallStarted = false;
        this.finishedCharacters = new Set();
        this.splashedCharacters = new Set();
        this.splashParticles = [];
        this.waterRipples = [];

        this.world = new CANNON.World({
            gravity: new CANNON.Vec3(0, -9.82, 0)
        });

        this.world.solver.iterations = 10;
        this.world.allowSleep = true;

        this.createLighting();
        this.createWater();
    }

    createLighting() {
        const ambient = new THREE.AmbientLight(
            0xffffff,
            0.65
        );

        this.scene.add(ambient);

        const moonLight = new THREE.DirectionalLight(
            0x9bbaff,
            2
        );

        moonLight.position.set(-5, 12, 6);
        moonLight.castShadow = true;

        this.scene.add(moonLight);

        const fillLight = new THREE.PointLight(
            0x6688cc,
            35,
            35
        );

        fillLight.position.set(0, 5, 0);
        this.scene.add(fillLight);
    }

    createWater() {
        const geometry = new THREE.PlaneGeometry(
            this.config.waterSize,
            this.config.waterSize
        );

        const material = new THREE.MeshPhysicalMaterial({
            color: 0x102c48,
            roughness: 0.2,
            metalness: 0.25,
            transparent: true,
            opacity: 0.88,
            clearcoat: 0.8,
            clearcoatRoughness: 0.15,
            side: THREE.DoubleSide
        });

        this.water = new THREE.Mesh(geometry, material);

        this.water.rotation.x = -Math.PI / 2;
        this.water.position.y = this.config.waterY;

        this.water.receiveShadow = true;

        this.scene.add(this.water);
    }

    async loadEnvironment() {
        const gltf = await this.loader.loadAsync(
            '/models/Mapa/muelle.glb'
        );

        this.environment = gltf.scene;
        // Ajuste de orientación y distancia del muelle.
        this.environment.rotation.y = Math.PI / 2;
        this.environment.position.set(0, -1.5, -10);

        this.environment.traverse(object => {
            if (!object.isMesh) return;

            object.castShadow = true;
            object.receiveShadow = true;
        });

        this.scene.add(this.environment);
    }

    async loadCharacter(id, modelPath, position) {
        const gltf = await this.loader.loadAsync(modelPath);
        const model = gltf.scene;

        // Normalizar la altura del personaje.
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());

        if (size.y > 0) {
            model.scale.multiplyScalar(
                this.config.characterScale / size.y
            );
        }

        // Centrar el modelo y colocar su origen en los pies.
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = scaledBox.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;

        const finalBox = new THREE.Box3().setFromObject(model);
        model.position.y -= finalBox.min.y;

        model.traverse(object => {
            if (!object.isMesh) return;

            object.castShadow = true;
            object.receiveShadow = true;
        });

        // Grupo cuyo origen coincide con el centro físico.
        const pivot = new THREE.Group();

        pivot.position.set(
            position.x,
            this.config.spawnHeight + 0.9,
            position.z
        );

        // El modelo tiene 2 unidades de altura:
        // desplazamos sus pies debajo del centro del cuerpo.
        model.position.y -= 0.9;

        pivot.add(model);
        this.scene.add(pivot);

        this.models[id] = pivot;

        // Cuerpo físico aproximado al volumen del personaje.
        const body = new CANNON.Body({
            mass: 0,
            shape: new CANNON.Box(
                new CANNON.Vec3(0.32, 0.85, 0.28)
            ),
            position: new CANNON.Vec3(
                position.x,
                this.config.spawnHeight + 0.9,
                position.z
            ),
            linearDamping: 0.03,
            angularDamping: 0.12
        });

        body.allowSleep = false;
        body.fixedRotation = false;

        this.world.addBody(body);
        this.bodies[id] = body;
    }

    async load() {
        await this.loadEnvironment();

        await Promise.all([
            this.loadCharacter(
                'goon1',
                '/models/Personajes/Rojo.glb',
                { x: -1.5, z: 0 }
            ),

            this.loadCharacter(
                'goon2',
                '/models/Personajes/Negro.glb',
                { x: 1.5, z: 0 }
            )
        ]);
    }

    startFall() {
        if (this.fallStarted) return;

        this.fallStarted = true;

        for (const body of Object.values(this.bodies)) {
            body.type = CANNON.Body.DYNAMIC;
            body.mass = 1;
            body.updateMassProperties();

            body.angularVelocity.set(
                (Math.random() - 0.5) * 1.8,
                (Math.random() - 0.5) * 1.2,
                (Math.random() - 0.5) * 1.8
            );

            body.wakeUp();
        }
    }

    createSplash(position, intensity = 1) {
        const particleCount = Math.floor(18 * intensity);

        // Partículas de agua.
        for (let i = 0; i < particleCount; i++) {
            const mesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.045, 6, 6),
                new THREE.MeshBasicMaterial({
                    color: 0x8acde8,
                    transparent: true,
                    opacity: 0.85
                })
            );

            mesh.position.copy(position);
            mesh.position.y = this.config.waterY + 0.05;

            this.scene.add(mesh);

            const angle = Math.random() * Math.PI * 2;
            const speed = 1.5 + Math.random() * 3.5;

            this.splashParticles.push({
                mesh,
                velocity: new THREE.Vector3(
                    Math.cos(angle) * speed,
                    2 + Math.random() * 4,
                    Math.sin(angle) * speed
                ),
                life: 0.7 + Math.random() * 0.4
            });
        }

        // Onda circular sobre el agua.
        const ripple = new THREE.Mesh(
            new THREE.TorusGeometry(0.35, 0.035, 6, 32),
            new THREE.MeshBasicMaterial({
                color: 0x9bdcf5,
                transparent: true,
                opacity: 0.8,
                side: THREE.DoubleSide
            })
        );

        ripple.rotation.x = -Math.PI / 2;
        ripple.position.set(
            position.x,
            this.config.waterY + 0.035,
            position.z
        );

        this.scene.add(ripple);

        this.waterRipples.push({
            mesh: ripple,
            life: 1
        });
    }

    updateWaterEffects(delta) {
        // Partículas.
        for (let i = this.splashParticles.length - 1; i >= 0; i--) {
            const particle = this.splashParticles[i];

            particle.life -= delta;

            particle.velocity.y -= 9.82 * delta;

            particle.mesh.position.addScaledVector(
                particle.velocity,
                delta
            );

            particle.mesh.material.opacity = Math.max(
                0,
                Math.min(1, particle.life)
            );

            if (particle.life <= 0) {
                this.scene.remove(particle.mesh);
                particle.mesh.geometry.dispose();
                particle.mesh.material.dispose();

                this.splashParticles.splice(i, 1);
            }
        }

        // Ondas.
        for (let i = this.waterRipples.length - 1; i >= 0; i--) {
            const ripple = this.waterRipples[i];

            ripple.life -= delta;

            const progress = 1 - ripple.life;

            ripple.mesh.scale.setScalar(
                1 + progress * 5
            );

            ripple.mesh.material.opacity = Math.max(
                0,
                ripple.life * 0.8
            );

            if (ripple.life <= 0) {
                this.scene.remove(ripple.mesh);
                ripple.mesh.geometry.dispose();
                ripple.mesh.material.dispose();

                this.waterRipples.splice(i, 1);
            }
        }
    }

    update(delta) {
        if (!this.world) return;

        if (this.fallStarted) {
            const fixedTimeStep = 1 / 60;

            this.world.step(
                fixedTimeStep,
                Math.min(delta, 0.1),
                5
            );
        }

        for (const [id, body] of Object.entries(this.bodies)) {
            const model = this.models[id];

            if (!model || this.finishedCharacters.has(id)) {
                continue;
            }

            // Detectar la entrada del personaje en el agua.
            if (
                !this.splashedCharacters.has(id) &&
                body.position.y <= this.config.waterY + 0.85
            ) {
                this.splashedCharacters.add(id);

                const impactSpeed = Math.abs(body.velocity.y);

                this.createSplash(
                    new THREE.Vector3(
                        body.position.x,
                        this.config.waterY,
                        body.position.z
                    ),
                    THREE.MathUtils.clamp(impactSpeed / 7, 0.7, 1.5)
                );

                // Un pequeño impulso al entrar en el agua.
                body.applyImpulse(
                    new CANNON.Vec3(0, 1.8, 0),
                    body.position
                );
            }

            // Resistencia del agua al estar sumergido.
            if (body.position.y < this.config.waterY + 0.4) {
                body.applyForce(
                    new CANNON.Vec3(0, 7.5, 0),
                    body.position
                );

                body.velocity.x *= 0.985;
                body.velocity.z *= 0.985;
                body.velocity.y *= 0.99;

                body.angularVelocity.scale(
                    0.99,
                    body.angularVelocity
                );
            }

            // Sincronizar el grupo visual con el cuerpo físico.
            model.position.set(
                body.position.x,
                body.position.y,
                body.position.z
            );

            model.quaternion.set(
                body.quaternion.x,
                body.quaternion.y,
                body.quaternion.z,
                body.quaternion.w
            );

            // Ocultar cuando se haya hundido suficientemente.
            if (
                body.position.y <
                this.config.waterY - this.config.sinkDepth
            ) {
                model.visible = false;
                this.finishedCharacters.add(id);
            }
        }

        this.updateWaterEffects(delta);
    }

    areCharactersFinished() {
        return this.finishedCharacters.size === 2;
    }

    resize() {
        this.camera.aspect =
            window.innerWidth / window.innerHeight;

        this.camera.updateProjectionMatrix();
    }

    dispose() {
        for (const body of Object.values(this.bodies)) {
            this.world.removeBody(body);
        }

        this.scene.traverse(object => {
            if (!object.isMesh) return;

            object.geometry?.dispose();

            const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            materials.forEach(material => material.dispose());
        });

        this.models = {};
        this.bodies = {};
    }
}