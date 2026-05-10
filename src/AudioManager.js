// AudioManager.js

class AudioManager {
  constructor() {
    this.bgMusic = new window.Audio('/audio/game-music.mpeg');
    this.bgMusic.loop = true;
    this.bgMusic.volume = 0.4;
    this.isMuted = false;
    this.ctx = null;
    this.musicSource = null;
    this.ambientSource = null;
    this.lastWhisperTime = 0;
  }

  initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended' && !this.isMuted) {
      this.ctx.resume();
    }
  }

  loadMusic(src) {
    if (this.bgMusic) {
      this.bgMusic.pause();
      this.bgMusic.src = src;
    } else {
      this.bgMusic = new window.Audio(src);
    }
    this.bgMusic.loop = true;
    this.bgMusic.volume = 0.4;
    this.bgMusic.muted = this.isMuted;
    this.bgMusic.load();
  }

  playMusic() {
    if (this.bgMusic) {
      // Ensure context is resumed if playing background music
      this.initContext();
      
      this.bgMusic.play().catch(e => {
        console.warn("Autoplay prevented or audio file missing. Interaction required.", e);
      });
    }
  }

  stopMusic() {
    if (this.bgMusic) {
      this.bgMusic.pause();
      this.bgMusic.currentTime = 0;
    }
    if (this.musicSource) {
        if (this.musicSource.oscs) {
            this.musicSource.oscs.forEach(osc => {
                try { osc.stop(); } catch(e) {}
            });
        }
        this.musicSource = null;
    }
    console.log("Stopped background music.");
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.bgMusic) {
      this.bgMusic.muted = this.isMuted;
    }
    if (this.ctx) {
      if (this.isMuted) {
          this.ctx.suspend();
      } else {
          this.ctx.resume();
      }
    }
    return this.isMuted;
  }

  // Stubs for game system stability (prevents existing functions from crashing the app)
  update(time) {}
  playEerieWhisper() {}
  playAmbient() {}

  playClickSound() {
    if (this.isMuted) return;
    this.initContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(500, this.ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  playPickupSound() {
    if (this.isMuted) return;
    this.initContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }

  playErrorSound() {
    if (this.isMuted) return;
    this.initContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  playBoxOpenSound() {
    if (this.isMuted) return;
    this.initContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.5);
  }

  playDoorOpenSound() {
    if (this.isMuted) return;
    this.initContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + 2.0); 
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 2.0);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 2.0);
  }
  // --- Level 3 Procedural Scary Audio ---
  startScaryAmbient() {
    if (this.isMuted) return;
    this.initContext();

    // Low rumble hum
    const humOsc = this.ctx.createOscillator();
    const humGain = this.ctx.createGain();
    humOsc.type = 'sine';
    humOsc.frequency.setValueAtTime(40, this.ctx.currentTime);
    humGain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    
    // Wind noise (Simulated with filtered noise)
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
    }
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;
    
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(200, this.ctx.currentTime);
    noiseFilter.Q.setValueAtTime(10, this.ctx.currentTime);
    
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.02, this.ctx.currentTime);

    humOsc.connect(humGain);
    humGain.connect(this.ctx.destination);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);

    humOsc.start();
    noiseSource.start();
    
    this.ambientSource = { osc: humOsc, noise: noiseSource };
  }

  stopScaryAmbient() {
    if (this.ambientSource) {
      this.ambientSource.osc.stop();
      this.ambientSource.noise.stop();
      this.ambientSource = null;
    }
  }

  playScaryTrigger(callback) {
    if (this.isMuted) return;
    this.initContext();
    
    const choice = Math.floor(Math.random() * 3);
    if (choice === 0) this.playWhisper();
    else if (choice === 1) this.playKnock();
    else this.playBreathing();

    if (callback) callback();
  }

  playWhisper() {
    if (this.isMuted) return;
    this.initContext();
    const now = this.ctx.currentTime;
    
    // Prevent overlapping whispers
    if (now - this.lastWhisperTime < 2) return;
    this.lastWhisperTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.02, now + 0.2);
    gain.gain.linearRampToValueAtTime(0, now + 1.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(now + 1.5);
  }

  playClueWhisper() {
    if (this.isMuted) return;
    this.initContext();
    const now = this.ctx.currentTime;

    if (now - this.lastWhisperTime < 3) return;
    this.lastWhisperTime = now;

    // A more complex, airy whisper using noise
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2500, now);
    filter.Q.setValueAtTime(1, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    source.start(now);
    source.stop(now + 2.0);
  }

  playKnock() {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  playBreathing() {
    const gain = this.ctx.createGain();
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(40, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.05, this.ctx.currentTime + 0.5);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.5);
  }

  playHorrorScream() {
    if (this.isMuted) return;
    this.initContext();
    const now = this.ctx.currentTime;
    
    // Low-pitched harsh sound
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(100, now);
    osc1.frequency.exponentialRampToValueAtTime(40, now + 0.5);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    
    // High-pitched shriek
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(1000, now);
    osc2.frequency.exponentialRampToValueAtTime(2000, now + 0.3);
    gain2.gain.setValueAtTime(0.2, now);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

    // Noise burst
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.1, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    noise.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.5);
    osc2.start(now);
    osc2.stop(now + 0.4);
    noise.start(now);
    noise.stop(now + 0.5);
  }

  playLowRumble() {
    if (this.isMuted) return;
    this.initContext();
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(30, now);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    this.rumbleSource = { osc, gain };
  }

  stopLowRumble() {
    if (this.rumbleSource) {
      const now = this.ctx.currentTime;
      this.rumbleSource.gain.linearRampToValueAtTime(0, now + 0.5);
      this.rumbleSource.osc.stop(now + 0.5);
      this.rumbleSource = null;
    }
  }
  // --- Level Music Manager ---
  playLevelMusic(level) {
    // Ensure background music is playing
    this.playMusic();
    
    // Stop procedural music sources from previous levels
    if (this.musicSource) {
        if (this.musicSource.oscs) {
            this.musicSource.oscs.forEach(osc => {
                try { osc.stop(); } catch(e) {}
            });
        }
        this.musicSource = null;
    }
    this.stopScaryAmbient();
    
    switch(level) {
      case 1:
        this.playMysteriousDrone();
        break;
      case 2:
        this.playAnxiousPulsar();
        break;
      case 3:
        this.startScaryAmbient(); 
        break;
      case 4:
        this.playVictoryTheme();
        break;
    }
  }

  playMysteriousDrone() {
    if (this.isMuted) return;
    this.initContext();
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.frequency.setValueAtTime(60, this.ctx.currentTime);
    osc2.frequency.setValueAtTime(62, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start(); osc2.start();
    this.musicSource = { oscs: [osc1, osc2] };
  }

  playAnxiousPulsar() {
    if (this.isMuted) return;
    this.initContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    
    // Pulsing effect
    const now = this.ctx.currentTime;
    for(let i=0; i<100; i++) {
        gain.gain.linearRampToValueAtTime(0.05, now + i*0.5);
        gain.gain.linearRampToValueAtTime(0.01, now + i*0.5 + 0.25);
    }
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.musicSource = { oscs: [osc] };
  }

  playVictoryTheme() {
    if (this.isMuted) return;
    this.initContext();
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    const now = this.ctx.currentTime;
    
    notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(freq, now + i*0.5);
        gain.gain.setValueAtTime(0, now + i*0.5);
        gain.gain.linearRampToValueAtTime(0.1, now + i*0.5 + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i*0.5 + 1.5);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i*0.5);
        osc.stop(now + i*0.5 + 2);
    });
  }
}

export const audioManager = new AudioManager();
