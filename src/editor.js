// En Mac, dejar oprimida una letra abre el menú de tildes: la "á" debe reemplazar la "a" ya escrita.
// Se exige que la tecla haya estado oprimida para no tragarse palabras como "creé".
function reemplazaTilde(anterior, nueva, msOprimida) {
  const base = (c) => c.normalize('NFD')[0].toLowerCase();
  return !!anterior && msOprimida >= 300 && nueva !== nueva.normalize('NFD') && base(anterior) === base(nueva);
}

/* ----------------------------------------------------
   LeftyNotes — Custom Text & Smudge Physics Engine
   ---------------------------------------------------- */

// Layout position inside an ancestor; unlike getBoundingClientRect it ignores the notebook's rotation
function offsetWithin(el, ancestor) {
  let left = 0;
  let top = 0;
  for (; el && el !== ancestor; el = el.offsetParent) {
    left += el.offsetLeft;
    top += el.offsetTop;
  }
  return { left, top };
}

class LeftyEditor {
  constructor() {
    this.container = null;
    this.hiddenInput = null;
    this.virtualCursor = null;
    
    // Editor State
    this.lines = [[]]; // Array of lines, where each line is an array of Char objects
    this.currentLineIdx = 0;
    this.currentColIdx = 0;
    
    // Tools Configuration
    this.currentTool = 'gel';
    this.tools = {
      gel: { dryTime: 1500, smudgeChance: 0.45, maxSmudgeLen: 20 },
      pencil: { dryTime: 0, smudgeChance: 0.15, maxSmudgeLen: 12 }, // dryTime 0 means dry, but graphite smudges by speed
      fountain: { dryTime: 5000, smudgeChance: 0.85, maxSmudgeLen: 45 },
      davinci: { dryTime: 0, smudgeChance: 0.0, maxSmudgeLen: 0 } // Mirror writing, 0 smudge
    };

    // Typing speed calculation
    this.lastKeyPressTime = 0;
    this.typingSpeedWpm = 0; // calculated dynamically
    this.keyStrokeIntervals = [];

    // Hand dirty metrics
    this.frustrationScore = 0;
    this.lettersWritten = 0;
    this.lettersSmudged = 0;
    this.pencilStainIntensity = 0; // 0 to 1
    this.inkStainIntensity = 0; // 0 to 1

    // Callbacks for statistics panel
    this.onStateChange = null;
  }

  init(containerId, hiddenInputId, virtualCursorId) {
    this.container = document.getElementById(containerId);
    this.hiddenInput = document.getElementById(hiddenInputId);
    this.virtualCursor = document.getElementById(virtualCursorId);

    // Setup input listeners
    this.hiddenInput.addEventListener('input', (e) => this.handleInput(e));
    this.hiddenInput.addEventListener('keydown', (e) => this.handleKeyDown(e));
    this.hiddenInput.addEventListener('keyup', (e) => this.handleKeyUp(e));
    
    // Clicking anywhere on the editor area focuses the hidden input
    document.getElementById('editor-click-target').addEventListener('click', () => {
      this.hiddenInput.focus();
      this.updateCursorPosition();
    });

    // Start tick loop for drying timer and cursor blinking
    this.startTickLoop();
    this.render();
  }

  setTool(toolName) {
    if (this.tools[toolName]) {
      this.currentTool = toolName;
      this.updateCursorPosition();
      this.updateDryerProgress();
    }
  }

