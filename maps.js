const MAP_DATA = [
  { id: 0, name: "Modern City", desc: "Tall buildings, flyovers, street lights & traffic" },
  { id: 1, name: "Mountain Roads", desc: "Hills, sharp turns, forest & racing tracks" },
  { id: 2, name: "Coastal Highway", desc: "Ocean views, bridges & long highways" },
  { id: 3, name: "Desert", desc: "Sand dunes, desert roads & long-distance races" }
];

const GAME_MODES = [
  { id: "free", name: "Free Drive", desc: "Open driving without race limits" },
  { id: "circuit", name: "Circuit Race", desc: "3-Lap track race vs AI (+$15,000)" },
  { id: "drag", name: "Drag Race", desc: "Straight-road speed battle (+$10,000)" },
  { id: "timetrial", name: "Time Trial", desc: "Beat the 45s lap clock (+$8,000)" },
  { id: "traffic", name: "Traffic Mode", desc: "Weave through highway traffic (+Cash)" },
  { id: "career", name: "Career Mode", desc: "Win races & unlock all 10 Supercars" },
  { id: "multi", name: "Rival Duel", desc: "Head-to-head sprint vs Elite Rival" }
];

function createTrafficCarMesh(colorHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.65, 4.2),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.6 })
  );
  body.position.y = 0.62;
  body.castShadow = true;
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.52, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 })
  );
  cab.position.set(0, 1.15, 0.1);
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-0.65, 0.65].forEach(x => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.08), hlMat);
    hl.position.set(x, 0.6, -2.12);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.08), tlMat);
    tl.position.set(x, 0.65, 2.12);
    g.add(hl, tl);
  });
  g.add(body, cab);
  return g;
}

function buildMapScene(scene, mapIdx) {
  const mapGroup = new THREE.Group();
  const groundColors = [0x1e293b, 0x14532d, 0x0c4a6e, 0xd97706];
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({ color: groundColors[mapIdx] || 0x1e293b, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  mapGroup.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.72, metalness: 0.1 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Main long straight + oval track loop
  const roadMain = new THREE.Mesh(new THREE.PlaneGeometry(24, 1100), roadMat);
  roadMain.rotation.x = -Math.PI / 2;
  roadMain.position.y = 0.03;
  roadMain.receiveShadow = true;
  mapGroup.add(roadMain);

  const roadReturn = new THREE.Mesh(new THREE.PlaneGeometry(24, 1100), roadMat);
  roadReturn.rotation.x = -Math.PI / 2;
  roadReturn.position.set(160, 0.03, 0);
  roadReturn.receiveShadow = true;
  mapGroup.add(roadReturn);

  [-540, 540].forEach(zPos => {
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(184, 24), roadMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(80, 0.035, zPos);
    cross.receiveShadow = true;
    mapGroup.add(cross);
  });

  // Lane dashes
  for (let z = -520; z <= 520; z += 18) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 7), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.05, z);
    const dash2 = dash.clone();
    dash2.position.set(160, 0.05, z);
    mapGroup.add(dash, dash2);
  }

  // Start/Finish Arch
  const archMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.4 });
  [-12, 12].forEach(x => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9, 1.2), archMat);
    pillar.position.set(x, 4.5, -20);
    mapGroup.add(pillar);
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(25.5, 1.6, 1.2), archMat);
  banner.position.set(0, 8.5, -20);
  mapGroup.add(banner);

  // Map-specific 3D scenery
  if (mapIdx === 0) {
    // Modern City: Skyscrapers, Flyover Ramp & Street Lamps
    const bMat1 = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
    const bMat2 = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.12 });
    for (let z = -480; z <= 480; z += 45) {
      [-28, 28, 132, 188].forEach((x, idx) => {
        const h = 18 + ((Math.abs(z * (idx + 3)) % 45));
        const b = new THREE.Mesh(new THREE.BoxGeometry(18, h, 22), idx % 2 === 0 ? bMat1 : bMat2);
        b.position.set(x, h / 2, z);
        b.castShadow = true;
        mapGroup.add(b);
      });
    }
    // Flyover Overpass
    const fly = new THREE.Mesh(new THREE.BoxGeometry(80, 1.4, 16), bMat1);
    fly.position.set(0, 8, -160);
    mapGroup.add(fly);
  } else if (mapIdx === 1) {
    // Mountain Roads: Hills & Pine Forest
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.95 });
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f });
    for (let z = -480; z <= 480; z += 40) {
      [-32, 34, 126, 194].forEach((x, idx) => {
        const r = 14 + (idx * 4);
        const hill = new THREE.Mesh(new THREE.ConeGeometry(r, 26 + (idx * 7), 7), hillMat);
        hill.position.set(x + (x < 0 ? -12 : 12), 12, z);
        mapGroup.add(hill);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3), trunkMat);
        trunk.position.set(x > 0 ? x - 14 : x + 14, 1.5, z + 12);
        const leaves = new THREE.Mesh(new THREE.ConeGeometry(2.8, 7, 7), treeMat);
        leaves.position.set(trunk.position.x, 5.5, trunk.position.z);
        mapGroup.add(trunk, leaves);
      });
    }
  } else if (mapIdx === 2) {
    // Coastal Highway: Ocean + Bridge Rails
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 1300),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.6 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(-365, 0.01, 0);
    mapGroup.add(ocean);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 });
    for (let z = -500; z <= 500; z += 30) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 28), railMat);
      post.position.set(-12.5, 0.8, z);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 16, 1.5), railMat);
      tower.position.set(-13, 8, z);
      mapGroup.add(post, tower);
    }
  } else {
    // Desert: Sand Dunes & Canyon Rocks
    const duneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.95 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    for (let z = -480; z <= 480; z += 45) {
      [-35, 35, 195].forEach((x, idx) => {
        const dune = new THREE.Mesh(new THREE.SphereGeometry(18 + idx * 5, 10, 8), duneMat);
        dune.scale.set(1.4, 0.45, 1.6);
        dune.position.set(x, 1, z);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + idx), rockMat);
        rock.position.set(x > 0 ? x - 14 : x + 14, 2, z + 15);
        mapGroup.add(dune, rock);
      });
    }
  }

  // AI Traffic Cars
  const trafficColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xe2e8f0];
  const aiTraffic = [];
  for (let i = 0; i < 14; i++) {
    const tMesh = createTrafficCarMesh(trafficColors[i % trafficColors.length]);
    const laneX = (i % 2 === 0) ? -5.5 : 5.5;
    const zPos = -460 + i * 70;
    tMesh.position.set(laneX, 0, zPos);
    if (laneX < 0) tMesh.rotation.y = Math.PI;
    mapGroup.add(tMesh);
    aiTraffic.push({ mesh: tMesh, laneX, dir: laneX < 0 ? 1 : -1, speed: 14 + (i % 4) * 4 });
  }

  scene.add(mapGroup);
  return {
    mapGroup,
    aiTraffic,
    trackWaypoints: [
      new THREE.Vector3(0, 0, -520),
      new THREE.Vector3(160, 0, -520),
      new THREE.Vector3(160, 0, 520),
      new THREE.Vector3(0, 0, 520)
    ]
  };
}
