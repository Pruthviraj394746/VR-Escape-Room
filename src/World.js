import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    
    // Removed fog to ensure lightweight performance as requested
    this.scene.fog = null;
    
    this.interactables = [];
    this.doorMesh = null;
    this.keyMesh = null;
    this.boxGroup = null;
    this.boxLid = null;
    
    this.roomSize = 10;
    this.tableHeight = 1;
    
    this.pointLight = null;
    this.bulbMat = null;
    this.ghosts = [];
    this.jumpscareGhost = null;
    this.scarySoundTimer = 0;
    this.nextScaryEvent = 0;
    
    this.memoryPlaques = [];
    this.isDistorted = false;
    this.isFloating = false;
    this.isShaking = false;
    this.shakeIntensity = 0;
    this.floatObjects = [];
    this.level3Active = false;
  }

  clearScene() {
    // Collect all objects to remove
    const toRemove = [];
    this.scene.traverse((object) => {
        if (object.isMesh || object.isGroup || object.isLight) {
            toRemove.push(object);
        }
    });

    toRemove.forEach((object) => {
        // Dispose geometries and materials
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
            if (Array.isArray(object.material)) {
                object.material.forEach(mat => mat.dispose());
            } else {
                object.material.dispose();
            }
        }
        this.scene.remove(object);
    });

    this.interactables.length = 0; // Maintain reference for InteractionManager
    this.doorMesh = null;
    this.keyMesh = null;
    this.boxGroup = null;
    this.boxLid = null;
    this.bulbMat = null;
    this.ghosts = [];
    this.jumpscareGhost = null;
    
    import('./AudioManager.js').then(m => m.audioManager.stopScaryAmbient());
  }

  loadLevel(levelIndex) {
    this.clearScene();

    switch(levelIndex) {
        case 1:
            this.buildLevel1();
            import('./AudioManager.js').then(m => m.audioManager.playLevelMusic(1));
            break;
        case 2:
            this.buildLevel2();
            import('./AudioManager.js').then(m => m.audioManager.playLevelMusic(2));
            break;
        case 3:
            this.buildLevel3();
            import('./AudioManager.js').then(m => m.audioManager.playLevelMusic(3));
            break;
        case 4:
            this.buildVictoryLevel();
            import('./AudioManager.js').then(m => m.audioManager.playLevelMusic(4));
            break;
        default:
            this.buildLevel1();
    }
  }

  buildLevel1() {
    this.buildLighting();
    this.buildRoom();
    this.buildTable();
    this.buildDoor();
    this.buildKey();
    this.buildLockbox();
    this.buildCreepyEnvironment();
  }

  buildLighting() {
    // Increased ambient light for moderate baseline visibility
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(ambientLight);

    // Initial state for the flickering overhead light
    this.pointLight = new THREE.PointLight(0xfff1c2, 0.8, 15);
    this.pointLight.position.set(0, 4.5, 0); // Center ceiling
    this.scene.add(this.pointLight);
    
    // Bulb Mesh
    const bulbGeo = new THREE.SphereGeometry(0.1, 16, 16);
    this.bulbMat = new THREE.MeshStandardMaterial({ 
        color: 0xfff1c2, 
        emissive: 0xfff1c2, 
        emissiveIntensity: 1 
    });
    const bulb = new THREE.Mesh(bulbGeo, this.bulbMat);
    bulb.position.set(0, 4.7, 0);
    this.scene.add(bulb);
  }

  buildLevel2() {
    console.log("[World] Loading Level 2...");
    // Haunted Abandoned Room Theme
    const ambientLight = new THREE.AmbientLight(0xffccaa, 0.15); // Soft amber ambient
    this.scene.add(ambientLight);
    
    this.pointLight = new THREE.PointLight(0xfff1c2, 0.6, 12); // Dim ceiling bulb
    this.pointLight.position.set(0, 4, 0);
    this.scene.add(this.pointLight);
    
    const bulbGeo = new THREE.SphereGeometry(0.08, 12, 12);
    this.bulbMat = new THREE.MeshStandardMaterial({ 
        color: 0xfff1c2, 
        emissive: 0xfff1c2, 
        emissiveIntensity: 0.8 
    });
    const bulb = new THREE.Mesh(bulbGeo, this.bulbMat);
    bulb.position.set(0, 4.2, 0);
    this.scene.add(bulb);

    // 1. Abandoned Room Geometry
    this.buildAbandonedRoom();
    
    // 2. Tilted Furniture for atmosphere
    this.buildTiltedFurniture();
    
    // 3. Puzzle Logic (Password: 3534)
    this.buildCandleClue(3); // First digit: 3
    this.buildBookClue(5);   // Second digit: 5
    this.buildMirrorClue(3); // Third digit: 3 (mirrored)
    this.buildCrackClue(4);  // Fourth digit: 4
    
    // 4. Fake Clue & Hint
    this.buildFakeClues();

    this.buildDoor(0x1a1a1a, 0x4a2b1c); // Decayed brown door
    this.buildKey(0, 0.1, -4.5); // Key hidden in corner near debris
    this.buildLockbox(0, 0.8, 2); // Box on table
    this.buildLevel2CeilingHint();
    
    console.log("[World] Level 2 Ready.");
  }

  buildLevel3() {
    console.log("[World] Level 3 Loading...");
    this.level3Active = true;
    
    // Phase 1: High Visibility for Memory
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2); // Increased for visibility
    this.scene.add(ambientLight);
    
    // Ceiling Point Light
    this.pointLight = new THREE.PointLight(0xffffff, 1.2, 20);
    this.pointLight.position.set(0, 4, 0);
    this.scene.add(this.pointLight);
    
    // Bulb Mesh
    this.bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), this.bulbMat);
    bulb.position.set(0, 4.2, 0);
    this.scene.add(bulb);

    // Player Spawn Fill Light (Ensuring everything is visible)
    const playerLight = new THREE.PointLight(0xffffff, 0.6, 10);
    playerLight.position.set(0, 3, 2); 
    this.scene.add(playerLight);

    this.buildHauntedDungeonGeometry(true); 
    this.buildDistortedFurniture();
    
    this.buildDoor(0x000000, 0x111111);
    this.buildLockbox(0, 0.8, -2);
    this.buildKey(3, 0.1, 3);
    
    // 1. Environmental Hints
    this.buildLevel3Hints();

    // 2. Trigger Sequence Display after overlay clears
    setTimeout(() => {
        if (this.scene.children.length > 0) {
            console.log("[World] Starting Level 3 Memory Sequence...");
            this.triggerLevel3MemorySequence();
        }
    }, 2000); // 1-2 sec delay after load as requested

    console.log("[World] Level 3 Ready.");
    this.nextScaryEvent = 5 + Math.random() * 10;
  }

  buildMemoryPlaques(code) {
    const positions = [
        new THREE.Vector3(-4.9, 3, -1),
        new THREE.Vector3(-4.9, 3, 1),
        new THREE.Vector3(4.9, 3, -1),
        new THREE.Vector3(4.9, 3, 1)
    ];
    
    code.split('').forEach((char, i) => {
        const tex = this.createNumberTexture(char, '#000', '#fff');
        const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: tex }));
        plaque.position.copy(positions[i]);
        plaque.rotation.y = (positions[i].x < 0) ? Math.PI/2 : -Math.PI/2;
        this.scene.add(plaque);
        this.memoryPlaques.push(plaque);
    });
  }

  createNumberTexture(char, textColor = '#000', bgColor = '#fff') {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = textColor;
    ctx.font = 'bold 180px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }

  triggerDistortion(fakeCode) {
    this.isDistorted = true;
    this.triggerSpookyFlicker(); // Multi-flicker
    
    // Change Lighting to Hellish Red
    if (this.pointLight) {
        this.pointLight.color.setHex(0xff0000);
        this.bulbMat.color.setHex(0xff0000);
        this.bulbMat.emissive.setHex(0xff0000);
    }

    // Swap Plaques to fake code
    fakeCode.split('').forEach((char, i) => {
        if (this.memoryPlaques[i]) {
            this.memoryPlaques[i].material.map = this.createNumberTexture(char, '#f00', '#000');
            this.memoryPlaques[i].material.needsUpdate = true;
        }
    });

    console.log("[World] Distortion Triggered. Truth is hidden.");
  }

  startFloatingEffects() {
    this.isFloating = true;
    // Identify some objects to float
    this.scene.traverse(obj => {
        if (obj.isMesh && obj.name !== 'room' && obj.name !== 'door') {
            this.floatObjects.push({ obj, baseY: obj.position.y, offset: Math.random() * Math.PI * 2 });
        }
    });
  }

  startRoomShaking() {
    this.isShaking = true;
    this.shakeIntensity = 0.05;
  }

  buildHintOnWall(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = 'italic 40px serif';
    ctx.fillText(text, 20, 80);
    const hint = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
    hint.position.set(0, 4, -4.9);
    hint.rotation.y = Math.PI;
    this.scene.add(hint);
  }

  buildRoom(floorCol = 0x333333, wallCol = 0x888888) {
    const floorMat = new THREE.MeshStandardMaterial({ color: floorCol, roughness: 0.8 });
    const wallMat = new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.9 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 1.0 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(this.roomSize, this.roomSize), floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(this.roomSize, this.roomSize), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 5;
    this.scene.add(ceil);

    const wallGeo = new THREE.PlaneGeometry(this.roomSize, 5);
    
    const wallZMinus = new THREE.Mesh(wallGeo, wallMat);
    wallZMinus.position.set(0, 2.5, -this.roomSize / 2);
    this.scene.add(wallZMinus);

    const wallZPlus = new THREE.Mesh(wallGeo, wallMat);
    wallZPlus.position.set(0, 2.5, this.roomSize / 2);
    wallZPlus.rotation.y = Math.PI;
    this.scene.add(wallZPlus);

    const wallXMinus = new THREE.Mesh(wallGeo, wallMat);
    wallXMinus.position.set(-this.roomSize / 2, 2.5, 0);
    wallXMinus.rotation.y = Math.PI / 2;
    this.scene.add(wallXMinus);

    const wallXPlus = new THREE.Mesh(wallGeo, wallMat);
    wallXPlus.position.set(this.roomSize / 2, 2.5, 0);
    wallXPlus.rotation.y = -Math.PI / 2;
    this.scene.add(wallXPlus);
  }

  buildAbandonedRoom() {
    const wallGeo = new THREE.BoxGeometry(this.roomSize, 5, 0.2);
    
    // Dirty, cracked wall effect using Canvas
    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = 512; wallCanvas.height = 512;
    const ctx = wallCanvas.getContext('2d');
    ctx.fillStyle = '#4a4a40';
    ctx.fillRect(0, 0, 512, 512);
    
    // Stains
    for(let i=0; i<30; i++){
        ctx.fillStyle = `rgba(30, 20, 10, ${Math.random()*0.3})`;
        ctx.beginPath();
        ctx.arc(Math.random()*512, Math.random()*512, Math.random()*50, 0, Math.PI*2);
        ctx.fill();
    }
    // Cracks
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    for(let i=0; i<10; i++){
        ctx.beginPath();
        ctx.moveTo(Math.random()*512, Math.random()*512);
        ctx.lineTo(Math.random()*512, Math.random()*512);
        ctx.stroke();
    }
    
    const wallTex = new THREE.CanvasTexture(wallCanvas);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1 });
    
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    
    const room = new THREE.Mesh(new THREE.BoxGeometry(this.roomSize, 5, this.roomSize), [
        wallMat, wallMat, new THREE.MeshStandardMaterial({color: 0}), floorMat, wallMat, wallMat
    ]);
    room.geometry.scale(-1, 1, 1); // Inside out
    room.position.y = 2.5;
    room.name = "room";
    this.scene.add(room);
  }

  buildTiltedFurniture() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0a });
    
    // Broken Tilted Table
    const table = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 1), woodMat);
    table.add(top);
    
    // Three legs (one broken)
    const legGeo = new THREE.BoxGeometry(0.1, 0.9, 0.1);
    const leg1 = new THREE.Mesh(legGeo, woodMat); leg1.position.set(-0.9, -0.45, 0.4); table.add(leg1);
    const leg2 = new THREE.Mesh(legGeo, woodMat); leg2.position.set(0.9, -0.45, 0.4); table.add(leg2);
    const leg3 = new THREE.Mesh(legGeo, woodMat); leg3.position.set(-0.9, -0.45, -0.4); table.add(leg3);
    
    table.position.set(0, 0.8, 2);
    table.rotation.z = Math.PI / 16; // Tilt
    this.scene.add(table);
    
    // Scattered debris
    for(let i=0; i<5; i++){
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.1), woodMat);
        plank.position.set(Math.random()*6-3, 0.025, Math.random()*6-3);
        plank.rotation.y = Math.random()*Math.PI;
        this.scene.add(plank);
    }
  }

  buildTable() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x3a2b1c, roughness: 0.8 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 1), mat);
    top.position.set(0, this.tableHeight, 2);
    this.scene.add(top);
    
    const legGeo = new THREE.BoxGeometry(0.1, this.tableHeight, 0.1);
    const legPositions = [[-0.9, 0.5, 1.6], [0.9, 0.5, 1.6], [-0.9, 0.5, 2.4], [0.9, 0.5, 2.4]];
    legPositions.forEach(pos => {
      const leg = new THREE.Mesh(legGeo, mat);
      leg.position.set(...pos);
      this.scene.add(leg);
    });
  }

  buildDoor(frameCol = 0x0a0a0a, doorCol = 0x6b0000) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.2), new THREE.MeshStandardMaterial({ color: frameCol }));
    frame.position.set(0, 1.8, -this.roomSize / 2 + 0.1);
    this.scene.add(frame);

    this.doorMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 3.4, 0.1), new THREE.MeshStandardMaterial({ color: doorCol }));
    this.doorMesh.position.set(0, 1.7, -this.roomSize / 2 + 0.15);
    
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.15), new THREE.MeshStandardMaterial({ color: 0x888888 }));
    lock.position.set(0.8, 0, 0.05);
    this.doorMesh.add(lock);

    this.doorMesh.name = "door";
    this.doorMesh.userData = { type: 'door', interactable: true };
    this.scene.add(this.doorMesh);
    this.interactables.push(this.doorMesh);
  }

  buildKey(x = -0.5, y = 1.05, z = 2) {
    this.keyMesh = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffaa00, metalness: 0.8, roughness: 0.3 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2), goldMat);
    body.rotation.z = Math.PI / 2;
    this.keyMesh.add(body);

    const head = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 8, 16), goldMat);
    head.position.set(-0.1, 0, 0);
    this.keyMesh.add(head);

    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.01), goldMat);
    tooth.position.set(0.08, -0.025, 0);
    this.keyMesh.add(tooth);

    this.keyMesh.position.set(x, y, z);
    
    // Hidden hitbox
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), new THREE.MeshBasicMaterial({ visible: false }));
    this.keyMesh.add(hitBox);
    hitBox.userData = { type: 'key', interactable: true }; // Fast detection
    hitBox.name = "key";

    this.keyMesh.visible = false;
    this.scene.add(this.keyMesh);
    this.interactables.push(hitBox);
  }

  buildLockbox(x = -0.5, y = 1.05, z = 2) {
    this.boxGroup = new THREE.Group();
    this.boxGroup.position.set(x, y, z);

    const boxMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const lidGeo = new THREE.BoxGeometry(0.4, 0.05, 0.3);
    const baseGeo = new THREE.BoxGeometry(0.4, 0.25, 0.3);
    
    const base = new THREE.Mesh(baseGeo, boxMat);
    base.position.y = 0.125;
    this.boxGroup.add(base);

    // Lid pivot setup
    this.boxLid = new THREE.Group();
    this.boxLid.position.set(0, 0.25, -0.15); // Hinge at top-back edge
    
    const lidMesh = new THREE.Mesh(lidGeo, boxMat);
    lidMesh.position.set(0, 0.025, 0.15); // Offset mesh from hinge
    this.boxLid.add(lidMesh);
    
    const keypad = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshBasicMaterial({ color: 0x00aa00 }));
    keypad.position.set(0, -0.05, -0.151); // Front face relative to base
    keypad.rotation.y = Math.PI;
    base.add(keypad);

    this.boxGroup.add(this.boxLid);
    this.scene.add(this.boxGroup);

    // Box interaction hit target
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.y = 0.15;
    this.boxGroup.add(hitBox);
    hitBox.name = "box";
    hitBox.userData = { type: 'lockbox', interactable: true, open: false };
    
    this.interactables.push(hitBox);
  }

  buildCreepyEnvironment() {
    // 1. Skulls (Clue 1: Quantity = 4)
    // Rebuilt for realism: squashed sphere cranium + separate jaw
    const craniumGeo = new THREE.SphereGeometry(0.15, 12, 12);
    craniumGeo.scale(1, 1.1, 1.1); // Squashed realistic cranium
    const jawGeo = new THREE.BoxGeometry(0.14, 0.12, 0.16);
    
    // Bone Material with subtle texture effect
    const skullMat = new THREE.MeshStandardMaterial({ 
        color: 0xe3e3d4, 
        roughness: 0.9, 
        metalness: 0.0,
        flatShading: false
    });
    
    // Create base skull prototype
    const skullProto = new THREE.Group();
    const cranium = new THREE.Mesh(craniumGeo, skullMat);
    const jaw = new THREE.Mesh(jawGeo, skullMat);
    jaw.position.set(0, -0.12, 0.08);
    
    // Add eye sockets (visual negative space)
    const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.06, 0.02, 0.1);
    eyeR.position.set(0.06, 0.02, 0.1);
    
    skullProto.add(cranium);
    skullProto.add(jaw);
    skullProto.add(eyeL);
    skullProto.add(eyeR);

    // Scatter 4 skulls
    const skullPositions = [
        [-3, 0.1, -4],
        [4, 0.1, 3],
        [3, 0.1, -1],
        [-0.5, this.tableHeight + 0.1, 1.5] // One on the table
    ];
    skullPositions.forEach((pos, idx) => {
        const sk = skullProto.clone();
        sk.position.set(pos[0], pos[1], pos[2]);
        sk.rotation.y = Math.random() * Math.PI * 2;
        if(idx < 3) sk.rotation.z = Math.random() * 0.5 - 0.25;
        this.scene.add(sk);
    });

    // 2. Canvas Spider Web & Spider (Clue 2: Legs = 8)
    // Refined for realism: thinner lines and PNG-style transparency
    const webCanvas = document.createElement('canvas');
    webCanvas.width = 1024;
    webCanvas.height = 1024;
    const wCtx = webCanvas.getContext('2d');
    wCtx.strokeStyle = 'rgba(255, 255, 255, 0.15)'; // Very thin/ghostly
    wCtx.lineWidth = 1;
    
    wCtx.beginPath();
    const centerX = 512;
    const centerY = 512;
    // Radial strands
    for(let i=0; i<32; i++) {
        wCtx.moveTo(centerX, centerY);
        wCtx.lineTo(centerX + Math.cos(i * Math.PI / 16) * 512, centerY + Math.sin(i * Math.PI / 16) * 512);
    }
    // Spiral strands
    for(let r=50; r<512; r+=30) {
        wCtx.moveTo(centerX+r, centerY);
        for(let i=0; i<=32; i++) {
            const noise = Math.random() * 5 - 2.5;
            wCtx.lineTo(centerX + Math.cos(i * Math.PI / 16) * (r + noise), centerY + Math.sin(i * Math.PI / 16) * (r + noise));
        }
    }
    wCtx.stroke();
    

    const webTex = new THREE.CanvasTexture(webCanvas);
    const webMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: webTex, transparent: true, opacity: 0.9, depthWrite: false }));
    // Positioned on the right wall at eye level for easy visibility
    webMesh.position.set(this.roomSize/2 - 0.01, 2.5, 0); 
    webMesh.rotation.y = -Math.PI / 2;
    this.scene.add(webMesh);

    // 2.5 Proper 3D Spider (Replacing the flat object)
    const spider = this.build3DSpider();
    spider.position.set(this.roomSize/2 - 0.05, 2.5, 0);
    spider.rotation.y = -Math.PI / 2;
    spider.rotation.z = Math.PI / 8; // Slight tilt for realism
    this.scene.add(spider);

    // Add a dedicated subtle light to highlight the spider clue
    const spiderLight = new THREE.PointLight(0xffffff, 0.4, 3);
    spiderLight.position.set(this.roomSize/2 - 0.5, 2.5, 0);
    this.scene.add(spiderLight);

    // 3. Wall Clock (Clue 3: Frozen at 3:00)
    const clockGroup = new THREE.Group();
    const clockMat = new THREE.MeshStandardMaterial({ color: 0x111111 }); // Dark rim
    const dialMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee }); // Off-white face
    
    // Rim
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 32), clockMat);
    rim.rotation.x = Math.PI / 2;
    
    // Face
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.11, 32), dialMat);
    dial.rotation.x = Math.PI / 2;
    
    // Numbers/Markers (simplified black dots/boxes)
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const markerGeo = new THREE.BoxGeometry(0.02, 0.06, 0.02);
        const markerMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const marker = new THREE.Mesh(markerGeo, markerMat);
        marker.position.set(Math.sin(angle) * 0.45, Math.cos(angle) * 0.45, 0.06);
        marker.rotation.z = -angle;
        clockGroup.add(marker);
    }
    
    const handMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    
    // Minute Hand (pointing at 12)
    const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.45, 0.02), handMat);
    minuteHand.position.set(0, 0.18, 0.07);
    
    // Hour Hand (pointing at 3:00 -> 90 degrees)
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.02), handMat);
    const hourAngle = (3 / 12) * Math.PI * 2;
    hourHand.rotation.z = -hourAngle;
    hourHand.position.set(Math.sin(hourAngle) * 0.12, Math.cos(hourAngle) * 0.12, 0.07);
    
    clockGroup.add(rim);
    clockGroup.add(dial);
    clockGroup.add(minuteHand);
    clockGroup.add(hourHand);
    
    // Move to Left Wall at Eye Level and face inward
    clockGroup.position.set(-this.roomSize/2 + 0.1, 1.8, 0); 
    clockGroup.rotation.y = Math.PI / 2;
    this.scene.add(clockGroup);

    // 4. Blood Stain 7 (Clue 4: Text on wall/floor)
    const bloodCanvas = document.createElement('canvas');
    bloodCanvas.width = 512;
    bloodCanvas.height = 512;
    const bCtx = bloodCanvas.getContext('2d');
    
    bCtx.fillStyle = 'rgba(120, 0, 0, 0.7)';
    for(let i=0; i<40; i++) {
        bCtx.beginPath();
        bCtx.arc(Math.random()*512, Math.random()*512, Math.random()*20, 0, Math.PI*2);
        bCtx.fill();
    }
    
    bCtx.fillStyle = 'rgba(70, 0, 0, 0.9)';
    bCtx.font = 'bold 240px impact, sans-serif';
    bCtx.shadowColor = 'rgba(40, 0, 0, 0.8)';
    bCtx.shadowBlur = 15;
    bCtx.fillText('7', 220, 320);

    const bloodTex = new THREE.CanvasTexture(bloodCanvas);
    const bloodMesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ map: bloodTex, transparent: true, roughness: 0.6 }));
    bloodMesh.position.set(3, 0.01, -2); // Floor right side
    bloodMesh.rotation.x = -Math.PI / 2;
    bloodMesh.rotation.z = Math.PI / 5;
    this.scene.add(bloodMesh);

    // 5. Order Clue (Skull -> Clock -> Spider -> Blood)
    this.buildOrderClue();
  }

  buildOrderClue() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384; 
    const ctx = canvas.getContext('2d');
    
    // 1. Grunge Background (Dirt & Cracks)
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle wall stains/grunge
    for(let i=0; i<40; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const rad = Math.random() * 40 + 10;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, `rgba(40, 30, 10, ${Math.random() * 0.15})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
    }

    // Faint cracks
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 0.5;
    for(let i=0; i<8; i++) {
        ctx.beginPath();
        let cx = Math.random() * canvas.width;
        let cy = Math.random() * canvas.height;
        ctx.moveTo(cx, cy);
        for(let j=0; j<5; j++) {
            cx += (Math.random() - 0.5) * 50;
            cy += Math.random() * 30;
            ctx.lineTo(cx, cy);
        }
        ctx.stroke();
    }
    
    // 2. Symbols Drawing Config
    const color = 'rgba(25, 20, 15, 0.85)'; 
    const bloodColor = 'rgba(100, 0, 0, 0.9)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawJitterLine = (x1, y1, x2, y2, col, width = 3) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = width + (Math.random() * 2 - 1);
        ctx.beginPath();
        let dx = x2 - x1;
        let dy = y2 - y1;
        let dist = Math.sqrt(dx*dx + dy*dy);
        let steps = Math.floor(dist / 4);
        ctx.moveTo(x1, y1);
        for(let i=1; i<=steps; i++) {
            let px = x1 + (dx * i / steps) + (Math.random() * 1.5 - 0.75);
            let py = y1 + (dy * i / steps) + (Math.random() * 1.5 - 0.75);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
    };

    const drawSkull = (x, y, size) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((Math.random() - 0.5) * 0.15); 
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -size*0.1, size*0.35, Math.PI * 0.8, Math.PI * 2.2);
        ctx.lineTo(size*0.15, size*0.2);
        ctx.lineTo(-size*0.15, size*0.2);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = color;
        for(let i=0; i<3; i++) { 
          ctx.beginPath();
          ctx.ellipse(-size*0.15 + (Math.random()-0.5)*5, -size*0.05, size*0.08, size*0.1, Math.random()*0.2, 0, Math.PI*2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(size*0.15 + (Math.random()-0.5)*5, -size*0.05, size*0.08, size*0.1, -Math.random()*0.2, 0, Math.PI*2);
          ctx.fill();
        }

        drawJitterLine(0, 0, 0, size*0.1, color, 2);
        for(let i=-2; i<=2; i++) {
          drawJitterLine(i*10, size*0.12, i*10, size*0.2, color, 2);
        }

        for(let i=0; i<5; i++) {
          const sx = (Math.random()-0.5)*size;
          const sy = (Math.random()-0.5)*size;
          drawJitterLine(sx, sy, sx+10, sy+10, 'rgba(0,0,0,0.2)', 1);
        }
        ctx.restore();
    };

    const drawClock = (x, y, size) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((Math.random() - 0.5) * 0.1);

        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for(let i=0; i<=20; i++) {
          const ang = (i/20) * Math.PI * 2;
          const r = size*0.38 + (Math.random() - 0.5) * 4;
          const px = Math.cos(ang) * r;
          const py = Math.sin(ang) * r;
          if(i===0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        drawJitterLine(0, 0, 0, -size*0.3, color, 4); 
        drawJitterLine(0, 0, size*0.25, 0, color, 5); 

        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill();
        ctx.restore();
    };

    const drawSpider = (x, y, size) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((Math.random() - 0.5) * 0.2);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, size*0.15, size*0.12, Math.random()*0.1, 0, Math.PI*2);
        ctx.fill();

        for(let i=0; i<8; i++) {
            let ang = (i / 8) * Math.PI * 2;
            let targetAng = ang + (Math.random() - 0.5) * 0.4;
            const x2 = Math.cos(targetAng) * size * 0.4;
            const y2 = Math.sin(targetAng) * size * 0.4;
            const mx = Math.cos(targetAng) * size * 0.2 + (Math.random() - 0.5) * 10;
            const my = Math.sin(targetAng) * size * 0.2 + (Math.random() - 0.5) * 10;
            drawJitterLine(0, 0, mx, my, color, 2);
            drawJitterLine(mx, my, x2, y2, color, 2);
        }
        ctx.restore();
    };

    const drawBlood = (x, y, size) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((Math.random() - 0.5) * 0.1);

        ctx.fillStyle = bloodColor;
        ctx.beginPath();
        ctx.moveTo(0, -size*0.3);
        ctx.bezierCurveTo(-size*0.4, -size*0.1, -size*0.3, size*0.3, 0, size*0.35);
        ctx.bezierCurveTo(size*0.3, size*0.3, size*0.4, -size*0.1, 0, -size*0.3);
        ctx.fill();

        for(let i=0; i<4; i++) {
          const dx = (Math.random() - 0.5) * size * 0.4;
          const dy = size * 0.2;
          const dlen = size * 0.3 + Math.random() * size * 0.3;
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(dx, dy + dlen);
          ctx.lineWidth = 3 + Math.random() * 4;
          ctx.strokeStyle = bloodColor;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(dx, dy + dlen, ctx.lineWidth * 0.8, 0, Math.PI*2);
          ctx.fill();
        }

        for(let i=0; i<8; i++) {
            ctx.beginPath();
            const sx = (Math.random()-0.5)*size*0.8;
            const sy = (Math.random()-0.5)*size*0.8;
            ctx.arc(sx, sy, 2 + Math.random()*4, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.restore();
    };

    const drawArrow = (x, y) => {
        drawJitterLine(x - 30, y, x + 30, y, 'rgba(40,40,40,0.5)', 2);
        drawJitterLine(x + 10, y - 10, x + 30, y, 'rgba(40,40,40,0.5)', 2);
        drawJitterLine(x + 10, y + 10, x + 30, y, 'rgba(40,40,40,0.5)', 2);
    };

    const startX = 150;
    const spacing = 240;
    const centerY = 160;
    const size = 160;

    drawSkull(startX, centerY + (Math.random()-0.5)*20, size);
    drawArrow(startX + spacing/2, centerY);
    drawClock(startX + spacing, centerY + (Math.random()-0.5)*20, size);
    drawArrow(startX + spacing*1.5, centerY);
    drawSpider(startX + spacing*2, centerY + (Math.random()-0.5)*20, size);
    drawArrow(startX + spacing*2.5, centerY);
    drawBlood(startX + spacing*3, centerY + (Math.random()-0.5)*20, size);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.MeshStandardMaterial({ 
      map: texture, 
      transparent: true, 
      opacity: 0.8,
      emissive: new THREE.Color(0x221111),
      emissiveIntensity: 0.1
    });
    
    const clueMesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), material);
    clueMesh.position.set(0, 2.8, this.roomSize / 2 - 0.05);
    clueMesh.rotation.y = Math.PI;
    clueMesh.name = "Level1Symbols";
    clueMesh.userData = { 
      type: 'clue', 
      interactable: true,
      msg: "The symbols of your fate... listen closely."
    };

    this.scene.add(clueMesh);
    this.interactables.push(clueMesh);
  }

  openBoxLid() {
    let progress = 0;
    const animateLid = () => {
      progress += 0.02;
      if (progress <= 1) {
        // Rotate lid open on X axis
        this.boxLid.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2.5, progress);
        requestAnimationFrame(animateLid);
      }
    };
    animateLid();
  }

  openDoor() {
    const startY = this.doorMesh.position.y;
    const targetY = startY + 3.4;
    let progress = 0;
    
    const animate = () => {
      progress += 0.015;
      if (progress <= 1) {
        this.doorMesh.position.y = THREE.MathUtils.lerp(startY, targetY, progress);
        requestAnimationFrame(animate);
      }
    };
    animate();
  }

  build3DSpider() {
    const spiderGroup = new THREE.Group();
    const spiderMat = new THREE.MeshStandardMaterial({ 
        color: 0x0a0a0a, 
        roughness: 0.7,
        metalness: 0.2
    });

    // Abdomen (Larger rear part)
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), spiderMat);
    abdomen.scale.set(1, 0.8, 1.3);
    abdomen.position.set(0, 0, -0.15);
    spiderGroup.add(abdomen);

    // Cephalothorax (Front part)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), spiderMat);
    head.position.set(0, 0, 0.1);
    spiderGroup.add(head);

    // Legs (8 legs total, 4 on each side)
    for (let i = 0; i < 8; i++) {
        const legGroup = new THREE.Group();
        const side = i < 4 ? 1 : -1;
        // Spread legs across the side (approx 120 degree spread)
        const angle = ((i % 4) - 1.5) * (Math.PI / 4.5); 
        
        // Upper leg
        const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25), spiderMat);
        upperLeg.rotation.z = side * Math.PI / 3;
        upperLeg.position.set(side * 0.1, 0.05, 0);
        
        // Lower leg
        const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.01, 0.3), spiderMat);
        lowerLeg.rotation.z = side * Math.PI / 6;
        lowerLeg.position.set(side * 0.25, -0.1, 0);
        
        legGroup.add(upperLeg);
        legGroup.add(lowerLeg);
        
        legGroup.rotation.y = angle;
        // Offset legs along the body for realistic spacing
        legGroup.position.z = ((i % 4) - 1.5) * 0.08;
        
        spiderGroup.add(legGroup);
    }

    // Glow eyes (Tiny red dots)
    const eyeGeo = new THREE.SphereGeometry(0.02, 6, 6);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.04, 0.05, 0.2);
    eyeR.position.set(0.04, 0.05, 0.2);
    spiderGroup.add(eyeL);
    spiderGroup.add(eyeR);

    // Scale up for visibility
    spiderGroup.scale.set(1.5, 1.5, 1.5);
    
    return spiderGroup;
  }

  buildLabClues() {
    // 2 Books, 5 Vials, 9 Candles, 1 Scroll
    const bookGeo = new THREE.BoxGeometry(0.3, 0.4, 0.1);
    const bookMat = new THREE.MeshStandardMaterial({ color: 0x6b3e2e });
    for(let i=0; i<2; i++) {
        const book = new THREE.Mesh(bookGeo, bookMat);
        book.position.set(-2 + i*0.4, 1.2, 1.8);
        this.scene.add(book);
    }
    
    const vialGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.2);
    const vialMat = new THREE.MeshStandardMaterial({ color: 0x00ff88, transparent: true, opacity: 0.7 });
    for(let i=0; i<5; i++) {
        const vial = new THREE.Mesh(vialGeo, vialMat);
        vial.position.set(1 + i*0.15, 1.1, 2.2);
        this.scene.add(vial);
    }

    const candleGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.15);
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xffffaa });
    for(let i=0; i<9; i++) {
        const candle = new THREE.Mesh(candleGeo, candleMat);
        candle.position.set(-4 + (i%3)*0.2, 0.1, -4 + Math.floor(i/3)*0.2);
        this.scene.add(candle);
    }

    // 1 Scroll
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4), new THREE.MeshStandardMaterial({ color: 0xddccaa }));
    scroll.rotation.z = Math.PI/2;
    scroll.position.set(4, 0.1, 4);
    this.scene.add(scroll);
  }


  buildSkullProto() {
    const skullMat = new THREE.MeshStandardMaterial({ color: 0xe3e3d4 });
    const proto = new THREE.Group();
    proto.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skullMat));
    return proto;
  }

  buildDungeonCluesFinal() {
    // 8 Skulls
    const skullProto = this.buildSkullProto();
    for(let i=0; i<8; i++) {
        const sk = skullProto.clone();
        sk.position.set(Math.random()*8-4, 0.1, Math.random()*8-4);
        sk.rotation.y = Math.random()*Math.PI;
        this.scene.add(sk);
    }
    
    // 2 Tilted Tables (Dungeon Style)
    this.buildDistortedTable(new THREE.Vector3(-2.5, 0.25, 2.5), 0.2);
    this.buildDistortedTable(new THREE.Vector3(2.5, 0.25, -2.5), -0.15);

    // 1 Ancient Sword (Central Clue)
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.02), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8 }));
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x442200 }));
    hilt.position.y = -0.6;
    sword.add(blade, hilt);
    sword.position.set(0, 1, 0);
    sword.rotation.z = Math.PI / 8;
    this.scene.add(sword);

    // 4 Corrupted Pillars
    for(let i=0; i<4; i++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 0.8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
        p.position.set(i<2?-4:4, 2.5, i%2?4:-4);
        this.scene.add(p);
    }
  }

  buildLevel2CeilingHint() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    
    // 1. Grunge Background
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle stains and dust
    for(let i=0; i<60; i++) {
        const x = Math.random() * 1024;
        const y = Math.random() * 1024;
        const rad = Math.random() * 60 + 20;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, `rgba(30, 25, 15, ${Math.random() * 0.2})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }

    // Cracks spreading across ceiling
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    for(let i=0; i<12; i++) {
        ctx.beginPath();
        let cx = Math.random() * 1024;
        let cy = Math.random() * 1024;
        ctx.moveTo(cx, cy);
        for(let j=0; j<8; j++) {
            cx += (Math.random() - 0.5) * 80;
            cy += (Math.random() - 0.5) * 80;
            ctx.lineTo(cx, cy);
        }
        ctx.stroke();
    }

    const color = 'rgba(20, 20, 15, 0.7)'; // Faded soot/charcoal
    
    const drawJitterLine = (x1, y1, x2, y2, col, width = 4) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = width + (Math.random() * 2 - 1);
        ctx.beginPath();
        let dx = x2 - x1;
        let dy = y2 - y1;
        let dist = Math.sqrt(dx*dx + dy*dy);
        let steps = Math.floor(dist / 5);
        ctx.moveTo(x1, y1);
        for(let j=1; j<=steps; j++) {
            let px = x1 + (dx * j / steps) + (Math.random() * 3 - 1.5);
            let py = y1 + (dy * j / steps) + (Math.random() * 3 - 1.5);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
    };

    const drawMirror = (x, y, size) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate((Math.random()-0.5)*0.2);
        // Oval frame
        ctx.beginPath();
        for(let i=0; i<=20; i++){
          const ang = (i/20)*Math.PI*2;
          const r1 = size*0.4 + (Math.random()-0.5)*5;
          const r2 = size*0.5 + (Math.random()-0.5)*5;
          const px = Math.cos(ang)*r1;
          const py = Math.sin(ang)*r2;
          if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
        }
        ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
        // Inner "cracked" lines
        drawJitterLine(-size*0.2, -size*0.2, size*0.2, size*0.2, color, 2);
        drawJitterLine(size*0.1, -size*0.3, -size*0.1, size*0.3, color, 2);
        ctx.restore();
    };

    const drawPaper = (x, y, size) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate((Math.random()-0.5)*0.3);
        // Rectangular book/page
        drawJitterLine(-size*0.4, -size*0.3, size*0.4, -size*0.3, color, 4);
        drawJitterLine(size*0.4, -size*0.3, size*0.4, size*0.3, color, 4);
        drawJitterLine(size*0.4, size*0.3, -size*0.4, size*0.3, color, 4);
        drawJitterLine(-size*0.4, size*0.3, -size*0.4, -size*0.3, color, 4);
        // "Lines" of text
        for(let i=-1; i<=1; i++) {
          drawJitterLine(-size*0.25, i*size*0.1, size*0.25, i*size*0.1, 'rgba(0,0,0,0.3)', 2);
        }
        ctx.restore();
    };

    const drawCandles = (x, y, size) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate((Math.random()-0.5)*0.15);
        // Three dripping candles
        for(let i=-1; i<=1; i++) {
          const cx = i * size * 0.3;
          drawJitterLine(cx, -size*0.1, cx, size*0.3, color, 6); // Stem
          // Flame
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.ellipse(cx, -size*0.2, 5, 10, 0, 0, Math.PI*2); ctx.fill();
        }
        ctx.restore();
    };

    const drawWallCrack = (x, y, size) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate((Math.random()-0.5)*0.5);
        // Aggressive jagged crack
        let cx = -size*0.4; let cy = -size*0.4;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.strokeStyle = color; ctx.lineWidth = 6;
        for(let i=0; i<6; i++) {
          cx += size*0.15 + (Math.random()-0.5)*20;
          cy += size*0.15 + (Math.random()-0.5)*20;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        ctx.restore();
    };

    // Arrange in a slightly distorted arc/circle
    const symbols = [drawMirror, drawPaper, drawCandles, drawWallCrack];
    const centerX = 512; const centerY = 512; const radius = 300;
    
    symbols.forEach((drawFn, i) => {
        const ang = (i / symbols.length) * Math.PI * 0.8 - Math.PI * 0.4; // Arc across the top
        const x = centerX + Math.sin(ang) * radius + (Math.random()-0.5)*50;
        const y = centerY - Math.cos(ang) * radius + (Math.random()-0.5)*50;
        drawFn(x, y, 150);
        
        // Faint arrows connecting them
        if (i < symbols.length - 1) {
          const nextAng = ((i+1) / symbols.length) * Math.PI * 0.8 - Math.PI * 0.4;
          const ax1 = centerX + Math.sin(ang + 0.1) * radius;
          const ay1 = centerY - Math.cos(ang + 0.1) * radius;
          const ax2 = centerX + Math.sin(nextAng - 0.1) * radius;
          const ay2 = centerY - Math.cos(nextAng - 0.1) * radius;
          drawJitterLine(ax1, ay1, ax2, ay2, 'rgba(0,0,0,0.15)', 2);
        }
    });

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.MeshStandardMaterial({ 
      map: texture, 
      transparent: true, 
      opacity: 0.6,
      emissive: new THREE.Color(0x332211),
      emissiveIntensity: 0.1
    });

    const hintMesh = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), material);
    hintMesh.position.set(0, 4.95, 0); // Center ceiling
    hintMesh.rotation.x = Math.PI / 2; // Face down
    hintMesh.name = "Level2CeilingHint";
    hintMesh.userData = { 
      type: 'clue', 
      interactable: true,
      msg: "The hierarchy of reflection and flame..." 
    };

    this.scene.add(hintMesh);
    this.interactables.push(hintMesh);
  }

  buildHauntedDungeonGeometry(isExtreme = false) {
    const hauntedCanvas = document.createElement('canvas');
    hauntedCanvas.width = 1024; hauntedCanvas.height = 1024;
    const ctx = hauntedCanvas.getContext('2d');
    
    // Gritty black/red base
    const grad = ctx.createRadialGradient(512, 512, 0, 512, 512, 800);
    grad.addColorStop(0, '#0a0505');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
    
    // Cracks & Blood Drips
    const bloodCount = isExtreme ? 150 : 80;
    for(let i=0; i<bloodCount; i++) {
        ctx.strokeStyle = Math.random() < 0.3 ? 'rgba(40, 0, 0, 0.8)' : 'rgba(80, 0, 0, 0.3)';
        ctx.lineWidth = Math.random()*12;
        ctx.beginPath();
        let x = Math.random()*1024;
        let y = Math.random()*200;
        ctx.moveTo(x, y); 
        ctx.lineTo(x + (Math.random()-0.5)*100, 1024);
        ctx.stroke();
    }

    // Dirt/Grunge
    for(let i=0; i<200; i++) {
        ctx.fillStyle = 'rgba(20, 15, 10, 0.2)';
        ctx.beginPath();
        ctx.arc(Math.random()*1024, Math.random()*1024, Math.random()*50, 0, Math.PI*2);
        ctx.fill();
    }
    
    const wallTex = new THREE.CanvasTexture(hauntedCanvas);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1, metalness: 0.1 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
    
    const room = new THREE.Mesh(new THREE.BoxGeometry(this.roomSize, 5, this.roomSize), [
        wallMat, wallMat, new THREE.MeshStandardMaterial({color: 0}), floorMat, wallMat, wallMat
    ]);
    room.geometry.scale(-1, 1, 1);
    room.position.y = 2.5;
    room.name = 'room';
    this.scene.add(room);
  }

  buildDistortedTable(pos, tilt) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x1a0d00 });
    const table = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 1.5), mat);
    table.add(top);
    table.rotation.z = tilt;
    table.position.copy(pos);
    this.scene.add(table);
  }

  buildDistortedFurniture() {
    // Add scattered broken bits
    for(let i=0; i<15; i++) {
        const bit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial({color: 0x0a0a0a}));
        bit.position.set(Math.random()*8-4, 0.15, Math.random()*8-4);
        bit.rotation.set(Math.random(), Math.random(), Math.random());
        this.scene.add(bit);
    }
  }

  buildAbandonedRoom() {
    // Decay and dirt canvas
    const decayCanvas = document.createElement('canvas');
    decayCanvas.width = 1024;
    decayCanvas.height = 1024;
    const ctx = decayCanvas.getContext('2d');
    
    // Base color (Dull gray-brown)
    ctx.fillStyle = '#5c544d';
    ctx.fillRect(0, 0, 1024, 1024);
    
    // Stains
    for(let i=0; i<300; i++) {
        ctx.fillStyle = `rgba(30, 20, 10, ${Math.random() * 0.4})`;
        ctx.beginPath();
        ctx.arc(Math.random()*1024, Math.random()*1024, Math.random()*80, 0, Math.PI*2);
        ctx.fill();
    }
    
    // Cracks
    ctx.strokeStyle = '#221a15';
    ctx.lineWidth = 1;
    for(let i=0; i<15; i++) {
        let x = Math.random()*1024;
        let y = Math.random()*1024;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for(let j=0; j<20; j++) {
            x += (Math.random()-0.5)*40;
            y += (Math.random()-0.5)*40;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    const wallTex = new THREE.CanvasTexture(decayCanvas);
    wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
    wallTex.repeat.set(2, 1);
    
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1.0 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 1.0 });

    const roomGeo = new THREE.BoxGeometry(this.roomSize, 5, this.roomSize);
    const room = new THREE.Mesh(roomGeo, [
        wallMat, // X+
        wallMat, // X-
        new THREE.MeshStandardMaterial({ color: 0x111111 }), // Y+ (ceil)
        floorMat, // Y- (floor)
        wallMat, // Z+
        wallMat  // Z-
    ]);
    room.geometry.scale(-1, 1, 1); // Invert for interior display
    room.position.y = 2.5;
    this.scene.add(room);
  }

  buildTiltedFurniture() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 1.0 });
    // Table (tilted)
    const tableGroup = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 1), woodMat);
    top.position.y = 0.8;
    tableGroup.add(top);
    const legGeo = new THREE.BoxGeometry(0.08, 0.8, 0.08);
    for(let i=0; i<4; i++) {
        const leg = new THREE.Mesh(legGeo, woodMat);
        leg.position.set((i%2?0.9:-0.9), 0.4, (i<2?0.4:-0.4));
        tableGroup.add(leg);
    }
    tableGroup.rotation.z = 0.1;
    tableGroup.rotation.x = -0.05;
    tableGroup.position.set(0, 0, 2);
    this.scene.add(tableGroup);

    // Broken Chair
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), woodMat);
    chair.position.set(2, 0.25, -2);
    chair.rotation.y = Math.PI/4;
    this.scene.add(chair);
  }

  buildCandleClue(litCount) {
    const candleGroup = new THREE.Group();
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xe0e0d0 });
    const totalCandles = 5;
    
    for(let i=0; i<totalCandles; i++) {
        const candle = new THREE.Group();
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2), candleMat);
        candle.add(stick);
        
        if(i < litCount) {
            const flame = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
            flame.position.y = 0.12;
            candle.add(flame);
            
            const light = new THREE.PointLight(0xffaa00, 0.1, 1);
            light.position.y = 0.15;
            candle.add(light);
        }
        
        candle.position.x = i * 0.15 - (totalCandles*0.15)/2;
        candleGroup.add(candle);
    }
    candleGroup.position.set(-1.5, 0.9, 2.3); // On table
    this.scene.add(candleGroup);
    
    // Interaction
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.3), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.copy(candleGroup.position);
    hitBox.userData = { type: 'clue', interactable: true, msg: `I count ${totalCandles} candles burning...` };
    this.scene.add(hitBox);
    this.interactables.push(hitBox);
  }

  buildBookClue(pageNumber) {
    const bookGroup = new THREE.Group();
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0x4a1a1a }));
    bookGroup.add(cover);
    
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = 128;
    pageCanvas.height = 128;
    const ctx = pageCanvas.getContext('2d');
    ctx.fillStyle = '#f0e6d6';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 60px serif';
    ctx.fillText(pageNumber.toString(), 45, 80);
    
    const pageTex = new THREE.CanvasTexture(pageCanvas);
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.25), new THREE.MeshBasicMaterial({ map: pageTex }));
    page.rotation.x = -Math.PI/2;
    page.position.y = 0.026;
    bookGroup.add(page);
    
    bookGroup.position.set(0.5, 0.9, 1.8); // On table
    bookGroup.rotation.y = -Math.PI/4;
    this.scene.add(bookGroup);

    // Interaction
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.copy(bookGroup.position);
    hitBox.userData = { type: 'clue', interactable: true, msg: `The book is open to page ${pageNumber}.` };
    this.scene.add(hitBox);
    this.interactables.push(hitBox);
  }

  buildMirrorClue(digit) {
    // 1. Mirror on Wall X-
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), new THREE.MeshStandardMaterial({ color: 0x88aaff, metalness: 1, roughness: 0.1 }));
    mirror.position.set(-this.roomSize/2 + 0.05, 2, 0);
    mirror.rotation.y = Math.PI/2;
    this.scene.add(mirror);
    
    // 2. Mirrored digit display inside the mirror (simulated reflection)
    const mirrorCanvas = document.createElement('canvas');
    mirrorCanvas.width = 256;
    mirrorCanvas.height = 256;
    const mCtx = mirrorCanvas.getContext('2d');
    mCtx.fillStyle = '#88aaff';
    mCtx.fillRect(0, 0, 256, 256);
    mCtx.fillStyle = '#fff';
    mCtx.font = 'bold 120px impact';
    mCtx.fillText(digit.toString(), 100, 160); // Normal digit visible ONLY in mirror looking "at" wall behind
    const mirrorDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(mirrorCanvas), transparent: true, opacity: 0.6 }));
    mirrorDisplay.position.set(-this.roomSize/2 + 0.06, 2, 0);
    mirrorDisplay.rotation.y = Math.PI/2;
    this.scene.add(mirrorDisplay);

    // Interaction
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 1), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.copy(mirrorDisplay.position);
    hitBox.userData = { type: 'clue', interactable: true, msg: "A dusty mirror. There's a number reflected in it..." };
    this.scene.add(hitBox);
    this.interactables.push(hitBox);

    // 3. Reversed digit on Wall X+ (opposite mirror)
    const reversedCanvas = document.createElement('canvas');
    reversedCanvas.width = 256;
    reversedCanvas.height = 256;
    const rCtx = reversedCanvas.getContext('2d');
    rCtx.scale(-1, 1);
    rCtx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    rCtx.font = 'bold 120px impact';
    rCtx.fillText(digit.toString(), -160, 160); // Flipped horizontally
    
    const revText = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(reversedCanvas), transparent: true }));
    revText.position.set(this.roomSize/2 - 0.05, 2, 0);
    revText.rotation.y = -Math.PI/2;
    this.scene.add(revText);
  }

  buildCrackClue(digit) {
    const crackCanvas = document.createElement('canvas');
    crackCanvas.width = 512;
    crackCanvas.height = 512;
    const ctx = crackCanvas.getContext('2d');
    ctx.strokeStyle = '#221a15';
    ctx.lineWidth = 4;
    // Paint a subtle, crack-like '4'
    ctx.beginPath();
    ctx.moveTo(200, 100);
    ctx.lineTo(200, 300);
    ctx.lineTo(350, 300);
    ctx.moveTo(350, 150);
    ctx.lineTo(350, 450);
    ctx.stroke();
    
    const crackDigit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(crackCanvas), transparent: true, opacity: 0.4 }));
    crackDigit.position.set(0, 3, this.roomSize/2 - 0.05); // Back wall
    crackDigit.rotation.y = Math.PI;
    this.scene.add(crackDigit);

    // Interaction
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.copy(crackDigit.position);
    hitBox.userData = { type: 'clue', interactable: true, msg: "Deep cracks in the wall. They almost look like a number..." };
    this.scene.add(hitBox);
    this.interactables.push(hitBox);
  }

  buildFakeClues() {
    const fakeCanvas = document.createElement('canvas');
    fakeCanvas.width = 512;
    fakeCanvas.height = 256;
    const fCtx = fakeCanvas.getContext('2d');
    fCtx.fillStyle = '#ff3333';
    fCtx.font = 'bold 60px serif';
    fCtx.fillText("The code is 9182", 20, 100);
    fCtx.font = 'italic 40px serif';
    fCtx.fillText("What you see is not always true", 20, 180);
    
    const fakeText = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fakeCanvas), transparent: true, opacity: 0.8 }));
    fakeText.position.set(-4, 3, -this.roomSize/2 + 0.1); // Front wall
    this.scene.add(fakeText);
  }

  triggerSpookyFlicker() {
    if (!this.pointLight) return;
    const oldIntensity = this.pointLight.intensity;
    this.pointLight.intensity = 0;
    if (this.bulbMat) this.bulbMat.emissiveIntensity = 0;
    
    setTimeout(() => {
        if (this.pointLight) {
            this.pointLight.intensity = oldIntensity;
            if (this.bulbMat) this.bulbMat.emissiveIntensity = 1;
        }
    }, 150);
  }

  update(time) {
    const dt = 0.016; // Approx
    
    // 1. Ghost Behavior
    this.ghosts.forEach(ghost => {
        // Floating
        ghost.mesh.position.y = ghost.baseY + Math.sin(time * 2 + ghost.offset) * 0.15;
        
        // Twitching
        ghost.mesh.rotation.y += (Math.random() - 0.5) * 0.02;
        ghost.mesh.rotation.z = Math.sin(time * 4 + ghost.offset) * 0.05;

        // Eye Flicker
        ghost.eyeMat.emissiveIntensity = 2 + Math.random() * 2;

        // Move slowly toward player (creepy distance)
        if (this.camera) {
            const playerPos = this.camera.position.clone();
            playerPos.y = ghost.mesh.position.y; // Keep on same vertical plane
            const dir = playerPos.sub(ghost.mesh.position);
            const dist = dir.length();
            
            if (dist > 1.5) {
                dir.normalize();
                ghost.mesh.position.add(dir.multiplyScalar(0.005));
                ghost.mesh.lookAt(this.camera.position.x, ghost.mesh.position.y, this.camera.position.z);
            }
        }
    });

    // Jumpscare Animation
    if (this.jumpscareGhost) {
        const rushSpeed = 0.15;
        this.jumpscareGhost.scale.lerp(new THREE.Vector3(8, 8, 8), rushSpeed);
        this.jumpscareGhost.position.lerp(this.camera.position, rushSpeed * 2);
        this.jumpscareGhost.rotation.z += 0.2;
    }

    // 2. Random Scary Events (Jump Scares)
    if (this.nextScaryEvent > 0) {
        this.scarySoundTimer += dt;
        if (this.scarySoundTimer >= this.nextScaryEvent) {
            import('./AudioManager.js').then(m => {
                m.audioManager.playScaryTrigger(() => {
                    this.triggerSpookyFlicker();
                    // Twitch ghosts on sound
                    this.ghosts.forEach(g => g.mesh.rotation.z += (Math.random()-0.5) * 0.5);
                });
            });
            this.scarySoundTimer = 0;
            this.nextScaryEvent = 8 + Math.random() * 15;
        }
    }

    // 3. Level 3 Effects (Float & Shake)
    if (this.isFloating) {
        this.floatObjects.forEach(item => {
            item.obj.position.y = item.baseY + Math.sin(time * 2 + item.offset) * 0.1;
            item.obj.rotation.x += 0.01;
            item.obj.rotation.z += 0.01;
        });
    }

    if (this.isShaking && this.camera) {
        const shake = this.shakeIntensity;
        this.camera.position.x += (Math.random() - 0.5) * shake;
        this.camera.position.y += (Math.random() - 0.5) * shake;
        this.camera.position.z += (Math.random() - 0.5) * shake;
    }
    if (this.pointLight && this.bulbMat) {
        // Random State-Based Flickering
        if (time > this.nextFlickerChange) {
            const rand = Math.random();
            
            if (rand < 0.2) { // 20% chance of subtle dimming
                this.currentLightState = 'dim';
                this.nextFlickerChange = time + Math.random() * 0.3;
            } else {
                this.currentLightState = 'normal';
                this.nextFlickerChange = time + Math.random() * 3.0;
            }
        }

        let targetIntensity = 1.0; // Brighter main light
        if (this.currentLightState === 'dim') targetIntensity = 0.6 + Math.random() * 0.2;

        // Smoothly interp to target but with some high-frequency jitter if dim/normal
        const jitter = (this.currentLightState !== 'off') ? (Math.random() * 0.1 - 0.05) : 0;
        this.pointLight.intensity = THREE.MathUtils.lerp(this.pointLight.intensity, targetIntensity + jitter, 0.2);
        
        // Match bulb mesh emissive to the light intensity for realism
        this.bulbMat.emissiveIntensity = this.pointLight.intensity * 2;
    }
  }

  buildVictoryLevel() {
    // 1. Scene Background & Fog
    this.scene.background = new THREE.Color(0x87CEEB); // Sky Blue
    this.scene.fog = new THREE.Fog(0x87CEEB, 10, 50);
    
    // 2. Bright Heavenly Light
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.5);
    sunLight.position.set(5, 10, 5);
    this.scene.add(sunLight);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    
    // 3. Grass Platform
    const grassGeo = new THREE.CircleGeometry(20, 32);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x44aa44, roughness: 0.8 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    this.scene.add(grass);
    
    // 4. Golden Gate (Visual only)
    const gate = new THREE.Group();
    const pillar1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4, 0.5), new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8 }));
    const pillar2 = pillar1.clone();
    pillar1.position.set(-2, 2, -5);
    pillar2.position.set(2, 2, -5);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8 }));
    arch.position.set(0, 4, -5);
    gate.add(pillar1, pillar2, arch);
    this.scene.add(gate);
    
    // 5. Final Message in the sky
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 100px serif';
    ctx.textAlign = 'center';
    ctx.fillText("FREEDOM AT LAST", 512, 128);
    const text = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
    text.position.set(0, 6, -10);
    this.scene.add(text);

    // Initial player position in the light
    if (this.camera) {
        this.camera.position.set(0, 1.6, 10);
        this.camera.lookAt(0, 2, 0);
    }
  }

  spawnGhosts(count, targetPos) {
      for (let i = 0; i < count; i++) {
          const ghost = this.createGhost();
          
          if (count === 1) {
              // Spawn near player (behind them subtly)
              const spawnDir = new THREE.Vector3(0, 0, 2).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI * 2);
              ghost.position.copy(targetPos).add(spawnDir);
          } else {
              // Randomly around room
              ghost.position.set(Math.random() * 8 - 4, 1.5, Math.random() * 8 - 4);
          }
          
          ghost.position.y = 1.5;
          this.scene.add(ghost);
          this.ghosts.push({
              mesh: ghost,
              baseY: 1.5,
              offset: Math.random() * Math.PI * 2,
              eyeMat: ghost.userData.eyeMat
          });
      }
  }

  createGhost() {
      const group = new THREE.Group();
      const ghostMat = new THREE.MeshStandardMaterial({
          color: 0xcccccc,
          transparent: true,
          opacity: 0.4,
          roughness: 1,
          emissive: 0x444444
      });

      // Head (distorted)
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), ghostMat);
      head.scale.set(1.2, 1.5, 1);
      group.add(head);

      // Torso (stretched)
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.01, 1), ghostMat);
      torso.position.y = -0.6;
      group.add(torso);

      // Limbs (broken/stretched)
      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), ghostMat);
      arm1.position.set(0.25, -0.4, 0);
      arm1.rotation.z = Math.PI / 6;
      group.add(arm1);

      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), ghostMat);
      arm2.position.set(-0.25, -0.4, 0);
      arm2.rotation.z = -Math.PI / 6;
      group.add(arm2);

      // Face (Hollow)
      const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), holeMat);
      eyeL.position.set(-0.08, 0.05, 0.15);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), holeMat);
      eyeR.position.set(0.08, 0.05, 0.15);
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), holeMat);
      mouth.position.set(0, -0.05, 0.15);
      mouth.scale.set(0.5, 1, 0.5);
      group.add(eyeL, eyeR, mouth);

      // Glowing Eyes
      const eyeMat = new THREE.MeshStandardMaterial({ 
          color: 0xff0000, 
          emissive: 0xff0000, 
          emissiveIntensity: 2 
      });
      const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeMat);
      pupilL.position.set(-0.08, 0.05, 0.18);
      const pupilR = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeMat);
      pupilR.position.set(0.08, 0.05, 0.18);
      group.add(pupilL, pupilR);

      group.userData.eyeMat = eyeMat;
      return group;
  }

  triggerJumpscare3D() {
      if (!this.camera) return;
      
      this.jumpscareGhost = this.createGhost();
      this.scene.add(this.jumpscareGhost);

      // Position right in front of camera but slightly further to allow for "rush"
      const dir = new THREE.Vector3(0, 0, -1);
      dir.applyQuaternion(this.camera.quaternion);
      this.jumpscareGhost.position.copy(this.camera.position).add(dir.clone().multiplyScalar(2)); // Start at 2m
      this.jumpscareGhost.lookAt(this.camera.position);

      // Intensity effects
      this.isShaking = true;
      this.shakeIntensity = 0.5; // High intensity

      // Rapid "Rush" handled in update() lerp, but we can set a flag for faster lerp
      this.jumpscareGhost.userData.isRushing = true;

      // Reset after a bit
      setTimeout(() => {
          if (this.jumpscareGhost) {
              this.scene.remove(this.jumpscareGhost);
              this.jumpscareGhost = null;
          }
          this.isShaking = false;
      }, 1000);
  }

  stopLevel3Sequence() {
      this.level3Active = false;
  }

  getRandomCluePosition() {
      const side = Math.floor(Math.random() * 5); // 0:Left, 1:Right, 2:Front, 3:Back, 4:Floor
      const pos = new THREE.Vector3();
      const rot = new THREE.Euler();
      const range = this.roomSize / 2 - 1.0;

      if (side === 0) { // Left wall
          pos.set(-4.92, 2 + Math.random() * 1.5, (Math.random() - 0.5) * range * 2);
          rot.set(0, Math.PI / 2, 0);
      } else if (side === 1) { // Right wall
          pos.set(4.92, 2 + Math.random() * 1.5, (Math.random() - 0.5) * range * 2);
          rot.set(0, -Math.PI / 2, 0);
      } else if (side === 2) { // Front wall
          pos.set((Math.random() - 0.5) * range * 2, 2 + Math.random() * 1.5, -4.92);
          rot.set(0, 0, 0);
      } else if (side === 3) { // Back wall
          pos.set((Math.random() - 0.5) * range * 2, 2 + Math.random() * 1.5, 4.92);
          rot.set(0, Math.PI, 0);
      } else { // Floor
          pos.set((Math.random() - 0.5) * 6, 0.05, (Math.random() - 0.5) * 6);
          rot.set(-Math.PI / 2, 0, 0);
      }
      return { pos, rot };
  }

  triggerLevel3MemorySequence() {
      if (!this.level3Active) return;

      const sequence = ["8", "2", "1", "4"];
      let step = 0;

      const displayCanvas = document.createElement('canvas');
      displayCanvas.width = 512; displayCanvas.height = 512;
      const dCtx = displayCanvas.getContext('2d');
      const texture = new THREE.CanvasTexture(displayCanvas);
      const displayMat = new THREE.MeshBasicMaterial({ 
          map: texture, 
          transparent: true, 
          opacity: 0.95,
          side: THREE.DoubleSide 
      });
      const displayMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), displayMat);
      this.scene.add(displayMesh);

      const runStep = () => {
          if (!this.level3Active) {
              this.scene.remove(displayMesh);
              return;
          }

          if (step >= sequence.length) {
              // End of sequence: hide mesh and wait 15s to repeat
              this.scene.remove(displayMesh);
              
              setTimeout(() => {
                  if (this.level3Active) this.triggerLevel3MemorySequence();
              }, 15000); // 15s gap between cycles
              return;
          }

          const char = sequence[step];
          const transform = this.getRandomCluePosition();
          displayMesh.position.copy(transform.pos);
          displayMesh.rotation.copy(transform.rot);

          // Draw Number with Neon Glow
          dCtx.clearRect(0, 0, 512, 512);
          dCtx.shadowColor = 'rgba(255, 0, 0, 1)';
          dCtx.shadowBlur = 35;
          dCtx.fillStyle = 'white';
          dCtx.font = 'bold 360px serif';
          dCtx.textAlign = 'center';
          dCtx.textBaseline = 'middle';
          dCtx.fillText(char, 256, 256);
          dCtx.shadowBlur = 0;
          dCtx.fillText(char, 256, 256);
          texture.needsUpdate = true;

          // Horror Interruption (overlapping)
          setTimeout(() => {
              if (!this.level3Active) return;
              if (step === 0) this.triggerSpookyFlicker();
              else if (step === 1) import('./AudioManager.js').then(m => m.audioManager.playWhisper());
              else if (step === 2) {
                  this.spawnGhosts(1, this.camera ? this.camera.position : new THREE.Vector3(0, 1.6, 2));
                  setTimeout(() => {
                      const g = this.ghosts.pop();
                      if (g) this.scene.remove(g.mesh);
                  }, 700);
              }
          }, 800);

          // Visible for 2 seconds
          setTimeout(() => {
              dCtx.clearRect(0, 0, 512, 512);
              texture.needsUpdate = true;
              step++;
              setTimeout(runStep, 600); // 0.6s gap between numbers
          }, 2000);
      };

      runStep();
  }

  buildLevel3Hints() {
      // Hint 1: Scratched/Blood Wall
      const hintCanvas1 = document.createElement('canvas');
      hintCanvas1.width = 512; hintCanvas1.height = 128;
      const ctx1 = hintCanvas1.getContext('2d');
      ctx1.fillStyle = 'rgba(120, 0, 0, 0.7)';
      ctx1.font = 'italic 36px serif';
      ctx1.fillText("Remember before fear takes over", 10, 80);
      
      const hint1 = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hintCanvas1), transparent: true }));
      hint1.position.set(-3, 1.5, -4.9);
      this.scene.add(hint1);

      // Hint 2: Keypad shadow
      const hintCanvas2 = document.createElement('canvas');
      hintCanvas2.width = 512; hintCanvas2.height = 128;
      const ctx2 = hintCanvas2.getContext('2d');
      ctx2.fillStyle = 'rgba(40, 40, 40, 0.5)';
      ctx2.font = '28px serif';
      ctx2.fillText("It happens only once", 10, 80);
      
      const hint2 = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hintCanvas2), transparent: true }));
      hint2.position.set(0, 0.6, -1.8); // Near the box
      hint2.rotation.x = -Math.PI/2;
      this.scene.add(hint2);
  }
}
