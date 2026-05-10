// Interaction.js
import * as THREE from 'three';
import { audioManager } from './AudioManager.js';

export class InteractionManager {
  constructor(camera, scene, game, interactables) {
    this.camera = camera;
    this.scene = scene;
    this.game = game;
    this.interactables = interactables;

    this.raycaster = new THREE.Raycaster();
    this.centerPosition = new THREE.Vector2(0, 0); // Always center for crosshair
    
    this.hoveredObject = null;
    this.crosshair = document.getElementById('crosshair');
    
    // Keypad UI Elements
    this.keypadScreen = document.getElementById('keypad-screen');
    this.passwordInput = document.getElementById('password-input');
    this.submitPwdBtn = document.getElementById('submit-pwd-btn');
    this.closeKeypadBtn = document.getElementById('close-keypad-btn');
    this.pwdErrorMsg = document.getElementById('pwd-error-msg');
    
    // Level-specific passwords
    this.levelCodes = {
        1: "4387",
        2: "3534",
        3: "8214"
    };
    
    this.setupKeypad();
    
    // Bind click event exclusively to the DOM to avoid breaking requestAnimationFrame
    document.addEventListener('mousedown', (e) => {
      if (this.game.controls.controls.isLocked && e.button === 0) {
        this.onClick();
      }
    });
  }

  get correctCode() {
    return this.levelCodes[this.game.currentLevel] || "0000";
  }

  setupKeypad() {
    this.submitPwdBtn.addEventListener('click', () => {
      this.checkCode();
    });

    this.passwordInput.addEventListener('keydown', (e) => {
      if (e.key === "Enter") {
        this.checkCode();
      }
    });

    this.closeKeypadBtn.addEventListener('click', () => {
      this.closeKeypad();
    });
  }

  checkCode() {
    const currentCode = this.passwordInput.value.trim();
    
    if (currentCode === this.correctCode) {
      this.passwordInput.classList.add('success');
      this.pwdErrorMsg.style.display = 'none';
      audioManager.playPickupSound();
      
      setTimeout(() => {
        this.closeKeypad();
        this.openLockbox();
      }, 800);
    } else {
      this.passwordInput.classList.add('error');
      this.pwdErrorMsg.style.display = 'block';
      this.pwdErrorMsg.style.opacity = '1';
      audioManager.playErrorSound();
      
      if (this.game.currentLevel === 3) {
        this.game.handleLevel3Mistake();
      }
      
      setTimeout(() => {
        this.passwordInput.classList.remove('error');
        this.pwdErrorMsg.style.opacity = '0';
      }, 1000);
    }
  }

  openKeypad() {
    this.game.controls.unlock();
    this.keypadScreen.classList.add('active');
    this.passwordInput.value = "";
    this.passwordInput.classList.remove('success', 'error');
    this.pwdErrorMsg.style.opacity = '0';
    
    // Auto focus the input after a tiny delay so the user can immediately type
    setTimeout(() => {
      this.passwordInput.focus();
    }, 50);
  }

  closeKeypad() {
    this.keypadScreen.classList.remove('active');
    this.passwordInput.blur();
    
    // Give browser time to fade out before re-locking
    setTimeout(() => {
      this.game.controls.lock();
    }, 50);
  }

  openLockbox() {
    const box = this.game.world.boxMesh || this.game.world.boxGroup;
    if (box) {
        box.userData.open = true;
        
        // Remove interactable flag from children/hitbox
        box.traverse((child) => {
            if (child.userData) child.userData.interactable = false;
        });

        audioManager.playBoxOpenSound();
        this.game.world.openBoxLid();
        
        this.game.showMessage("Box unlocked!");
        console.log("Item received");
        
        // Directly add the key to inventory instead of waiting for a click
        this.game.addToInventory("Key");
        audioManager.playPickupSound();
        
        // Make sure the internal key mesh is inaccessible natively
        const keyMesh = this.game.world.keyMesh;
        if (keyMesh) {
            keyMesh.visible = false;
        }
    }
  }

