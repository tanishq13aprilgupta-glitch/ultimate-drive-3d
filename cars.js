const CAR_COLORS = [
  "#2563eb", "#dc2626", "#111827", "#f8fafc",
  "#eab308", "#22c55e", "#f97316", "#94a3b8"
];

const CAR_DATA = [
  { name: "BMW M4 Competition", engine: "3.0L Twin-Turbo I6 • 503 HP", topSpeed: 290, accel: 82, handle: 86, price: 0, style: "coupe", wing: true, defaultColor: "#2563eb" },
  { name: "Audi R8 V10", engine: "5.2L Naturally Aspirated V10 • 602 HP", topSpeed: 330, accel: 88, handle: 90, price: 15000, style: "super", wing: true, defaultColor: "#94a3b8" },
  { name: "Ferrari 488 GTB", engine: "3.9L Twin-Turbo V8 • 661 HP", topSpeed: 335, accel: 91, handle: 92, price: 25000, style: "super", wing: false, defaultColor: "#dc2626" },
  { name: "Range Rover Sport", engine: "4.4L Twin-Turbo V8 • 523 HP", topSpeed: 250, accel: 72, handle: 74, price: 10000, style: "suv", wing: false, defaultColor: "#111827" },
  { name: "Lamborghini Aventador", engine: "6.5L V12 • 769 HP", topSpeed: 355, accel: 95, handle: 88, price: 45000, style: "super", wing: true, defaultColor: "#eab308" },
  { name: "Bugatti Chiron", engine: "8.0L Quad-Turbo W16 • 1479 HP", topSpeed: 420, accel: 99, handle: 87, price: 80000, style: "hyper", wing: true, defaultColor: "#2563eb" },
  { name: "Aston Martin DB12", engine: "4.0L Twin-Turbo V8 • 671 HP", topSpeed: 325, accel: 87, handle: 89, price: 30000, style: "coupe", wing: false, defaultColor: "#22c55e" },
  { name: "Mercedes AMG GT", engine: "4.0L Bi-Turbo V8 • 577 HP", topSpeed: 318, accel: 86, handle: 85, price: 22000, style: "coupe", wing: true, defaultColor: "#f8fafc" },
  { name: "Porsche 911 GT3", engine: "4.0L Flat-6 • 502 HP", topSpeed: 320, accel: 89, handle: 96, price: 35000, style: "coupe", wing: true, defaultColor: "#f97316" },
  { name: "McLaren 720S", engine: "4.0L Twin-Turbo V8 • 710 HP", topSpeed: 341, accel: 94, handle: 94, price: 55000, style: "hyper", wing: true, defaultColor: "#f97316" }
];

