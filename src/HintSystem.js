// HintSystem.js

export class HintSystem {
  constructor() {
    this.lastActivityTime = Date.now();
    this.hintTimeout = null;
    this.hintIndex = 0;
    this.hints = [
      "Look around the room. Is there anything on the table?",
      "To escape, you need to open the door. Maybe there's a key?",
      "There's a lockbox on the table. Have you found the code?",
      "Examine the walls carefully for clues to the lockbox code."
    ];
    this.isActive = false;
    
    this.hintPopup = document.getElementById('hint-popup');
    this.hintText = document.getElementById('hint-text');
    
    // Bind activity triggers
    document.addEventListener('mousemove', () => this.resetTimer());
    document.addEventListener('keydown', () => this.resetTimer());
    document.addEventListener('mousedown', () => this.resetTimer());
  }

  start() {
    this.isActive = true;
    this.resetTimer();
  }

  stop() {
    this.isActive = false;
    this.clearTimer();
    this.hideHint();
  }

  resetTimer() {
    if (!this.isActive) return;
    this.clearTimer();
    this.hideHint();
    
    this.hintTimeout = setTimeout(() => {
      this.showNextHint();
    }, 60000); // 60 seconds of inactivity
  }

  clearTimer() {
    if (this.hintTimeout) {
      clearTimeout(this.hintTimeout);
      this.hintTimeout = null;
    }
  }

  showNextHint() {
    if (this.hintIndex < this.hints.length) {
      this.hintText.innerText = "Hint: " + this.hints[this.hintIndex];
      this.hintPopup.classList.add('show');
      this.hintIndex = Math.min(this.hintIndex + 1, this.hints.length - 1);
    }
  }

  hideHint() {
    if (this.hintPopup.classList.contains('show')) {
      this.hintPopup.classList.remove('show');
    }
  }
}
