// Controls.js
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

export class ControlsManager {
  constructor(camera, domElement) {
    this.camera = camera;
    this.controls = new PointerLockControls(camera, domElement);

    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;

    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.speed = 30.0; // Optimized movement speed
    
    // Player settings
    this.playerHeight = 1.6;
    this.camera.position.y = this.playerHeight;
    this.camera.position.z = 2; // Start position

    // Flashlight Setup
    // Increased intensity (3.0) and slightly wider angle (Math.PI / 6) for better visibility
    this.flashlight = new THREE.SpotLight(0xffffff, 3, 25, Math.PI / 6, 0.5, 1);
    this.flashlight.position.set(0, 0, 0.2); // Slightly more offset to prevent clipping
    this.camera.add(this.flashlight);
    
    // The target needs to be slightly in front of the camera, moving with it
    this.flashlight.target.position.set(0, 0, -1);
    this.camera.add(this.flashlight.target);
    
    this.isFlashlightOn = true;
    this.flashlightTargetIntensity = 2; // ON by default


    this.prevTime = performance.now();

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);

    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) {
        console.log('[Controls] Pointer lock is ACTIVE');
      } else {
        console.log('[Controls] Pointer lock is LOST');
      }
    });

    // Clicking the view area directly locks controls manually 
    // to ensure user always can enter
    domElement.addEventListener('click', () => {
      if (!this.controls.isLocked) {
        this.controls.lock();
      }
    });
  }

  lock() {
    this.controls.lock();
  }

  unlock() {
    this.controls.unlock();
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
  }

  onKeyDown(event) {
    if (!this.controls.isLocked) return;
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW': this.moveForward = true; break;
      case 'ArrowLeft':
      case 'KeyA': this.moveLeft = true; break;
      case 'ArrowDown':
      case 'KeyS': this.moveBackward = true; break;
      case 'ArrowRight':
      case 'KeyD': this.moveRight = true; break;
      case 'KeyF': 
        this.isFlashlightOn = !this.isFlashlightOn;
        this.flashlightTargetIntensity = this.isFlashlightOn ? 3 : 0;
        console.log(`Flashlight ${this.isFlashlightOn ? 'ON' : 'OFF'}`);
        break;
    }
  }

  onKeyUp(event) {
    if (!this.controls.isLocked) return;
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW': this.moveForward = false; break;
      case 'ArrowLeft':
      case 'KeyA': this.moveLeft = false; break;
      case 'ArrowDown':
      case 'KeyS': this.moveBackward = false; break;
      case 'ArrowRight':
      case 'KeyD': this.moveRight = false; break;
    }
  }

  update() {
    if (!this.controls.isLocked) {
      this.prevTime = performance.now();
      return;
    }

    const time = performance.now();
    const delta = (time - this.prevTime) / 1000;
    this.prevTime = time;

    // Ensure delta doesn't spiral out of control on lag spikes
    if (delta > 0.1) return;

    // Smooth Flashlight Toggle
    if (this.flashlight) {
      this.flashlight.intensity = THREE.MathUtils.lerp(this.flashlight.intensity, this.flashlightTargetIntensity, 0.1);
    }

    this.velocity.x -= this.velocity.x * 10.0 * delta;
    this.velocity.z -= this.velocity.z * 10.0 * delta;

    this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
    this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
    this.direction.normalize();

    if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * this.speed * delta;
    if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * this.speed * delta;

    this.controls.moveRight(-this.velocity.x * delta);
    this.controls.moveForward(-this.velocity.z * delta);
    
    // Lock Y axis to prevent floating
    this.controls.object.position.y = this.playerHeight;
    
    // Bounding Box to prevent leaving room (Super lightweight, no Box3 math)
    const limitX = 4.5;
    const limitZ = 4.5;
    
    this.controls.object.position.x = Math.max(-limitX, Math.min(limitX, this.controls.object.position.x));
    this.controls.object.position.z = Math.max(-limitZ, Math.min(limitZ, this.controls.object.position.z));
    
    // Optional debug movement logging (throttled to avoid console spam)
    if ((this.velocity.x !== 0 || this.velocity.z !== 0) && Math.random() < 0.05) {
       console.log(`[Controls] Player at X:${this.controls.object.position.x.toFixed(2)}, Z:${this.controls.object.position.z.toFixed(2)}`);
    }
  }
}
