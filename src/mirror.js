/* ----------------------------------------------------
   El espejo de Da Vinci: la hoja queda al revés y aquí se lee al derecho.
   ---------------------------------------------------- */
const Speculum = {
  init() {
    this.espejo = document.getElementById('speculum-mirror');
    this.texto = document.getElementById('mirror-reflected-text');
    const reflejar = () => {
      this.texto.textContent = Editor.lines.map((l) => l.map((c) => c.char).join('')).join(' ').trim();
    };
    this.reflejar = reflejar;
    // Editor escucha estos eventos antes, así que Editor.lines ya está al día
    ['input', 'keydown', 'keyup', 'compositionend'].forEach((e) => document.getElementById('hidden-input').addEventListener(e, reflejar));
    document.addEventListener('hoja-nueva', reflejar);
  },
  show() { this.espejo.classList.remove('hidden'); this.reflejar(); },
  hide() { this.espejo.classList.add('hidden'); },
};