  update() {
    if (!this.game.controls.controls.isLocked) return;

    this.raycaster.setFromCamera(this.centerPosition, this.camera);
    // Flat intersection against interactables only. extremely fast!
    const intersects = this.raycaster.intersectObjects(this.interactables, true);
    
    // Debug: Log detection if focused on something
    if (intersects.length > 0) {
        // console.log('[Interaction] Detected:', intersects[0].object.name);
    }

    if (intersects.length > 0) {
      let obj = intersects[0].object;
      
      // Fast parent resolution -> no recursive while-loops!
      if (!obj.userData.interactable && obj.parent && obj.parent.userData.interactable) {
          obj = obj.parent;
      }
      
      if (obj.userData && obj.userData.interactable && obj.visible) {
        if (this.hoveredObject !== obj) {
          this.removeHighlight();
          this.hoveredObject = obj;
          this.addHighlight(this.hoveredObject);
          this.crosshair.classList.add('interactable');
          console.log('[Interaction] Hovered over:', obj.name || obj.userData.type);
        }
      } else {
        this.clearHover();
      }
    } else {
      this.clearHover();
    }
  }

  clearHover() {
    if (this.hoveredObject) {
      this.removeHighlight();
      this.hoveredObject = null;
      this.crosshair.classList.remove('interactable');
    }
  }

  addHighlight(object) {
    if (object.material && object.material.emissive) {
      if (!object.userData.origEmissive) {
          object.userData.origEmissive = object.material.emissive.clone();
      }
      if (!object.userData.origEmissiveIntensity) {
          object.userData.origEmissiveIntensity = object.material.emissiveIntensity || 0;
      }
      
      if (object.userData.type === 'clue') {
          object.material.emissive.setHex(0xffaaaa); // Reddish glow
          object.material.emissiveIntensity = 0.8;
          audioManager.playClueWhisper();
      } else {
          object.material.emissive.setHex(0x333333);
      }
    } else if (object.children) {
      object.children.forEach(child => {
         if (child.material && child.material.emissive) {
            if (!child.userData.origEmissive) child.userData.origEmissive = child.material.emissive.clone();
            if (!child.userData.origEmissiveIntensity) child.userData.origEmissiveIntensity = child.material.emissiveIntensity || 0;
            child.material.emissive.setHex(0x333333);
         }
      });
    }
  }

  removeHighlight() {
    if (!this.hoveredObject) return;
    
    if (this.hoveredObject.material && this.hoveredObject.material.emissive && this.hoveredObject.userData.origEmissive) {
       this.hoveredObject.material.emissive.copy(this.hoveredObject.userData.origEmissive);
       if (this.hoveredObject.userData.origEmissiveIntensity !== undefined) {
           this.hoveredObject.material.emissiveIntensity = this.hoveredObject.userData.origEmissiveIntensity;
       }
    } else if (this.hoveredObject.children) {
       this.hoveredObject.children.forEach(child => {
         if (child.material && child.material.emissive && child.userData.origEmissive) {
            child.material.emissive.copy(child.userData.origEmissive);
            if (child.userData.origEmissiveIntensity !== undefined) {
                child.material.emissiveIntensity = child.userData.origEmissiveIntensity;
            }
         }
       });
    }
  }

  onClick() {
    if (this.hoveredObject) {
      audioManager.playClickSound();
      console.log('[Interaction] Box clicked - Identification Check:', this.hoveredObject.name);
      console.log('[Interaction] Clicked on:', this.hoveredObject.name || this.hoveredObject.userData.type);
      const type = this.hoveredObject.userData.type;
      
      if (type === 'lockbox') {
        if (!this.hoveredObject.userData.open) {
          console.log('[Interaction] Opening Keypad...');
          this.openKeypad();
        }
      } 
      else if (type === 'key') {
        audioManager.playPickupSound();
        this.game.addToInventory("Key");
        this.hoveredObject.visible = false;
        this.hoveredObject.userData.interactable = false;
        this.clearHover();
      }
      else if (type === 'door') {
        if (this.game.hasItem("Key")) {
          audioManager.playDoorOpenSound();
          this.game.showMessage("Level Complete!");
          this.hoveredObject.userData.interactable = false;
          this.game.world.openDoor();
          this.clearHover();
          
          setTimeout(() => {
            this.game.nextLevel();
          }, 2000);
          
        } else {
          audioManager.playErrorSound();
          this.game.showMessage("It's locked. I need a key.");
        }
      }
      else if (type === 'clue') {
          const msg = this.hoveredObject.userData.msg || "Interesting...";
          this.game.showMessage(msg);
      }
    }
  }
}
