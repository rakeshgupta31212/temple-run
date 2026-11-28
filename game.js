import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 100);

const camera = new THREE.PerspectiveCamera(
    65, innerWidth / innerHeight, 0.1, 200
);
camera.position.set(0, 5, 9);
camera.lookAt(0, 1, -8);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x335522, 2));

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(-5, 10, 5);
light.castShadow = true;
scene.add(light);

const material = color =>
    new THREE.MeshStandardMaterial({color});

const ground = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.3, 150),
    material(0x98734b)
);
ground.position.set(0, -0.2, -50);
scene.add(ground);

const lanes = [-2.3, 0, 2.3];
let lane = 1;
let score = 0;
let coins = 0;
let running = false;
let speed = 18;
let jumpY = 0;
let jumpV = 0;
let slideTime = 0;

const player = new THREE.Group();
scene.add(player);
player.position.z = 2;

const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1, 0.4),
    material(0x1678dd)
);
body.position.y = 1.1;
player.add(body);

const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    material(0xffcc99)
);
head.position.y = 1.85;
player.add(head);

const objects = [];

function addObject(type, laneNo, z) {
    let mesh;

    if (type === "coin") {
        mesh = new THREE.Mesh(
            new THREE.TorusGeometry(0.35, 0.12, 10, 20),
            new THREE.MeshStandardMaterial({
                color: 0xffd700,
                metalness: 0.6
            })
        );
        mesh.position.y = 1.2;
    } else {
        mesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.2, 1.2, 0.8),
            material(0x8b4513)
        );
        mesh.position.y = 0.6;
    }

    mesh.position.x = lanes[laneNo];
    mesh.position.z = z;
    scene.add(mesh);

    objects.push({mesh, type});
}

function makeTrees() {
    for (let z = 5; z > -100; z -= 8) {
        for (let x of [-6, 6]) {
            const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.2, 0.3, 2),
                material(0x654321)
            );

            trunk.position.set(x, 1, z);
            scene.add(trunk);

            const leaves = new THREE.Mesh(
                new THREE.ConeGeometry(1.3, 3, 8),
                material(0x176b32)
            );

            leaves.position.set(x, 3, z);
            scene.add(leaves);
        }
    }
}

makeTrees();

function resetWorld() {
    objects.forEach(o => scene.remove(o.mesh));
    objects.length = 0;

    for (let z = -15; z > -100; z -= 12) {
        addObject("obstacle", Math.floor(Math.random()*3), z);
        addObject("coin", Math.floor(Math.random()*3), z-4);
    }
}

function startGame() {
    resetWorld();
    lane = 1;
    player.position.set(0, 0, 2);
    score = 0;
    coins = 0;
    speed = 18;
    jumpY = 0;
    jumpV = 0;
    slideTime = 0;
    running = true;

    document.getElementById("menu").style.display = "none";
}

document.getElementById("startBtn").onclick = startGame;

function moveLeft() {
    if (running) lane = Math.max(0, lane - 1);
}

function moveRight() {
    if (running) lane = Math.min(2, lane + 1);
}

function jump() {
    if (running && jumpY === 0) jumpV = 9;
}

function slide() {
    if (running && jumpY === 0) slideTime = 0.7;
}

document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") moveLeft();
    if (e.key === "ArrowRight") moveRight();
    if (e.key === "ArrowUp") jump();
    if (e.key === "ArrowDown") slide();
});

let previous = performance.now();

function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - previous) / 1000, 0.04);
    previous = now;

    if (running) {
        score += dt * speed;
        speed = Math.min(28, speed + dt * 0.1);

        document.getElementById("score").textContent =
            Math.floor(score);

        document.getElementById("coins").textContent = coins;

        player.position.x +=
            (lanes[lane] - player.position.x) * dt * 12;

        if (jumpV !== 0 || jumpY > 0) {
            jumpY += jumpV * dt;
            jumpV -= 24 * dt;

            if (jumpY <= 0) {
                jumpY = 0;
                jumpV = 0;
            }
        }

        if (slideTime > 0) slideTime -= dt;

        player.position.y = jumpY;
        body.scale.y = slideTime > 0 ? 0.5 : 1;
        body.position.y = slideTime > 0 ? 0.65 : 1.1;
        head.position.y = slideTime > 0 ? 1.1 : 1.85;

        for (let i = objects.length - 1; i >= 0; i--) {
            const o = objects[i];

            o.mesh.position.z += speed * dt;

            if (o.type === "coin") {
                o.mesh.rotation.y += dt * 5;
            }

            if (
                Math.abs(o.mesh.position.z - 2) < 0.8 &&
                Math.abs(o.mesh.position.x - player.position.x) < 0.8
            ) {
                if (o.type === "coin") {
                    coins++;
                    scene.remove(o.mesh);
                    objects.splice(i, 1);
                    continue;
                }

                if (jumpY < 1) {
                    running = false;
                    document.getElementById("menu").style.display = "flex";
                    document.querySelector("#menu h1").textContent = "GAME OVER";
                    document.querySelector("#menu p").textContent =
                        "Your Score: " + Math.floor(score);
                    document.getElementById("startBtn").textContent =
                        "PLAY AGAIN";
                }
            }

            if (o.mesh.position.z > 10) {
                scene.remove(o.mesh);
                objects.splice(i, 1);
            }
        }

        if (objects.length < 12) {
            const l = Math.floor(Math.random() * 3);
            addObject("obstacle", l, -100);
            addObject("coin", Math.floor(Math.random()*3), -105);
        }
    }

    camera.position.x +=
        (player.position.x * 0.2 - camera.position.x) * dt * 2;

    camera.lookAt(player.position.x * 0.1, 1, -8);

    renderer.render(scene, camera);
}

animate(performance.now());

window.addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});