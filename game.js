let renderer, scene, camera, sunLight, ambLight;
let state = "menu"; // menu | showroom | race | paused
let selectedCarIdx = 0;
let selectedMapIdx = 0;
let selectedMode = "free";
let weatherType = "sun";
let timeType = "day";
let gfxQuality = "medium";
let controlType = "buttons";
let cameraMode = 0; // 0: Chase, 1: Cockpit, 2: Hood
let lightsOn = true;
let indicatorDir = 0;

let cash = parseInt(localStorage.getItem("ud3d_cash") || "50000", 10);
let ownedCars = JSON.parse(localStorage.getItem("ud3d_owned") || "[0]");
let carColors = JSON.parse(localStorage.getItem("ud3d_colors") || "{}");

let showroomGroup, showroomCar, showroomAngle = 0.6, showroomZoom = 6.2;
let raceCar, currentMap, rainPoints, smokeParticles = [];
let aiOpponents = [];

let speed = 0, nitro = 100, steeringAngle = 0, raceTimer = 0, lap = 1, cpIdx = 0;
let dayTimeVal = 0.25;
let keys = { left: false, right: false, gas: false, brake: false, handbrake: false, nitro: false };
let tiltSteer = 0;

function initThree() {
  const canvas = document.getElementById("gameCanvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.FogExp2(0x87ceeb, 0.0018);

  camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 900);

  ambLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.85);
  scene.add(ambLight);

  sunLight = new THREE.DirectionalLight(0xffffff, 1.3);
  sunLight.position.set(40, 80, 30);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  scene.add(sunLight);

  setupShowroom();
  populateMenus();
  bindInputs();
  updateCashUI();
  setDayNight("day");

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(gameLoop);
}

function setupShowroom() {
  showroomGroup = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 5.4, 0.3, 40),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 })
  );
  floor.position.y = -0.15;
  floor.receiveShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.9, 0.06, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  ring.rotation.x = Math.PI / 2;
  showroomGroup.add(floor, ring);
  scene.add(showroomGroup);
  rebuildShowroomCar();
}

function rebuildShowroomCar() {
  if (showroomCar) showroomGroup.remove(showroomCar.group);
  const col = carColors[selectedCarIdx] || CAR_DATA[selectedCarIdx].defaultColor;
  showroomCar = buildCarMesh(selectedCarIdx, col);
  showroomGroup.add(showroomCar.group);
  updateCarMenuUI();
}

function updateCarMenuUI() {
  const s = CAR_DATA[selectedCarIdx];
  const owned = ownedCars.includes(selectedCarIdx);
  document.getElementById("carName").textContent = s.name;
  document.getElementById("carEngine").textContent = s.engine;
  document.getElementById("barSpeed").style.width = Math.min(100, (s.topSpeed / 430) * 100) + "%";
  document.getElementById("barAccel").style.width = s.accel + "%";
  document.getElementById("barHandle").style.width = s.handle + "%";
  const btn = document.getElementById("selectCarBtn");
  btn.textContent = owned ? "Select & Race ▶" : `Buy Car ($${s.price.toLocaleString()})`;
}

function updateCashUI() {
  localStorage.setItem("ud3d_cash", cash);
  document.getElementById("cashDisplay").textContent = `Cash: $${cash.toLocaleString()}`;
  document.getElementById("carCash").textContent = `Cash: $${cash.toLocaleString()}`;
}

