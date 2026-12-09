
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function createWorld() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202630);

    const loader = new GLTFLoader();

    try {
        const gltf = await loader.loadAsync('/models/Mapa/CASINO.glb');
        const casino = gltf.scene;

        casino.name = 'CasinoMap';
        casino.scale.setScalar(0.08);
        casino.position.y += 5.871095;

        casino.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        scene.add(casino);
        casino.updateMatrixWorld(true);

        // Objetos del mapa que deben bloquear el movimiento.
        const collisionNames = [
            'mesa',
            'maquinaInutil',
            'latasSospechosas',
            ...Array.from({ length: 10 }, (_, i) => `tabu${i + 1}`)
        ];

        scene.userData.staticColliders = [];

        for (const name of collisionNames) {
            const object = casino.getObjectByName(name);

            if (!object) {
                console.warn(`[COLISIONES] No encontrado: ${name}`);
                continue;
            }

            const box = new THREE.Box3().setFromObject(object);

            if (box.isEmpty()) {
                console.warn(`[COLISIONES] Caja vacía: ${name}`);
                continue;
            }

            scene.userData.staticColliders.push({
                minX: box.min.x,
                maxX: box.max.x,
                minZ: box.min.z,
                maxZ: box.max.z,
                name
            });

            console.log(`[COLISIONES] Registrado: ${name}`, {
                minX: box.min.x,
                maxX: box.max.x,
                minZ: box.min.z,
                maxZ: box.max.z
            });
        }

        console.log(
            `[COLISIONES] Total de objetos registrados: ${scene.userData.staticColliders.length}`
        );

        scene.userData.worldBounds = {
            minX: -12.756,
            maxX: 12.483
        };

        console.log('Mapa del casino cargado correctamente.');

    } catch (error) {
        console.error('Error al cargar CASINO.glb:', error);
        throw error;
    }

    const hemisphereLight = new THREE.HemisphereLight(
        0xffffff,
        0x424958,
        2
    );
    scene.add(hemisphereLight);

    const directionalLight = new THREE.DirectionalLight(
        0xffffff,
        2.5
    );
    directionalLight.position.set(8, 12, 6);
    directionalLight.castShadow = false;
    scene.add(directionalLight);

    return scene;
}
