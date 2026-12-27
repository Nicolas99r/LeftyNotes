/* El apagón: a oscuras solo se ve la punta del lapicero; la luz vuelve al terminar. */
(() => {
  const cadena = document.getElementById('btn-lamp-chain');
  const cuerda = document.getElementById('lamp-chain-wire');
  const colgante = document.getElementById('lamp-chain-container');
  const oscuro = document.getElementById('apagon');
  const punta = document.getElementById('virtual-cursor');
  const input = document.getElementById('hidden-input');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let apagado = false;
  let fundido = null;

  // el cursor se mueve, la hoja rota y la pantalla cambia: se sigue cuadro a cuadro mientras esté oscuro
  const seguir = () => {
    if (oscuro.hidden) return;
    const r = punta.getBoundingClientRect();
    if (r.width || r.height) { // al arrugar el cursor se oculta: la luz se queda donde estaba
      oscuro.style.setProperty('--x', `${r.left}px`);
      oscuro.style.setProperty('--y', `${r.top + r.height / 2}px`);
    }
    requestAnimationFrame(seguir);
  };

  // jalón: la cuerda se estira, rebota y queda columpiándose
  const jalar = () => {
    if (quieto.matches) return;
    cuerda.getAnimations().concat(colgante.getAnimations()).forEach((a) => a.cancel());
    const largo = cuerda.offsetHeight;
    const alto = (extra) => `${Math.max(0, largo + extra)}px`;
    cuerda.animate(
      [{ height: alto(0) }, { height: alto(34), offset: 0.18 }, { height: alto(-9), offset: 0.42 }, { height: alto(6), offset: 0.64 }, { height: alto(-2), offset: 0.82 }, { height: alto(0) }],
      { duration: 750, easing: 'ease-in-out' },
    );
    colgante.animate(
      [0, 0, 6, -4.5, 3, -1.8, 0.8, 0].map((g) => ({ rotate: `${g}deg` })),
      { duration: 2200, easing: 'ease-in-out' },
    );
  };

  const luz = (encendida) => {
    if (encendida === !apagado) return;
    apagado = !encendida;
    cadena.setAttribute('aria-pressed', apagado);
    const estaba = !oscuro.hidden;
    oscuro.hidden = false;
    if (!estaba) seguir();
    fundido?.cancel();
    if (quieto.matches) { oscuro.hidden = encendida; return; }

    // --radio es el tamaño del círculo de luz; la opacidad hace el parpadeo del bombillo
    const lleno = '160vmax';
    const cuadros = apagado
      ? [{ '--radio': lleno, opacity: 0 }, { '--radio': lleno, opacity: 0.85, offset: 0.08 }, { '--radio': lleno, opacity: 0.15, offset: 0.16 },
         { '--radio': '60vmax', opacity: 1, offset: 0.3 }, { '--radio': '130px', opacity: 1, offset: 0.72 }, { '--radio': '60px', opacity: 1, offset: 0.86 }, { '--radio': '76px', opacity: 1 }]
      : [{ '--radio': '76px', opacity: 1 }, { '--radio': '90px', opacity: 0.2, offset: 0.1 }, { '--radio': '76px', opacity: 1, offset: 0.2 },
         { '--radio': '150px', opacity: 0.45, offset: 0.3 }, { '--radio': '110px', opacity: 0.95, offset: 0.4 }, { '--radio': lleno, opacity: 0.6, offset: 0.8 }, { '--radio': lleno, opacity: 0 }];
    const anim = oscuro.animate(cuadros, { duration: apagado ? 800 : 900, easing: 'ease-in-out' });
    fundido = anim;
    anim.finished.then(() => { if (!apagado) oscuro.hidden = true; }).catch(() => {});
  };

  cadena.addEventListener('click', () => {
    jalar();
    LeftyAudio.playPenClick();
    // la luz cambia cuando la cadena llega abajo, no al tocarla
    setTimeout(() => luz(apagado), quieto.matches ? 0 : 130);
    input.focus();
  });
  document.addEventListener('reto-terminado', () => luz(true));
})();