function populateMenus() {
  const sw = document.getElementById("colorSwatches");
  sw.innerHTML = "";
  CAR_COLORS.forEach(hex => {
    const d = document.createElement("div");
    d.className = "swatch";
    d.style.background = hex;
    d.onclick = () => {
      carColors[selectedCarIdx] = hex;
      localStorage.setItem("ud3d_colors", JSON.stringify(carColors));
      if (showroomCar) showroomCar.paintMat.color.set(hex);
    };
    sw.appendChild(d);
  });
  const ml = document.getElementById("modeList");
  ml.innerHTML = "";
  GAME_MODES.forEach(m => {
    const c = document.createElement("div");
    c.className = "card-opt" + (m.id === selectedMode ? " selected" : "");
    c.innerHTML = `<h4>${m.name}</h4><p>${m.desc}</p>`;
    c.onclick = () => {
      selectedMode = m.id;
      populateMenus();
      showScreen("mapMenu");
    };
    ml.appendChild(c);
  });

  const mpl = document.getElementById("mapList");
  mpl.innerHTML = "";
  MAP_DATA.forEach(mp => {
    const c = document.createElement("div");
    c.className = "card-opt" + (mp.id === selectedMapIdx ? " selected" : "");
    c.innerHTML = `<h4>${mp.name}</h4><p>${mp.desc}</p>`;
    c.onclick = () => {
      selectedMapIdx = mp.id;
      populateMenus();
    };
    mpl.appendChild(c);
  });
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(el => el.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  document.getElementById("hud").classList.add("hidden");
  stopEngineSound();
  if (id === "carMenu") {
    state = "showroom";
    showroomGroup.visible = true;
    if (currentMap) { scene.remove(currentMap.mapGroup); currentMap = null; }
    if (raceCar) { scene.remove(raceCar.group); raceCar = null; }
    rebuildShowroomCar();
  } else {
    state = "menu";
  }
}

function openRaceQuick() {
  if (!ownedCars.includes(selectedCarIdx)) selectedCarIdx = 0;
  startRace();
}

function changeCar(dir) {
  selectedCarIdx = (selectedCarIdx + dir + CAR_DATA.length) % CAR_DATA.length;
  rebuildShowroomCar();
}

function zoomShowroom(delta) {
  showroomZoom = Math.max(4.0, Math.min(10.0, showroomZoom + delta));
}

function selectAndRace() {
  const s = CAR_DATA[selectedCarIdx];
  if (!ownedCars.includes(selectedCarIdx)) {
    if (cash >= s.price) {
      cash -= s.price;
      ownedCars.push(selectedCarIdx);
      localStorage.setItem("ud3d_owned", JSON.stringify(ownedCars));
      updateCashUI();
      updateCarMenuUI();
      alert(`${s.name} Unlocked!`);
    } else {
      alert(`Need $${(s.price - cash).toLocaleString()} more! Win Circuit, Drag, or Time Trial races to earn Cash.`);
    }
    return;
  }
  showScreen("mapMenu");
}

function startRace() {
  initAudio();
  document.querySelectorAll(".screen").forEach(el => el.classList.remove("active"));
  document.getElementById("hud").classList.remove("hidden");
  showroomGroup.visible = false;

  if (currentMap) scene.remove(currentMap.mapGroup);
  if (raceCar) scene.remove(raceCar.group);
  aiOpponents.forEach(a => scene.remove(a.mesh));
  aiOpponents = [];

  currentMap = buildMapScene(scene, selectedMapIdx);
  const col = carColors[selectedCarIdx] || CAR_DATA[selectedCarIdx].defaultColor;
  raceCar = buildCarMesh(selectedCarIdx, col);
  raceCar.group.position.set(0, 0, 0);
  scene.add(raceCar.group);

  // Spawn AI Opponents in race modes
  if (["circuit", "drag", "career", "multi"].includes(selectedMode)) {
    for (let i = 0; i < (selectedMode === "drag" || selectedMode === "multi" ? 1 : 2); i++) {
      const opp = createTrafficCarMesh(i === 0 ? 0xf43f5e : 0xa855f7);
      opp.position.set(i === 0 ? -4.5 : 4.5, 0, 2);
      scene.add(opp);
      aiOpponents.push({ mesh: opp, speed: 0, maxSpd: 58 + i * 6, wpIdx: 0 });
    }
  }

  speed = 0; nitro = 100; raceTimer = 0; lap = 1; cpIdx = 0;
  setupWeatherFX();
  setDayNight(timeType);
  state = "race";
}

function setupWeatherFX() {
  if (rainPoints) { scene.remove(rainPoints); rainPoints = null; }
  if (weatherType === "rain") {
    const count = gfxQuality === "low" ? 150 : 400;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i] = (Math.random() - 0.5) * 60;
      pos[i + 1] = Math.random() * 25;
      pos[i + 2] = (Math.random() - 0.5) * 60;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.25, transparent: true, opacity: 0.7 }));
    scene.add(rainPoints);
  }
  scene.fog.density = weatherType === "fog" ? 0.015 : (weatherType === "rain" ? 0.004 : 0.0014);
}