  // Handle typed character input
  handleInput(e) {
    const text = e.target.value;
    if (e.isComposing && /^[´`¨^~]$/.test(text)) return;
    e.target.value = ""; // Always clear to capture single key presses
    if (!text) return;

    this.hiddenInput.focus();

    const linea = this.lines[this.currentLineIdx];
    const previa = linea[this.currentColIdx - 1];
    if (previa && text.length === 1 && this.tecla) {
      const ms = this.tecla.ms ?? Date.now() - this.tecla.desde;
      if (reemplazaTilde(previa.char, text, ms)) {
        previa.char = text;
        this.tecla = null;
        this.render();
        return;
      }
    }

    // Process characters
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '\n' || char === '\r') {
        this.insertNewLine();
      } else {
        this.insertChar(char);
      }
    }
  }

  // Handle specific keys (Backspace, Enter, Arrow keys)
  handleKeyDown(e) {
    this.hiddenInput.focus();
    // solo letras: el número que se usa para elegir la tilde no debe borrar este registro
    if (!e.repeat && /^\p{L}$/u.test(e.key)) this.tecla = { key: e.key, desde: Date.now() };
    
    if (e.key === 'Backspace') {
      this.handleBackspace();
      e.preventDefault();
    } else if (e.key === 'Enter') {
      this.insertNewLine();
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      this.moveCursor(-1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      this.moveCursor(1);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      this.moveLine(-1);
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      this.moveLine(1);
      e.preventDefault();
    }
  }

  handleKeyUp(e) {
    if (this.tecla && e.key === this.tecla.key) this.tecla.ms ??= Date.now() - this.tecla.desde;
    if (e.key === 'Backspace') {
      LeftyAudio.stopEraserSound();
    }
  }

  insertChar(char) {
    const newCharObj = {
      char: char,
      timestamp: Date.now(),
      smudged: false,
      tool: this.currentTool,
      smudgeLevel: 0
    };

    // Insert at current cursor position
    const line = this.lines[this.currentLineIdx];
    line.splice(this.currentColIdx, 0, newCharObj);
    this.currentColIdx++;

    this.lettersWritten++;
    
    // Play scratch sound based on typing speed
    this.calculateTypingSpeed();
    LeftyAudio.playWritingScratch(this.currentTool, this.typingSpeedWpm);

    // Ink drip chance for Fountain Pen "Mano Sucia"
    if (this.currentTool === 'fountain' && this.inkStainIntensity > 0.3) {
      if (Math.random() < this.inkStainIntensity * 0.05) {
        this.triggerInkDrip();
      }
    }

    this.render();
    this.wrapLine();
    
    // Physics Check: Smudging behind the hand
    this.checkSmudgePhysics();
  }

  // Al llegar al borde, la última palabra baja al renglón siguiente
  wrapLine() {
    const line = this.lines[this.currentLineIdx];
    const div = this.container.children[this.currentLineIdx];
    if (this.currentColIdx !== line.length || div.scrollWidth <= div.clientWidth) return;

    const space = line.map((c) => c.char).lastIndexOf(' ');
    this.currentColIdx = space >= 0 && space < line.length - 1 ? space + 1 : line.length - 1;
    this.insertNewLine();
    this.currentColIdx = this.lines[this.currentLineIdx].length;
    this.updateCursorPosition();
  }

  handleBackspace() {
    const line = this.lines[this.currentLineIdx];
    
    if (this.currentColIdx > 0) {
      // 1. Eraser Sound
      LeftyAudio.startEraserSound();

      // Delete character
      line.splice(this.currentColIdx - 1, 1);
      this.currentColIdx--;
      
      this.render();
      this.updateCursorPosition();
    } else if (this.currentLineIdx > 0) {
      // Merge with previous line
      LeftyAudio.startEraserSound();
      
      const prevLine = this.lines[this.currentLineIdx - 1];
      const prevLineLength = prevLine.length;
      
      // Concatenate arrays
      this.lines[this.currentLineIdx - 1] = prevLine.concat(line);
      this.lines.splice(this.currentLineIdx, 1);
      
      this.currentLineIdx--;
      this.currentColIdx = prevLineLength;
      
      this.render();
      this.updateCursorPosition();
    }
  }

  insertNewLine() {
    const line = this.lines[this.currentLineIdx];
    const remainingChars = line.splice(this.currentColIdx);
    
    this.lines.splice(this.currentLineIdx + 1, 0, remainingChars);
    this.currentLineIdx++;
    this.currentColIdx = 0;

    LeftyAudio.playWritingScratch(this.currentTool, this.typingSpeedWpm);

    this.render();
    this.updateCursorPosition();
  }

  moveCursor(dir) {
    const line = this.lines[this.currentLineIdx];
    if (dir === -1) {
      if (this.currentColIdx > 0) {
        this.currentColIdx--;
      } else if (this.currentLineIdx > 0) {
        this.currentLineIdx--;
        this.currentColIdx = this.lines[this.currentLineIdx].length;
      }
    } else if (dir === 1) {
      if (this.currentColIdx < line.length) {
        this.currentColIdx++;
      } else if (this.currentLineIdx < this.lines.length - 1) {
        this.currentLineIdx++;
        this.currentColIdx = 0;
      }
    }
    this.updateCursorPosition();
  }

  moveLine(dir) {
    if (dir === -1 && this.currentLineIdx > 0) {
      this.currentLineIdx--;
      this.currentColIdx = Math.min(this.currentColIdx, this.lines[this.currentLineIdx].length);
    } else if (dir === 1 && this.currentLineIdx < this.lines.length - 1) {
      this.currentLineIdx++;
      this.currentColIdx = Math.min(this.currentColIdx, this.lines[this.currentLineIdx].length);
    }
    this.updateCursorPosition();
  }

  // Calculate Typing Speed in WPM (based on rolling average of keystroke delay)
  calculateTypingSpeed() {
    const now = Date.now();
    if (this.lastKeyPressTime > 0) {
      const diff = now - this.lastKeyPressTime;
      // Cap individual keypress at 1.5 seconds to avoid speed dropping during long pauses
      if (diff < 1500) {
        this.keyStrokeIntervals.push(diff);
        if (this.keyStrokeIntervals.length > 8) {
          this.keyStrokeIntervals.shift();
        }
      }
    }
    this.lastKeyPressTime = now;

    if (this.keyStrokeIntervals.length > 0) {
      const avgMs = this.keyStrokeIntervals.reduce((a, b) => a + b, 0) / this.keyStrokeIntervals.length;
      // 1 WPM is approx 5 keystrokes per minute
      // avgMs is ms per character. 1 char = avgMs / 1000 seconds.
      // chars/min = 60000 / avgMs
      // WPM = chars/min / 5 = 12000 / avgMs
      this.typingSpeedWpm = Math.round(12000 / avgMs);
    } else {
      this.typingSpeedWpm = 30; // base speed
    }
  }

  // ----------------------------------------------------
  // Smudge Physics Core Logic
  // ----------------------------------------------------
  checkSmudgePhysics() {
    if (this.currentTool === 'davinci') return; // 0% smudge in specular mode

    const config = this.tools[this.currentTool];
    
    // Lefty Hand drag parameters:
    // Drag hits letters that are 5 to 11 characters to the left of the current cursor.
    // Why? The side of a lefty's palm is resting behind the pen tip as they write left-to-right.
    const activeLine = this.lines[this.currentLineIdx];
    const palmStart = Math.max(0, this.currentColIdx - 11);
    const palmEnd = Math.max(0, this.currentColIdx - 5);

    if (palmStart === palmEnd) return;

    const now = Date.now();

    for (let col = palmStart; col < palmEnd; col++) {
      const charObj = activeLine[col];
      if (!charObj || charObj.char === ' ') continue;

      // Dry time verification
      // For Gel and Fountain, dry time is > 0.
      // For Pencil, dry time is 0 but smudges are caused by friction and speed.
      const isWet = (config.dryTime === 0) || (now - charObj.timestamp < config.dryTime);

      if (isWet) {
        // Typing speed increases smudge chance. Higher speed = harder typing and quicker hand movement.
        const speedScale = Math.min(Math.max((this.typingSpeedWpm - 30) / 70, 0), 1.0); // WPM range 30-100
        const finalSmudgeChance = config.smudgeChance * (0.4 + 0.6 * speedScale);

        if (Math.random() < finalSmudgeChance) {
          this.smudgeChar(this.currentLineIdx, col, charObj);
        }
      }
    }
  }

  smudgeChar(lineIdx, colIdx, charObj) {
    if (charObj.smudgeLevel >= 1.0) return; // already fully ruined
    
    // Increase smudge level
    charObj.smudgeLevel = Math.min(1.0, charObj.smudgeLevel + 0.35);
    
    if (!charObj.smudged) {
      charObj.smudged = true;
      this.lettersSmudged++;
    }

    // Apply stats changes
    this.recalculateStains();

    // Visual Smudge coordinates:
    const charSpanId = `char-${lineIdx}-${colIdx}`;
    const charSpan = document.getElementById(charSpanId);
    
    if (charSpan) {
      // Find absolute container position to paint on canvas
      const pos = offsetWithin(charSpan, this.container.closest('.paper'));
      
      // Calculate drag length based on tool and speed
      const length = this.tools[this.currentTool].maxSmudgeLen * (0.6 + 0.6 * Math.random()) * (0.5 + charObj.smudgeLevel / 2);
      Stains.drawDragSmudge(pos.left, pos.top + charSpan.offsetHeight / 2, {
        char: charObj.char, font: getComputedStyle(charSpan).font, width: charSpan.offsetWidth, length, tool: this.currentTool,
      });

      // Trigger update of DOM element styles (class filters)
      this.updateCharClass(charSpan, charObj);
    }
  }

  // Update stained hand variables based on tool and smudges
  recalculateStains() {
    if (this.currentTool === 'pencil') {
      // Pencil builds graphite sheen ("Mano de Plata")
      this.pencilStainIntensity = Math.min(1.0, this.pencilStainIntensity + 0.02);
      Stains.drawGraphiteSheen(this.pencilStainIntensity);
    } else if (this.currentTool === 'fountain') {
      // Fountain pen builds ink stain ("Mano Sucia")
      this.inkStainIntensity = Math.min(1.0, this.inkStainIntensity + 0.05);
    }

    // Calculate frustration score
    // Percentage of smudged characters * 1.5, capped at 100
    if (this.lettersWritten > 0) {
      const smudgePercent = (this.lettersSmudged / this.lettersWritten) * 100;
      this.frustrationScore = Math.min(100, Math.round(smudgePercent * 1.6 + (this.inkStainIntensity * 20)));
    }

    if (this.onStateChange) {
      this.onStateChange({
        frustration: this.frustrationScore,
        written: this.lettersWritten,
        smudged: this.lettersSmudged,
        pencilStain: this.pencilStainIntensity,
        inkStain: this.inkStainIntensity
      });
    }
  }

  // Random drip for extremely dirty fountain pen hand
  triggerInkDrip() {
    const paperEl = this.container.closest('.paper');
    
    // Choose coordinate nearby the active cursor area
    const { left: cx, top: cy } = offsetWithin(this.virtualCursor, paperEl);

    // Splatter offset around the cursor (offset to the left or right where the hand lies)
    const dripX = cx - 80 + (Math.random() * 160);
    const dripY = cy + 10 + (Math.random() * 40);
    const size = 1.5 + Math.random() * 3.0;

    Stains.addInkDrip(dripX, dripY, size);
    
    // Visual impact increases frustration
    this.frustrationScore = Math.min(100, this.frustrationScore + 5);
    if (this.onStateChange) {
      this.onStateChange({
        frustration: this.frustrationScore,
        written: this.lettersWritten,
        smudged: this.lettersSmudged,
        pencilStain: this.pencilStainIntensity,
        inkStain: this.inkStainIntensity
      });
    }
  }

  // Set individual CSS classes on spans based on tool and smudge state
  updateCharClass(charSpan, charObj) {
    // Reset classes
    charSpan.className = 'char-span';
    
    // Apply ink tool color
    charSpan.classList.add(`ink-${charObj.tool}`);

    // Apply smudge filters if smudged
    if (charObj.smudged) {
      charSpan.classList.add(`smudged-${charObj.tool}`);
    }
  }

  // ----------------------------------------------------
  // Rendering Layer
  // ----------------------------------------------------
  render() {
    if (!this.container) return;

    // Clear and rebuild DOM structure
    this.container.innerHTML = "";

    this.lines.forEach((line, lineIdx) => {
      const lineDiv = document.createElement('div');
      lineDiv.className = 'editor-line';
      // shortcut: se voltea el renglón entero; si se mezclan plumas en un renglón, todo sale al revés
      if (line.some((c) => c.tool === 'davinci')) lineDiv.classList.add('espejo');
      lineDiv.setAttribute('data-line', lineIdx);
      if (lineIdx === this.currentLineIdx) {
        lineDiv.classList.add('active-line');
      }

      if (line.length === 0) {
        // Add dummy character to give line thickness and cursor point
        const dummy = document.createElement('span');
        dummy.className = 'char-span dummy-char';
        dummy.innerHTML = "&nbsp;";
        lineDiv.appendChild(dummy);
      } else {
        line.forEach((charObj, colIdx) => {
          const charSpan = document.createElement('span');
          charSpan.id = `char-${lineIdx}-${colIdx}`;
          
          if (charObj.char === ' ') {
            charSpan.innerHTML = "&nbsp;";
          } else {
            charSpan.textContent = charObj.char;
          }

          this.updateCharClass(charSpan, charObj);
          lineDiv.appendChild(charSpan);
        });
      }

      this.container.appendChild(lineDiv);
    });

    this.updateCursorPosition();
  }

  // Position the virtual blinking cursor dynamically next to characters
  updateCursorPosition() {
    if (!this.virtualCursor || this.lines.length === 0) return;

    const line = this.lines[this.currentLineIdx];
    const lineDivs = this.container.children;
    const activeLineDiv = lineDivs[this.currentLineIdx];
    
    if (!activeLineDiv) return;

    // Focus blinking cursor
    this.virtualCursor.classList.add('blinking');

    // Get the editor-area element (which is the offset parent for the cursor)
    const editorArea = document.getElementById('editor-click-target');
    
    // Top position: match current active line top relative to editor-area
    const top = offsetWithin(activeLineDiv, editorArea).top + 4; // center vertically
    
    // Default left position: start of the line text container relative to editor-area
    const editorLeft = offsetWithin(this.container, editorArea).left;
    let left = editorLeft;

    if (this.currentTool === 'davinci') {
      // Se escribe de derecha a izquierda: la punta va al final del texto, ya volteado
      const ultima = line.length ? activeLineDiv.lastElementChild : null;
      const ancho = ultima ? offsetWithin(ultima, activeLineDiv).left + ultima.offsetWidth : 0;
      this.virtualCursor.style.top = `${top}px`;
      this.virtualCursor.style.left = `${editorLeft + activeLineDiv.offsetWidth - ancho}px`;
      return;
    }

    // Normal Left-to-Right writing cursor placement
    if (line.length > 0 && this.currentColIdx > 0) {
      const charSpanId = `char-${this.currentLineIdx}-${this.currentColIdx - 1}`;
      const charSpan = document.getElementById(charSpanId);
      if (charSpan) {
        left = offsetWithin(charSpan, editorArea).left + charSpan.offsetWidth;
      }
    }

    this.virtualCursor.style.top = `${top}px`;
    this.virtualCursor.style.left = `${left}px`;
  }

  // Update drying indicator bar on right desk accessory
  updateDryerProgress() {
    const bar = document.getElementById('dryer-progress');
    const label = document.getElementById('dryer-status');
    const icon = document.getElementById('display-tool-icon');
    const name = document.getElementById('display-tool-name');

    if (!bar || !label) return;

    // Reset progress animations
    bar.style.transition = 'none';
    bar.style.width = '100%';

    let iconChar = '🖋️';
    let toolName = 'Bolígrafo de Gel';
    let text = 'Húmedo (Seca en 1.5s)';
    let color = '#4cd964';

    switch (this.currentTool) {
      case 'gel':
        iconChar = '🖋️';
        toolName = 'Bolígrafo de Gel';
        text = 'Húmedo (Seca en 1.5s)';
        color = '#4cd964';
        
        // Gel Pen drying animation
        setTimeout(() => {
          bar.style.transition = 'width 1.5s linear';
          bar.style.width = '0%';
        }, 50);
        break;
      case 'pencil':
        iconChar = '✏️';
        toolName = 'Lápiz de Grafito';
        text = 'Seco (Peligro: Mano de Plata)';
        color = '#8e8e93';
        bar.style.width = '0%';
        break;
      case 'fountain':
        iconChar = '🪶';
        toolName = 'Pluma Fuente';
        text = '¡Muy Húmedo! (Seca en 5.0s)';
        color = '#ff9500';
        
        // Fountain Pen drying animation
        setTimeout(() => {
          bar.style.transition = 'width 5.0s linear';
          bar.style.width = '0%';
        }, 50);
        break;
      case 'davinci':
        iconChar = '🦅';
        toolName = 'Modo Da Vinci';
        text = 'Escritura Espejo (0% Smudge)';
        color = '#34aadc';
        bar.style.width = '0%';
        break;
    }

    icon.textContent = iconChar;
    name.textContent = toolName;
    label.textContent = text;
    bar.style.backgroundColor = color;
  }

  // Periodic drying check (runs in background tick)
  startTickLoop() {
    setInterval(() => {
      // In gel and fountain modes, we restart the progress animation if user is typing
      const now = Date.now();
      const timeSinceLastKey = now - this.lastKeyPressTime;

      // If user paused typing for a bit, let the ink dry
      if (timeSinceLastKey > 1000) {
        this.typingSpeedWpm = Math.max(0, this.typingSpeedWpm - 10);
      }
    }, 500);
  }

  // Crumple and clean page
  clear() {
    this.lines = [[]];
    this.currentLineIdx = 0;
    this.currentColIdx = 0;
    
    this.lettersWritten = 0;
    this.lettersSmudged = 0;
    this.frustrationScore = 0;
    this.pencilStainIntensity = 0;
    this.inkStainIntensity = 0;
    
    this.render();
    this.updateCursorPosition();
    this.updateDryerProgress();

    if (this.onStateChange) {
      this.onStateChange({
        frustration: 0,
        written: 0,
        smudged: 0,
        pencilStain: 0,
        inkStain: 0
      });
    }
  }
}

// Instantiate globally
const Editor = new LeftyEditor();

if (typeof module !== 'undefined') module.exports = { reemplazaTilde };
