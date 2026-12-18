function addLily3D(cx, cy, cz, length, rotY, tiltX, delayBase) {
    const petals = 6;
    const cBase = new THREE.Color(0x9d174d); // Centro vino magenta
    const cMid = new THREE.Color(0xf472b6);  // Rosa vibrante
    const cTip = new THREE.Color(0xfdf2f8);  // Blanco rosado en puntas
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, rotY, 0));

    for (let p = 0; p < petals; p++) {
      const pAngle = (p / petals) * Math.PI * 2;
      const cosA = Math.cos(pAngle);
      const sinA = Math.sin(pAngle);
      const perpX = -sinA;
      const perpZ = cosA;

      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        // Pétalos bien abiertos radialmente (estrella) y con curvatura suave hacia abajo en la punta
        const radial = u * length * 1.18;
        const archY = Math.sin(u * Math.PI * 0.85) * (length * 0.24) - Math.pow(u, 2.2) * (length * 0.16);
        const width = length * 0.3 * Math.sin(Math.pow(u, 0.68) * Math.PI);
        const steps = Math.max(1, Math.floor(width * 2.3));

        for (let w = -steps; w <= steps; w++) {
          const v = steps === 0 ? 0 : w / steps;
          const local = new THREE.Vector3(
            cosA * radial + perpX * (v * width),
            archY - Math.abs(v) * 0.55,
            sinA * radial + perpZ * (v * width)
          );
          local.applyQuaternion(quat);

          const vein = Math.exp(-Math.abs(v) * 3.2);
          const col = cMid.clone()
            .lerp(cTip, Math.max(0, (u - 0.22) / 0.78))
            .lerp(cBase, (1 - u * 0.85) * vein * 0.7);

          pushVoxel(
            cx + local.x,
            cy + local.y,
            cz + local.z,
            col.getHex(),
            delayBase + u * 0.32,
            0.94
          );
        }
      }
    }

    // Estambres largos y abiertos saliendo del centro
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      for (let k = 1; k <= 5; k++) {
        const r = k * 0.75;
        const stLocal = new THREE.Vector3(
          Math.cos(a) * r,
          k * 0.58,
          Math.sin(a) * r
        ).applyQuaternion(quat);
        pushVoxel(
          cx + stLocal.x,
          cy + stLocal.y,
          cz + stLocal.z,
          k === 5 ? 0xfde047 : 0xbe185d,
          delayBase + 0.36,
          k === 5 ? 0.82 : 0.45
        );
      }
    }
    // Pistilo central
    pushVoxel(cx, cy + 1.2, cz, 0xfef08a, delayBase + 0.34, 0.85);
  }
