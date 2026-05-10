// Game.js
import { audioManager } from './AudioManager.js';
import { HintSystem } from './HintSystem.js';

export class Game {
  constructor(world, controlsManager) {
    this.world = world;
    this.controls = controlsManager;
    
    this.isRunning = false;
    this.timeRemaining = 5 * 60; // 5 minutes in seconds
    this.timerInterval = null;
    
    this.inventory = []; // Strings of item IDs
    this.currentLevel = 1;
    this.level3Attempts = 0;
    this.playerName = "";
    this.isRenderingPaused = false;
    
    this.hintSystem = new HintSystem();
    
    // UI Elements
    this.timerEl = document.getElementById('timer');
    this.inventoryListEl = document.getElementById('inventory-list');
    this.startScreen = document.getElementById('start-screen');
    this.endScreen = document.getElementById('end-screen');
    this.hud = document.getElementById('hud');
    this.endTitle = document.getElementById('end-title');
    this.endMessage = document.getElementById('end-message');
    this.messageToastEl = document.getElementById('message-toast');
    this.keypadScreen = document.getElementById('keypad-screen');
    
    // Level Transition UI
    this.levelNameEl = document.getElementById('level-name');
    
    this.jumpscareOverlay = document.getElementById('jumpscare-overlay');
    this.jumpscareImg = document.getElementById('jumpscare-image');
    this.deathScreen = document.getElementById('death-screen');
    
    this.levelOverlay = document.getElementById('level-overlay');
    this.levelAnnouncement = document.getElementById('level-announcement');
    
    this.toastTimeout = null;
    document.getElementById('restart-btn').addEventListener('click', () => location.reload());
    
    // Re-lock pointer lock if they click the HUD during gameplay (e.g., if they hit ESC to unlock)
    this.hud.addEventListener('mousedown', () => {
      if (this.isRunning && !this.controls.controls.isLocked && !this.keypadScreen.classList.contains('active')) {
        this.controls.lock();
      }
    });
  }

  start(name = "Player") {
    this.playerName = name;
    this.isRenderingPaused = false;
    
    // Reset state for new session
    this.currentLevel = 1;
    this.inventory = [];
    this.inventoryListEl.innerHTML = '';
    this.timeRemaining = 5 * 60;
    if (this.timerInterval) clearInterval(this.timerInterval);

    this.hud.classList.add('active');
    
    this.isRunning = true;
    this.hintSystem.start();
    audioManager.playLevelMusic(1);
    
    // Initialize Level 1
    this.world.loadLevel(1);
    
    this.showMessage(`Welcome, ${name}! Find your way out.`);
    
    this.controls.lock(); // Request pointer lock
    
    this.timerInterval = setInterval(() => {
      this.updateTimer();
    }, 1000);
  }

  nextLevel() {
    if (this.currentLevel >= 3) {
        this.gameOver(true);
        return;
    }

    this.isRunning = false;
    this.controls.unlock();
    this.world.stopLevel3Sequence();
    
    console.log(`[Game] Transitioning from Level ${this.currentLevel} to ${this.currentLevel + 1}`);
    
    // 1. Fade OUT
    this.levelOverlay.classList.add('active');
    
    // Check if moving to Victory Scene
    const isVictory = this.currentLevel === 3;
    if (isVictory) {
        this.levelOverlay.classList.add('victory-white-out');
    }

    setTimeout(() => {
        this.currentLevel++;
        this.level3Attempts = 0; // Reset
        
        // 2. Reset Player & Room
        this.controls.controls.object.position.set(0, 1.6, 2);
        this.inventory = [];
        this.inventoryListEl.innerHTML = '';
        this.world.loadLevel(this.currentLevel);
        
        // 3. Update Announcement
        if (this.currentLevel === 4) {
            this.levelNameEl.innerText = `YOU ARE FREE`;
            this.timeRemaining = Infinity; // No timer in heaven
            clearInterval(this.timerInterval);
        } else {
            this.levelNameEl.innerText = `LEVEL ${this.currentLevel}`;
        }
        this.levelAnnouncement.classList.add('active');
        
        // 4. Timer Reset
        if (this.currentLevel === 2) this.timeRemaining = 5 * 60;
        if (this.currentLevel === 3) this.timeRemaining = 3 * 60; // Harder Level 3
        
        setTimeout(() => {
            // 5. Fade IN
            this.levelAnnouncement.classList.remove('active');
            this.levelOverlay.classList.remove('active');
            if (isVictory) this.levelOverlay.classList.remove('victory-white-out');
            
            this.isRunning = true;
            this.controls.lock();
            
            // If victory, trigger final credits after 10 seconds of walking around
            if (this.currentLevel === 4) {
                setTimeout(() => {
                    this.gameOver(true);
                }, 10000);
            }
        }, isVictory ? 5000 : 3000); // Longer fade for victory

    }, 1500);
  }

  updateTimer() {
    if (!this.isRunning) return;
    
    this.timeRemaining--;
    
    const m = Math.floor(this.timeRemaining / 60).toString().padStart(2, '0');
    const s = (this.timeRemaining % 60).toString().padStart(2, '0');
    this.timerEl.innerText = `${m}:${s}`;
    
    if (this.timeRemaining <= 60) {
      this.timerEl.classList.add('timer-warning');
    }
    
    if (this.timeRemaining <= 0) {
      this.gameOver(false);
    }
  }

