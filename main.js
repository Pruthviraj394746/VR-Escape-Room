// main.js
import * as THREE from 'three';
import { World } from './src/World.js';
import { ControlsManager } from './src/Controls.js';
import { InteractionManager } from './src/Interaction.js';
import { Game } from './src/Game.js';

// Setup basic Three.JS infrastructure
const container = document.getElementById('app');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a10); // Dark atmosphere
scene.fog = new THREE.Fog(0x0a0a10, 2, 15);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Limit pixel ratio for performance
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Initialize game systems
const world = new World(scene);
world.camera = camera;
const controls = new ControlsManager(camera, renderer.domElement);
const game = new Game(world, controls);
const interaction = new InteractionManager(camera, scene, game, world.interactables);

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Avoid relying on main.js for audio update if it's not imported here
// but we can import audioManager
import { audioManager } from './src/AudioManager.js';

// Render loop
let globalRenderLoopActive = false;

function animate() {
    if (!globalRenderLoopActive) return;
    
    requestAnimationFrame(animate);

    const time = performance.now() * 0.001;

    // Only update movement and interactions if the game is running
    // Game controls object handles 'isLocked' check internally
    if (game.isRunning) {
        controls.update();
        interaction.update();
        world.update(time);
        audioManager.update(time);
    }
    
    // EXTREMELY IMPORTANT: Stop rendering during videos to fix lag/freezing!
    if (!game.isRenderingPaused) {
        renderer.render(scene, camera);
    }
}

// Rebuild start game flow cleanly
window.launchGameInternal = function() {
    const nameInput = document.getElementById('player-name-input');
    const playerName = (nameInput && nameInput.value.trim()) || "Explorer";
    
    console.log("Game Starting for:", playerName);
    
    // 1. Remove start screen completely and unblock interaction
    const startScreen = document.getElementById('start-screen');
    if (startScreen) {
        startScreen.classList.remove('active');
        setTimeout(() => {
            startScreen.style.display = 'none';
        }, 100);
    }

    
    // 2. Enable game controls
    game.start(playerName);
    
    // 3. Activate pointer lock immediately
    controls.lock();
    
    // 4. Start render loop if not running
    if (!globalRenderLoopActive) {
        globalRenderLoopActive = true;
        animate();
    }
}

window.startGame = function() {
    const videoContainer = document.getElementById('video-container');
    const video = document.getElementById('intro-video');
    const startScreen = document.getElementById('start-screen');
    
    if (!videoContainer || !video) {
        console.error("Video system missing, starting game immediately.");
        window.launchGameInternal();
        return;
    }

    // Hide start screen first
    if (startScreen) {
        startScreen.classList.remove('active');
    }

    // Show video
    game.isRenderingPaused = true;
    videoContainer.classList.add('active');

    const onVideoEnd = () => {
        videoContainer.classList.remove('active');
        video.pause();
        game.isRenderingPaused = false;
        window.launchGameInternal();
        // Remove listeners to prevent double calls
        video.removeEventListener('ended', onVideoEnd);
        video.removeEventListener('error', onVideoError);
    };

    const onVideoError = () => {
        console.error("Intro video failed to play. Skipping to game.");
        onVideoEnd();
    };

    video.addEventListener('ended', onVideoEnd);
    video.addEventListener('error', onVideoError);

    // Play video
    video.play().catch(err => {
        console.error("Autoplay blocked or video error:", err);
        onVideoEnd();
    });
}


// Setup Mute Button
const muteBtn = document.getElementById('mute-btn');
if (muteBtn) {
    muteBtn.addEventListener('click', () => {
        const isMuted = audioManager.toggleMute();
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });
}
