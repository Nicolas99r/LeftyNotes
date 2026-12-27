/* ----------------------------------------------------
   LeftyNotes — Main Application Controller
   Integrates editor, stains canvas, audio, and desk controls.
   ---------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Stains, Editor, Speculum
  const stainCanvas = document.getElementById('stain-canvas');
  Stains.init(stainCanvas);

  Editor.init('editor-container', 'hidden-input', 'virtual-cursor');
  Speculum.init('speculum-mirror', 'mirror-reflected-text');

  // Set default tool info
  Editor.setTool('gel');

  // Cache UI elements
  const body = document.body;
  const drawer = document.getElementById('stats-drawer');
  const drawerToggle = document.getElementById('btn-toggle-drawer');
  const clearBtn = document.getElementById('btn-clear-paper');
  const notebook = document.getElementById('notebook-sheet');
  const rotSlider = document.getElementById('slider-rotation');
  const rotVal = document.getElementById('val-rotation');
  const themeSelect = document.getElementById('select-theme');
  const penButtons = document.querySelectorAll('.pen-btn');

  // Statistics elements
  const frustrationMeter = document.getElementById('frustration-meter');
  const frustrationValue = document.getElementById('frustration-value');
  const statWritten = document.getElementById('stat-written');
  const statSmudged = document.getElementById('stat-smudged');
  
  // Hand elements
  const handIndicator = document.getElementById('hand-indicator');
  const handLabel = document.getElementById('hand-label-text');

  // ----------------------------------------------------
  // Event Listeners
  // ----------------------------------------------------

  // 2. Stats Drawer Toggle
  drawerToggle.addEventListener('click', () => {
    drawer.classList.toggle('open');
    if (typeof LeftyAudio !== 'undefined') {
      LeftyAudio.playPenClick();
    }
  });

  // Close drawer if clicking outside on desk
  document.querySelector('.desk').addEventListener('click', (e) => {
    // If drawer is open and click was on the workspace (desk area)
    if (drawer.classList.contains('open') && 
        !drawer.contains(e.target) && 
        e.target !== drawerToggle) {
      drawer.classList.remove('open');
    }
  });

  // 3. Notebook Rotation
  rotSlider.addEventListener('input', (e) => {
    const angle = e.target.value;
    rotVal.textContent = `${angle}°`;
    notebook.style.transform = `rotateZ(${angle}deg)`;
  });

  // 4. Desk Theme Selector
  themeSelect.addEventListener('change', (e) => {
    const theme = e.target.value;
    body.className = theme; // Swaps theme class
        
    if (typeof LeftyAudio !== 'undefined') {
      LeftyAudio.playPenClick();
    }
  });

  // Lo que en el juego no se nota solo: una notica por pluma
  const NOTAS = {
    gel: 'gel: se demora en secar y tu mano pasa justo por ahí.',
    pencil: 'grafito: no chorrea, pero el canto de la mano queda gris y brillante. la famosa mano de plata.',
    fountain: 'pluma fuente: mancha larguísimo y gotea. ni lo intentes (o sí).',
    davinci: 'da vinci: Leonardo era zurdo y escribía al revés, así no pisaba la tinta (se cree). lee en el espejo.',
  };
  const nota = document.getElementById('nota-pluma');
  let esconderNota;
  const explicarPluma = (tool) => {
    nota.textContent = NOTAS[tool];
    nota.hidden = false;
    clearTimeout(esconderNota);
    esconderNota = setTimeout(() => { nota.hidden = true; }, 7000);
  };

  // 5. Pen Tray Selector
  penButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Remove active from other pens
      penButtons.forEach(p => p.classList.remove('active'));
      
      const targetBtn = e.currentTarget;
      targetBtn.classList.add('active');
      
      const tool = targetBtn.getAttribute('data-tool');
      
      // Play pen clicking sound
      if (typeof LeftyAudio !== 'undefined') {
        LeftyAudio.playPenClick();
      }

      // Switch editor tool
      Editor.setTool(tool);
      explicarPluma(tool);

      // Handle Speculum Mirror visibility for Da Vinci mode
      if (tool === 'davinci') {
        Speculum.show();
      } else {
        Speculum.hide();
      }

      // Re-focus the editor input
      document.getElementById('hidden-input').focus();
    });
  });

  // 6. Arrugar y Tirar Hoja (Clear Paper)
  const escena = document.querySelector('.notebook-perspective');
  clearBtn.addEventListener('click', async () => {
    if (escena.dataset.paso) return; // ya se está arrugando
    if (typeof LeftyAudio !== 'undefined') {
      LeftyAudio.playPaperCrumple();
    }

    await arrugar(escena);
    Editor.clear();
    Stains.clear();
    delete escena.dataset.paso;
    document.dispatchEvent(new Event('hoja-nueva'));

    // Focus typing back
    document.getElementById('hidden-input').focus();
  });

  // 7. Click on paper line details should sync text cursor
  const paperClickArea = document.getElementById('editor-click-target');
  paperClickArea.addEventListener('click', (e) => {
    // Resume audio context just in case browser blocked it
    if (typeof LeftyAudio !== 'undefined') {
      LeftyAudio.resume();
    }
  });

  // ----------------------------------------------------
  // Statistics and Hand Visualizer Bindings
  // ----------------------------------------------------
  Editor.onStateChange = (state) => {
    // 1. Update meters
    frustrationMeter.style.width = `${state.frustration}%`;
    frustrationValue.textContent = `${state.frustration}%`;

    // Glow intensity on meter depending on frustration
    if (state.frustration > 70) {
      frustrationValue.style.color = '#ff3b30';
      frustrationMeter.style.background = 'linear-gradient(90deg, #ffcc00, #ff3b30)';
    } else if (state.frustration > 35) {
      frustrationValue.style.color = '#ff9500';
      frustrationMeter.style.background = 'linear-gradient(90deg, #ffcc00, #ff9500)';
    } else {
      frustrationValue.style.color = '#4cd964';
      frustrationMeter.style.background = '#4cd964';
    }

    // 2. Update stat counts
    statWritten.textContent = state.written;
    statSmudged.textContent = state.smudged;

    // 3. Update hand overlay dirty index
    handIndicator.className = ""; // clear stain classes
    
    if (state.inkStain > 0) {
      handIndicator.classList.add('ink-stained');
      
      if (state.inkStain > 0.7) {
        handLabel.textContent = "Palma Chorreada";
        handLabel.style.color = '#002fa7';
      } else {
        handLabel.textContent = "Palma con Tinta";
        handLabel.style.color = '#2b7bc6';
      }
      
      // Update SVG color dynamic blend (ink stain blue)
      const overlay = document.getElementById('hand-stain-overlay');
      if (overlay) {
        overlay.style.opacity = state.inkStain;
        overlay.style.background = 'radial-gradient(circle at 60% 70%, rgba(0, 47, 167, 0.8) 0%, rgba(0, 30, 100, 0.5) 40%, transparent 70%)';
      }
    } 
    else if (state.pencilStain > 0) {
      handIndicator.classList.add('pencil-stained');
      
      if (state.pencilStain > 0.6) {
        handLabel.textContent = "Mano de Plata Metálica";
        handLabel.style.color = '#8e8e93';
      } else {
        handLabel.textContent = "Palma de Plata";
        handLabel.style.color = '#aaa';
      }

      const overlay = document.getElementById('hand-stain-overlay');
      if (overlay) {
        overlay.style.opacity = state.pencilStain;
        overlay.style.background = 'radial-gradient(circle at 60% 70%, rgba(60, 60, 60, 0.8) 0%, rgba(120, 120, 120, 0.5) 40%, transparent 70%)';
      }
    } 
    else {
      handIndicator.classList.add('clean-hand');
      handLabel.textContent = "Palma Limpia";
      handLabel.style.color = '#d1b89d';
      
      const overlay = document.getElementById('hand-stain-overlay');
      if (overlay) {
        overlay.style.opacity = 0;
      }
    }
  };

  // Focus input automatically at startup
  setTimeout(() => {
    const input = document.getElementById('hidden-input');
    if (input) input.focus();
  }, 300);
});
