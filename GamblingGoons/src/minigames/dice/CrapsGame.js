
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class CrapsGame {
    constructor({
        scene,
        gameState,
        player,
        ui,
        dice,
        dicePositions,

        diceSize = 0.16,
        tableCenter = new THREE.Vector3(),
        tableRotation = 0,
        trayWidth = 1.5,
        trayDepth = 1.0,
        floorY = null
    }) {
        this.scene = scene;
        this.gameState = gameState;
        this.player = player;
        this.ui = ui;

        this.dice = dice;
        this.dicePositions = dicePositions.map(p => p.clone());

        this.diceSize = diceSize;
        this.tableCenter = tableCenter.clone();
        this.tableRotation = tableRotation;
        this.trayWidth = trayWidth;
        this.trayDepth = trayDepth;

        this.floorY = floorY ?? (
            this.dicePositions.reduce(
                (sum, position) => sum + position.y,
                0
            ) / this.dicePositions.length
            - diceSize / 2
        );

        this.state = 'idle';

        this.bet = 0;
        this.point = null;

        this.lastRoll = null;
        this.result = null;

        this.rolling = false;
        this.settled = false;

        this.physicsStep = 1 / 60;
        this.physicsAccumulator = 0;

        this.rollElapsed = 0;
        this.maxRollDuration = 10;
        this.stableElapsed = 0;
        this.stableDuration = 0.45;

        this.world = null;
        this.dieBodies = [];

        this.resultDelayTimeout = null;

        // Correspondencia comprobada con el modelo 3D.
        // No cambiar: el usuario ha verificado estos valores.
        this.faceValues = {
            '+Y': 1,
            '-Y': 4,
            '+X': 3,
            '-X': 6,
            '+Z': 2,
            '-Z': 5
        };

        this.createPhysicsWorld();
    }

    getMoney() {
        return this.gameState?.money ?? 0;
    }

    updateMoney(amount) {
        if (typeof this.gameState?.setMoney === 'function') {
            this.gameState.setMoney(amount);
        } else {
            this.gameState.money = amount;
            this.gameState.updateHUD?.();
        }
    }


    recordCrapsStats(result, bet, payout = 0) {
        const statsGroups = [
            this.gameState?.dailyStats?.craps,
            this.gameState?.totalStats?.craps
        ];

        for (const stats of statsGroups) {
            if (!stats) continue;

            if (result === 'start') {
                stats.gamesPlayed = (stats.gamesPlayed ?? 0) + 1;
                stats.wagered = (stats.wagered ?? 0) + bet;
                stats.biggestBet = Math.max(
                    stats.biggestBet ?? 0,
                    bet
                );
            }

            if (result === 'win' || result === 'loss') {
                stats.returned = (stats.returned ?? 0) + payout;

                if (result === 'win') {
                    stats.wins = (stats.wins ?? 0) + 1;
                } else {
                    stats.losses = (stats.losses ?? 0) + 1;
                }

                stats.biggestPrize = Math.max(
                    stats.biggestPrize ?? 0,
                    payout
                );
            }
        }
    }


    createPhysicsWorld() {
        this.world = new CANNON.World({
            gravity: new CANNON.Vec3(0, -9.82, 0)
        });

        this.world.allowSleep = true;
        this.world.solver.iterations = 15;
        this.world.solver.tolerance = 0.001;

        this.world.defaultContactMaterial.friction = 0.45;
        this.world.defaultContactMaterial.restitution = 0.25;

        const diceMaterial = new CANNON.Material('dice');
        const tableMaterial = new CANNON.Material('table');

        this.world.addContactMaterial(
            new CANNON.ContactMaterial(
                diceMaterial,
                tableMaterial,
                {
                    friction: 0.5,
                    restitution: 0.28
                }
            )
        );

        const tableRotation = new CANNON.Quaternion();

        tableRotation.setFromAxisAngle(
            new CANNON.Vec3(0, 1, 0),
            this.tableRotation
        );

        const floorThickness = 0.12;

        const floorBody = new CANNON.Body({
            mass: 0,
            material: tableMaterial,
            shape: new CANNON.Box(
                new CANNON.Vec3(
                    this.trayWidth / 2,
                    floorThickness / 2,
                    this.trayDepth / 2
                )
            ),
            position: new CANNON.Vec3(
                this.tableCenter.x,
                this.floorY - floorThickness / 2,
                this.tableCenter.z
            ),
            quaternion: tableRotation
        });

        this.world.addBody(floorBody);

        const wallHeight = 0.8;
        const wallThickness = 0.10;

        const wallConfigs = [
            {
                x: 0,
                z: -this.trayDepth / 2,
                width: this.trayWidth,
                depth: wallThickness
            },
            {
                x: 0,
                z: this.trayDepth / 2,
                width: this.trayWidth,
                depth: wallThickness
            },
            {
                x: -this.trayWidth / 2,
                z: 0,
                width: wallThickness,
                depth: this.trayDepth
            },
            {
                x: this.trayWidth / 2,
                z: 0,
                width: wallThickness,
                depth: this.trayDepth
            }
        ];

        for (const wall of wallConfigs) {
            const localOffset = new CANNON.Vec3(
                wall.x,
                wallHeight / 2,
                wall.z
            );

            tableRotation.vmult(localOffset, localOffset);

            const wallBody = new CANNON.Body({
                mass: 0,
                material: tableMaterial,
                shape: new CANNON.Box(
                    new CANNON.Vec3(
                        wall.width / 2,
                        wallHeight / 2,
                        wall.depth / 2
                    )
                ),
                position: new CANNON.Vec3(
                    this.tableCenter.x + localOffset.x,
                    this.floorY + wallHeight / 2,
                    this.tableCenter.z + localOffset.z
                ),
                quaternion: tableRotation
            });

            this.world.addBody(wallBody);
        }

        const halfSize = this.diceSize / 2;

        for (let i = 0; i < this.dice.length; i++) {
            const die = this.dice[i];

            const body = new CANNON.Body({
                mass: 0.2,
                material: diceMaterial,
                shape: new CANNON.Box(
                    new CANNON.Vec3(
                        halfSize,
                        halfSize,
                        halfSize
                    )
                ),
                position: new CANNON.Vec3(
                    this.dicePositions[i].x,
                    this.dicePositions[i].y,
                    this.dicePositions[i].z
                ),
                quaternion: new CANNON.Quaternion(
                    die.quaternion.x,
                    die.quaternion.y,
                    die.quaternion.z,
                    die.quaternion.w
                ),
                linearDamping: 0.18,
                angularDamping: 0.22,
                allowSleep: true,
                sleepSpeedLimit: 0.08,
                sleepTimeLimit: 0.5
            });

            body.updateMassProperties();

            this.world.addBody(body);
            this.dieBodies.push(body);
        }

        this.resetDice();
    }

    startGame(bet = 50) {
        if (this.state !== 'idle') return;
        if (!Number.isInteger(bet) || bet <= 0) return;

        if (this.getMoney() < bet) {
            console.warn('No tienes suficiente dinero.');
            return;
        }

        this.bet = bet;
        this.point = null;
        this.lastRoll = null;
        this.result = null;
        this.settled = false;

        this.updateMoney(this.getMoney() - bet);

        this.recordCrapsStats('start', bet);

        this.state = 'playing';

        this.resetDice();

        this.ui.showGame({
            bet: this.bet,
            point: null,
            total: null,
            diceValues: null,
            message: 'TIRADA DE SALIDA',
            canRoll: true
        });
    }

    resetDice() {
        this.rolling = false;
        this.rollElapsed = 0;
        this.stableElapsed = 0;
        this.physicsAccumulator = 0;

        this.dice.forEach((die, index) => {
            const body = this.dieBodies[index];
            if (!body) return;

            const position = this.dicePositions[index];

            die.position.copy(position);
            die.rotation.set(0, 0, 0);

            body.position.set(
                position.x,
                position.y,
                position.z
            );

            body.quaternion.set(
                die.quaternion.x,
                die.quaternion.y,
                die.quaternion.z,
                die.quaternion.w
            );

            body.velocity.set(0, 0, 0);
            body.angularVelocity.set(0, 0, 0);

            body.force.set(0, 0, 0);
            body.torque.set(0, 0, 0);

            body.wakeUp();
        });
    }

    roll() {
        if (
            this.state !== 'playing' ||
            this.rolling ||
            this.settled
        ) {
            return;
        }

        this.rolling = true;
        this.rollElapsed = 0;
        this.stableElapsed = 0;
        this.lastRoll = null;

        this.dieBodies.forEach((body, index) => {
            const position = this.dicePositions[index];

            body.position.set(
                position.x,
                position.y + 0.025,
                position.z
            );

            body.velocity.set(
                (Math.random() - 0.5) * 2.8,
                2.2 + Math.random() * 1.3,
                (Math.random() - 0.5) * 2.8
            );

            body.angularVelocity.set(
                (Math.random() - 0.5) * 18,
                (Math.random() - 0.5) * 18,
                (Math.random() - 0.5) * 18
            );

            body.force.set(0, 0, 0);
            body.torque.set(0, 0, 0);

            body.wakeUp();
        });

        this.ui.hideForRoll();
    }

    update(deltaTime) {
        if (!this.world) return;

        if (this.rolling) {
            this.updatePhysics(deltaTime);
        }
    }

    updatePhysics(deltaTime) {
        const safeDelta = Math.min(deltaTime, 0.1);

        this.physicsAccumulator += safeDelta;
        this.rollElapsed += safeDelta;

        while (this.physicsAccumulator >= this.physicsStep) {
            this.world.step(this.physicsStep);
            this.physicsAccumulator -= this.physicsStep;
        }

        this.dice.forEach((die, index) => {
            const body = this.dieBodies[index];

            die.position.set(
                body.position.x,
                body.position.y,
                body.position.z
            );

            die.quaternion.set(
                body.quaternion.x,
                body.quaternion.y,
                body.quaternion.z,
                body.quaternion.w
            );
        });

        const allStable = this.dieBodies.every(body => {
            const linearSpeed = body.velocity.length();
            const angularSpeed = body.angularVelocity.length();

            return (
                linearSpeed < 0.08 &&
                angularSpeed < 0.12
            );
        });

        if (allStable) {
            this.stableElapsed += safeDelta;
        } else {
            this.stableElapsed = 0;
        }

        if (
            this.stableElapsed >= this.stableDuration ||
            this.rollElapsed >= this.maxRollDuration
        ) {
            this.finishPhysicalRoll();
        }
    }

    getTopFaceValue(body) {
        const faces = [
            {
                normal: new CANNON.Vec3(0, 1, 0),
                value: this.faceValues['+Y']
            },
            {
                normal: new CANNON.Vec3(0, -1, 0),
                value: this.faceValues['-Y']
            },
            {
                normal: new CANNON.Vec3(1, 0, 0),
                value: this.faceValues['+X']
            },
            {
                normal: new CANNON.Vec3(-1, 0, 0),
                value: this.faceValues['-X']
            },
            {
                normal: new CANNON.Vec3(0, 0, 1),
                value: this.faceValues['+Z']
            },
            {
                normal: new CANNON.Vec3(0, 0, -1),
                value: this.faceValues['-Z']
            }
        ];

        let highestDot = -Infinity;
        let result = 1;

        for (const face of faces) {
            const worldNormal = new CANNON.Vec3();

            body.quaternion.vmult(
                face.normal,
                worldNormal
            );

            const dot = worldNormal.y;

            if (dot > highestDot) {
                highestDot = dot;
                result = face.value;
            }
        }

        return result;
    }

    finishPhysicalRoll() {
        if (!this.rolling) return;

        this.rolling = false;

        const die1 = this.getTopFaceValue(this.dieBodies[0]);
        const die2 = this.getTopFaceValue(this.dieBodies[1]);

        this.lastRoll = {
            die1,
            die2,
            total: die1 + die2
        };

        console.log(
            `Dados físicos: ${die1} + ${die2} = ${die1 + die2}`
        );

        this.resultDelayTimeout = setTimeout(() => {
            this.resultDelayTimeout = null;

            if (this.state !== 'playing') return;

            this.resolveRoll();
        }, 1000);
    }

    resolveRoll() {
        const { die1, die2, total } = this.lastRoll;

        // COME-OUT ROLL: primera tirada.
        if (this.point === null) {
            // 7 u 11: victoria inmediata.
            if (total === 7 || total === 11) {
                this.finishGame('win', '¡HAS GANADO!');
                return;
            }

            // 2, 3 o 12: derrota inmediata.
            if (
                total === 2 ||
                total === 3 ||
                total === 12
            ) {
                this.finishGame('loss', 'CRAPS. HAS PERDIDO.');
                return;
            }

            // 4, 5, 6, 8, 9 o 10: se establece el Point.
            this.point = total;

            this.ui.showGame({
                bet: this.bet,
                point: this.point,
                total,
                diceValues: [die1, die2],
                message: `PUNTO ESTABLECIDO: ${this.point}`,
                canRoll: true
            });

            return;
        }

        // Segunda fase: hay que repetir el Point antes de sacar un 7.
        if (total === this.point) {
            this.finishGame('win', '¡HAS REPETIDO EL PUNTO!');
            return;
        }

        if (total === 7) {
            this.finishGame('loss', 'SEVEN OUT. HAS PERDIDO.');
            return;
        }

        this.ui.showGame({
            bet: this.bet,
            point: this.point,
            total,
            diceValues: [die1, die2],
            message: `SIGUE BUSCANDO EL ${this.point}`,
            canRoll: true
        });
    }

    finishGame(result, message) {
        if (this.settled) return;

        this.result = result;
        this.state = 'finished';
        this.settled = true;

        // Pass Line paga 1:1.
        // La apuesta ya se descontó al empezar.
        // Por eso, al ganar se devuelve la apuesta más el beneficio.
        const payout = result === 'win'
            ? this.bet * 2
            : 0;

        this.updateMoney(this.getMoney() + payout);
        this.recordCrapsStats(result, this.bet, payout);

        console.log('Resultado de Craps:', result);
        console.log('Última tirada:', this.lastRoll);
        console.log('Premio:', payout);
        console.log('Dinero restante:', this.getMoney());

        this.ui.showResult({
            message,
            bet: this.bet,
            total: this.lastRoll.total,
            diceValues: [
                this.lastRoll.die1,
                this.lastRoll.die2
            ],
            payout,
            money: this.getMoney()
        });
    }

    endGame() {
        this.resetDice();

        if (this.resultDelayTimeout !== null) {
            clearTimeout(this.resultDelayTimeout);
            this.resultDelayTimeout = null;
        }

        if (this.world) {
            for (const body of this.dieBodies) {
                this.world.removeBody(body);
            }

            this.dieBodies.length = 0;
            this.world = null;
        }


        this.state = 'idle';
        this.bet = 0;
        this.point = null;
        this.lastRoll = null;
        this.result = null;
        this.settled = false;
    }
}