function setWeather(v) { weatherType = v; if (state === "race") setupWeatherFX(); }

function setDayNight(v) {
  timeType = v;
  applySky(v === "night" ? 0.85 : 0.25);
}
function applySky(t) {
  const isNight = t > 0.55;
  const sky = isNight ? 0x050914 : (weatherType === "rain" ? 0x475569 : 0x7dd3fc);
  scene.background.setHex(sky);
  scene.fog.color.setHex(sky);
  sunLight.intensity = isNight ? 0.25 : 1.35;
  ambLight.intensity = isNight ? 0.35 : 0.9;
  lightsOn = isNight;
  updateCarLights();
}

function updateCarLights() {
  if (!raceCar) return;
  raceCar.spots.forEach(sp => sp.intensity = lightsOn ? 2.6 : 0);
  raceCar.headMat.emissiveIntensity = lightsOn ? 1.8 : 0.2;
}

function toggleLights() { lightsOn = !lightsOn; updateCarLights(); }
function toggleIndicator(dir) { indicatorDir = (indicatorDir === dir) ? 0 : dir; }
function switchCamera() { cameraMode = (cameraMode + 1) % 3; }

function setGraphics(q) {
  gfxQuality = q;
  renderer.shadowMap.enabled = (q !== "low");
  renderer.setPixelRatio(q === "high" ? Math.min(window.devicePixelRatio, 2) : (q === "medium" ? 1.25 : 0.9));
}

function setControlType(c) {
  controlType = c;
  document.getElementById("steerPad").style.opacity = c === "tilt" ? "0.25" : "1";
}

function togglePause() {
  if (state === "race") {
    state = "paused";
    stopEngineSound();
    document.getElementById("pauseMenu").classList.add("active");
  } else if (state === "paused") {
    state = "race";
    document.getElementById("pauseMenu").classList.remove("active");
  }
}

function restartRace() { document.getElementById("pauseMenu").classList.remove("active"); startRace(); }
function exitToMenu() { showScreen("mainMenu"); }

function spawnSmoke(pos) {
  if (gfxQuality === "low" || smokeParticles.length > 25) return;
  const p = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45 })
  );
  p.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.2, 0));
  scene.add(p);
  smokeParticles.push({ mesh: p, life: 1.0 });
}