  gameOver(escaped) {
    this.isRunning = false;
    this.hintSystem.stop();
    clearInterval(this.timerInterval);
    this.controls.unlock();
    
    // Stop background music on game over
    audioManager.stopMusic();
    
    if (escaped) {
        this.playOutroVideo();
        return;
    }

    this.hud.classList.remove('active');
    this.endScreen.classList.remove('hidden');
    
    // Force tiny delay to allow CSS transitions or frame updates
    setTimeout(() => {
      this.endScreen.classList.add('active');
      this.endTitle.innerText = escaped ? "You Escaped!" : "Game Over";
      this.endMessage.innerText = escaped ? "Congratulations, you have found the way out." : "You ran out of time.";
      this.endTitle.style.background = escaped ? "linear-gradient(90deg, #00ff88 0%, #00b8ff 100%)" : "linear-gradient(90deg, #ff3366 0%, #ff9933 100%)";
      this.endTitle.style.webkitBackgroundClip = "text";
    }, 100);
  }

  addToInventory(item) {
    this.inventory.push(item);
    
    // Update UI
    const li = document.createElement('li');
    li.className = 'inventory-item';
    li.innerText = item;
    this.inventoryListEl.appendChild(li);
    
    this.showMessage(`Picked up: ${item}`);
  }

  hasItem(item) {
    return this.inventory.includes(item);
  }

  handleLevel3Mistake() {
    this.level3Attempts++;
    console.log(`[Game] Wrong code entered. Level 3 Attempts: ${this.level3Attempts}/3`);

    const playerPos = this.controls.controls.object.position;

    if (this.level3Attempts === 1) {
        this.showMessage("The spirits are awakening...");
        this.world.spawnGhosts(1, playerPos);
        audioManager.playWhisper();
    } else if (this.level3Attempts === 2) {
        this.showMessage("THEY ARE WATCHING YOU");
        this.world.spawnGhosts(3, playerPos); // Total ghosts 4
        this.world.startRoomShaking();
        this.world.triggerSpookyFlicker();
        audioManager.playKnock();
        audioManager.playScaryTrigger();
    } else if (this.level3Attempts >= 3) {
        this.triggerDeathSequence();
    }
  }

  triggerDeathSequence() {
    this.isRunning = false;
    this.controls.unlock();
    this.hud.classList.remove('active');
    this.world.stopLevel3Sequence();
    
    // Final Scare Sequence
    // Step 1: Sudden silence
    audioManager.stopMusic();
    audioManager.stopScaryAmbient();
    
    setTimeout(() => {
        // Step 2 & 3: 3D Jumpscare & Scream
        this.world.triggerJumpscare3D();
        audioManager.playHorrorScream();

        // Step 4: Screen Flash
        const flash = document.createElement('div');
        flash.id = "death-flash";
        flash.style.position = 'fixed';
        flash.style.top = '0';
        flash.style.left = '0';
        flash.style.width = '100vw';
        flash.style.height = '100vh';
        flash.style.backgroundColor = Math.random() > 0.5 ? 'white' : 'red';
        flash.style.zIndex = '9999';
        flash.style.pointerEvents = 'none';
        document.body.appendChild(flash);
        
        setTimeout(() => {
            flash.style.opacity = '0';
            flash.style.transition = 'opacity 0.5s';
            setTimeout(() => {
                if(flash.parentNode) document.body.removeChild(flash);
            }, 500);
        }, 300);
        
        // Step 5: Death Screen ("YOU DIED")
        setTimeout(() => {
            if (this.currentLevel === 3) { // Force death screen for Level 3
                this.deathScreen.classList.remove('hidden');
                setTimeout(() => this.deathScreen.classList.add('active'), 50);
            }
            
            // Step 6: Restart from Level 1
            setTimeout(() => {
                location.reload();
            }, 3000);
        }, 800);
    }, 400); // 0.4s silence
  }

  showMessage(msg) {
    this.messageToastEl.innerText = msg;
    this.messageToastEl.classList.add('show');
    
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      this.messageToastEl.classList.remove('show');
    }, 3000);
  }

  playOutroVideo() {
    const outroContainer = document.getElementById('outro-container');
    const video = document.getElementById('outro-video');
    
    if (!outroContainer || !video) {
        console.error("Outro system missing, returning to start screen.");
        this.returnToStartScreen();
        return;
    }

    // Ensure game is paused and UI is clean
    this.isRunning = false;
    this.isRenderingPaused = true;
    this.controls.unlock();
    this.hud.classList.remove('active');
    this.world.stopLevel3Sequence();
    audioManager.stopMusic();

    outroContainer.classList.add('active');

    const onOutroEnd = () => {
        outroContainer.classList.remove('active');
        video.pause();
        this.returnToStartScreen();
        
        video.removeEventListener('ended', onOutroEnd);
        video.removeEventListener('error', onOutroError);
    };

    const onOutroError = () => {
        console.error("Outro video failed. Skipping to start screen.");
        onOutroEnd();
    };

    video.addEventListener('ended', onOutroEnd);
    video.addEventListener('error', onOutroError);

    video.play().catch(err => {
        console.error("Outro autoplay failed:", err);
        onOutroEnd();
    });
  }

  returnToStartScreen() {
    this.isRenderingPaused = false;
    const startScreen = document.getElementById('start-screen');
    if (startScreen) {
        startScreen.style.display = 'flex';
        // Force reflow
        void startScreen.offsetWidth;
        startScreen.classList.add('active');
    }
  }
}