function buildCarMesh(carIndex, customColor) {
  const spec = CAR_DATA[carIndex] || CAR_DATA[0];
  const colorHex = customColor || spec.defaultColor;
  const group = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex, metalness: 0.72, roughness: 0.22,
    clearcoat: 1.0, clearcoatRoughness: 0.08
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });

  const isSuv = spec.style === "suv";
  const bodyH = isSuv ? 0.82 : 0.56;
  const bodyW = isSuv ? 2.15 : 2.02;
  const bodyL = isSuv ? 4.6 : 4.55;

  // Main Chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), paintMat);
  chassis.position.y = isSuv ? 0.82 : 0.58;
  chassis.castShadow = true;
  group.add(chassis);

  // Front Aero Nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.06, bodyH * 0.55, 0.9), paintMat);
  nose.position.set(0, isSuv ? 0.78 : 0.48, -bodyL / 2 - 0.25);
  nose.rotation.x = isSuv ? 0 : 0.14;
  nose.castShadow = true;
  group.add(nose);

  // Front Grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.55, 0.22, 0.08), darkMat);
  grille.position.set(0, isSuv ? 0.72 : 0.42, -bodyL / 2 - 0.68);
  group.add(grille);

  // Cabin & Glass
  const cabH = isSuv ? 0.68 : 0.46;
  const cabL = isSuv ? 2.65 : 2.1;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.28, cabH, cabL), glassMat);
  cabin.position.set(0, chassis.position.y + bodyH / 2 + cabH / 2 - 0.04, isSuv ? 0.15 : 0.12);
  cabin.castShadow = true;
  group.add(cabin);

  // Roof Panel
  const roof = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.34, 0.07, cabL - 0.3), paintMat);
  roof.position.set(0, cabin.position.y + cabH / 2, cabin.position.z);
  group.add(roof);

  // Rear Spoiler / Wing
  if (spec.wing) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.12, 0.06, 0.36), darkMat);
    wing.position.set(0, chassis.position.y + bodyH / 2 + 0.22, bodyL / 2 - 0.22);
    group.add(wing);
    [-0.55, 0.55].forEach(sx => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.14), darkMat);
      strut.position.set(sx, chassis.position.y + bodyH / 2 + 0.1, bodyL / 2 - 0.22);
      group.add(strut);
    });
  }

  // Interior Dashboard & Steering Wheel (for Cockpit View)
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 0.45), darkMat);
  dash.position.set(0, chassis.position.y + bodyH / 2 + 0.04, -0.58);
  group.add(dash);

  const clusterMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9 });
  const cluster = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.04), clusterMat);
  cluster.position.set(-0.36, dash.position.y + 0.07, -0.37);
  group.add(cluster);

  const cockpitWheel = new THREE.Group();
  cockpitWheel.position.set(-0.36, dash.position.y + 0.08, -0.25);
  const swRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20), darkMat);
  const swBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.02), rimMat);
  cockpitWheel.add(swRing, swBar);
  group.add(cockpitWheel);

  // Headlights + Real SpotLight Beams
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.5 });
  const spots = [];
  [-0.72, 0.72].forEach(x => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), headMat);
    hl.position.set(x, isSuv ? 0.85 : 0.52, -bodyL / 2 - 0.67);
    group.add(hl);

    const sp = new THREE.SpotLight(0xf8fafc, 2.2, 65, Math.PI / 5, 0.45, 1);
    sp.position.set(x, hl.position.y + 0.1, hl.position.z);
    sp.target.position.set(x, 0, -24);
    group.add(sp, sp.target);
    spots.push(sp);
  });

  // Brake Lights
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.8 });
  [-0.7, 0.7].forEach(x => {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), brakeMat);
    bl.position.set(x, chassis.position.y + 0.08, bodyL / 2 + 0.02);
    group.add(bl);
  });

  // Left & Right Turning Indicators
  const leftIndMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const rightIndMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0 });
  [-bodyL / 2 - 0.66, bodyL / 2 + 0.02].forEach(z => {
    const li = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), leftIndMat);
    li.position.set(-0.92, chassis.position.y, z);
    const ri = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), rightIndMat);
    ri.position.set(0.92, chassis.position.y, z);
    group.add(li, ri);
  });

  // 4 Rotating Wheels (Front 2 inside Steering Pivots)
  const wheels = [];
  const frontPivots = [];
  const wRadius = isSuv ? 0.44 : 0.37;
  const wPositions = [
    [-bodyW / 2 - 0.04, wRadius, -1.45, true],
    [bodyW / 2 + 0.04, wRadius, -1.45, true],
    [-bodyW / 2 - 0.04, wRadius, 1.45, false],
    [bodyW / 2 + 0.04, wRadius, 1.45, false]
  ];

  wPositions.forEach(([wx, wy, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const wheelMesh = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wRadius, wRadius, 0.28, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wRadius * 0.62, wRadius * 0.62, 0.3, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.31, wRadius * 1.1, 0.06), darkMat);
    wheelMesh.add(tire, rim, spoke);
    pivot.add(wheelMesh);
    group.add(pivot);
    wheels.push(wheelMesh);
    if (isFront) frontPivots.push(pivot);
  });

  return {
    group, paintMat, wheels, frontPivots,
    spots, headMat, brakeMat, leftIndMat, rightIndMat,
    cockpitWheel,
    cockpitPos: new THREE.Vector3(-0.36, chassis.position.y + bodyH / 2 + 0.22, -0.05)
  };
}
