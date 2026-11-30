let audioActual = null;

export const speechService = {
  hablar(texto, onStart, onBoundary, onEnd) {
    this.detener();

    const textoLimpio = texto.replace(/[*#_]/g, '').trim();
    if (!textoLimpio) {
      if (onEnd) onEnd();
      return;
    }

    const promptVoz = encodeURIComponent(`Lee exactamente este texto en español con tono grave y actitud robótica: ${textoLimpio}`);
    const urlAudio = `https://text.pollinations.ai/${promptVoz}?model=openai-audio&voice=onyx`;

    audioActual = new Audio(urlAudio);

    audioActual.onplay = () => {
      if (onStart) onStart();
    };

    audioActual.onended = () => {
      if (onEnd) onEnd();
    };

    audioActual.onerror = (err) => {
      console.warn('Falló audio web, usando respaldo nativo:', err);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textoLimpio);
        utterance.lang = 'es-ES';
        utterance.pitch = 0.4;
        utterance.onstart = () => onStart && onStart();
        utterance.onend = () => onEnd && onEnd();
        window.speechSynthesis.speak(utterance);
      } else if (onEnd) {
        onEnd();
      }
    };

    audioActual.play().catch((e) => {
      console.warn('Bloqueo de autoplay móvil. Usa el botón de escuchar:', e);
      if (onEnd) onEnd();
    });
  },

  detener() {
    if (audioActual) {
      audioActual.pause();
      audioActual.currentTime = 0;
      audioActual = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
};