function bindInputs() {
  const bindBtn = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (e) => { e.preventDefault(); initAudio(); keys[key] = true; };
    const off = (e) => { e.preventDefault(); keys[key] = false; };
    ["touchstart", "mousedown"].forEach(ev => el.addEventListener(ev, on, { passive: false }));
    ["touchend", "touchcancel", "mouseup", "mouseleave"].forEach(ev => el.addEventListener(ev, off));
  };
  bindBtn("btnLeft", "left");
  bindBtn("btnRight", "right");
  bindBtn("btnGas", "gas");
  bindBtn("btnBrake", "brake");
  bindBtn("btnHandbrake", "handbrake");
  bindBtn("btnNitro", "nitro");

  // 360 Showroom Drag Rotate
  const cvs = document.getElementById("gameCanvas");
  let dragging = false, lastX = 0;
  const startDrag = (x) => { if (state === "showroom") { dragging = true; lastX = x; } };
  const moveDrag = (x) => { if (dragging && state === "showroom") { showroomAngle -= (x - lastX) * 0.01; lastX = x; } };
  cvs.addEventListener("mousedown", e => startDrag(e.clientX));
  window.addEventListener("mousemove", e => moveDrag(e.clientX));
  window.addEventListener("mouseup", () => dragging = false);
  cvs.addEventListener("touchstart", e => startDrag(e.touches[0].clientX), { passive: true });
  cvs.addEventListener("touchmove", e => moveDrag(e.touches[0].clientX), { passive: true });
  cvs.addEventListener("touchend", () => dragging = false);

  window.addEventListener("keydown", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.gas = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.brake = true;
    if (e.code === "Space") keys.handbrake = true;
    if (e.code === "ShiftLeft") keys.nitro = true;
    if (e.code === "KeyC") switchCamera();
    if (e.code === "KeyL") toggleLights();
    if (e.code === "KeyH") playHorn();
  });
  window.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.gas = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.brake = false;
    if (e.code === "Space") keys.handbrake = false;
    if (e.code === "ShiftLeft") keys.nitro = false;
  });

  window.addEventListener("deviceorientation", e => {
    if (controlType === "tilt" && e.gamma !== null) {
      tiltSteer = Math.max(-1, Math.min(1, e.gamma / 28));
    }
  });
}
let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state === "showroom" || state === "menu") {
    showroomAngle += dt * 0.35;
    camera.position.set(
      Math.sin(showroomAngle) * showroomZoom,
      2.1,
      Math.cos(showroomAngle) * showroomZoom
    );
    camera.lookAt(0, 0.75, 0);
  } else if (state === "race" && raceCar) {
    raceTimer += dt;
    const spec = CAR_DATA[selectedCarIdx];
    const maxSpd = spec.topSpeed / 3.6;
    const accelRate = 12 + (spec.accel / 100) * 16;
    const useNitro = keys.nitro && nitro > 2 && speed > 5;

    if (useNitro) {
      nitro = Math.max(0, nitro - dt * 28);
      speed += accelRate * 1.55 * dt;
    } else {
      nitro = Math.min(100, nitro + dt * 7);
      if (keys.gas) speed += accelRate * dt;
      else if (keys.brake) speed -= 28 * dt;
      else speed *= Math.pow(0.55, dt);
    }

    if (keys.handbrake) speed *= Math.pow(0.28, dt);
    const cap = useNitro ? maxSpd * 1.25 : maxSpd;
    speed = Math.max(-18, Math.min(cap, speed));

    // Steering
    let targetSteer = 0;
    if (controlType === "tilt") targetSteer = -tiltSteer;
    else {
      if (keys.left) targetSteer = 1;
      if (keys.right) targetSteer = -1;
    }
    steeringAngle += (targetSteer - steeringAngle) * Math.min(1, dt * 8);
    const turnSpeed = (1.3 + (spec.handle / 100) * 1.1) * (keys.handbrake ? 1.45 : 1.0);
    if (Math.abs(speed) > 0.8) {
      raceCar.group.rotation.y += steeringAngle * turnSpeed * (speed >= 0 ? 1 : -1) * dt;
    }

    // Move Car
    const dir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), raceCar.group.rotation.y);
    raceCar.group.position.addScaledVector(dir, speed * dt);

    // Keep inside map bounds
    raceCar.group.position.x = Math.max(-500, Math.min(500, raceCar.group.position.x));
    raceCar.group.position.z = Math.max(-560, Math.min(560, raceCar.group.position.z));

    // Animate Wheels, Steering Wheel, Lights & Smoke
    raceCar.wheels.forEach(w => w.rotation.x -= speed * dt * 2.2);
    raceCar.frontPivots.forEach(p => p.rotation.y = steeringAngle * 0.45);
    raceCar.cockpitWheel.rotation.z = steeringAngle * 1.4;
    raceCar.brakeMat.emissiveIntensity = (keys.brake || keys.handbrake) ? 3.2 : 0.7;

    const blink = Math.floor(now / 350) % 2 === 0 ? 2.5 : 0;
    raceCar.leftIndMat.emissiveIntensity = indicatorDir === -1 ? blink : 0;
    raceCar.rightIndMat.emissiveIntensity = indicatorDir === 1 ? blink : 0;

    const drifting = (keys.handbrake || Math.abs(steeringAngle) > 0.7) && Math.abs(speed) > 18;
    updateSkidSound(drifting);
    if (drifting) spawnSmoke(raceCar.group.position);

    // Update Smoke
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
      const sp = smokeParticles[i];
      sp.life -= dt * 1.5;
      sp.mesh.position.y += dt * 1.5;
      sp.mesh.scale.addScalar(dt * 1.6);
      sp.mesh.material.opacity = Math.max(0, sp.life * 0.4);
      if (sp.life <= 0) { scene.remove(sp.mesh); smokeParticles.splice(i, 1); }
    }

    // Update Rain & Day/Night Cycle
    if (rainPoints) {
      rainPoints.position.set(raceCar.group.position.x, 0, raceCar.group.position.z);
      const arr = rainPoints.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= dt * 32;
        if (arr[i] < 0) arr[i] = 25;
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;
    }
    if (timeType === "auto") {
      dayTimeVal = (dayTimeVal + dt * 0.015) % 1;
      applySky(dayTimeVal);
    }

    // AI Traffic & Opponents
    if (currentMap) {
      currentMap.aiTraffic.forEach(t => {
        t.mesh.position.z += t.dir * t.speed * dt;
        if (t.mesh.position.z > 500) t.mesh.position.z = -500;
        if (t.mesh.position.z < -500) t.mesh.position.z = 500;
        if (t.mesh.position.distanceTo(raceCar.group.position) < 2.9) {
          speed *= -0.35;
        }
      });
    }
    aiOpponents.forEach(a => {
      const target = currentMap.trackWaypoints[a.wpIdx];
      const toT = target.clone().sub(a.mesh.position);
      if (toT.length() < 15) a.wpIdx = (a.wpIdx + 1) % currentMap.trackWaypoints.length;
      toT.normalize();
      a.speed = Math.min(a.maxSpd, a.speed + 14 * dt);
      a.mesh.position.addScaledVector(toT, a.speed * dt);
      a.mesh.lookAt(a.mesh.position.clone().add(toT));
    });

    // Mode Win Checks
    if (selectedMode === "drag" && raceCar.group.position.z < -480) {
      cash += 10000; updateCashUI();
      alert("Drag Race Complete! +$10,000 earned!");
      restartRace();
    } else if ((selectedMode === "circuit" || selectedMode === "career") && currentMap) {
      const wp = currentMap.trackWaypoints[cpIdx];
      if (raceCar.group.position.distanceTo(wp) < 35) {
        cpIdx++;
        if (cpIdx >= currentMap.trackWaypoints.length) {
          cpIdx = 0; lap++;
          if (lap > 3) {
            cash += 15000; updateCashUI();
            alert("Circuit Race Won! +$15,000 earned!");
            restartRace();
          }
        }
      }
    }

    // Camera Positioning
    const targetFov = useNitro ? 78 : (62 + Math.min(10, Math.abs(speed) * 0.1));
    camera.fov += (targetFov - camera.fov) * 0.1;
    camera.updateProjectionMatrix();

    if (cameraMode === 1) {
      // Cockpit View
      const worldEye = raceCar.cockpitPos.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), raceCar.group.rotation.y).add(raceCar.group.position);
      const lookFwd = new THREE.Vector3(0, 0.9, -20).applyAxisAngle(new THREE.Vector3(0, 1, 0), raceCar.group.rotation.y).add(raceCar.group.position);
      camera.position.copy(worldEye);
      camera.lookAt(lookFwd);
    } else {
      const dist = cameraMode === 2 ? 3.5 : 7.5;
      const height = cameraMode === 2 ? 1.8 : 3.2;
      const camOffset = new THREE.Vector3(0, height, dist).applyAxisAngle(new THREE.Vector3(0, 1, 0), raceCar.group.rotation.y);
      camera.position.lerp(raceCar.group.position.clone().add(camOffset), Math.min(1, dt * 8));
      camera.lookAt(raceCar.group.position.x, raceCar.group.position.y + 1.0, raceCar.group.position.z);
    }

    // Update HUD & Engine Sound
    const kmh = Math.round(Math.abs(speed) * 3.6);
    document.getElementById("hudSpeed").textContent = kmh;
    document.getElementById("hudGear").textContent = keys.brake && speed < 0 ? "R" : (kmh < 2 ? "N" : Math.min(6, Math.ceil(kmh / 55)));
    document.getElementById("nitroBar").style.width = nitro + "%";
    document.getElementById("hudInfo").textContent =
      selectedMode === "circuit" || selectedMode === "career" ? `Lap ${lap}/3 • ${raceTimer.toFixed(1)}s` : `${selectedMode.toUpperCase()} • ${raceTimer.toFixed(1)}s`;
    updateEngineSound(kmh, keys.gas, useNitro);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(gameLoop);
}

window.addEventListener("DOMContentLoaded", initThree);
