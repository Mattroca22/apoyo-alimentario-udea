export const speechService = {
  hablar(texto, onStart, onBoundary, onEnd) {
    if (!('speechSynthesis' in window)) {
      console.warn('Este navegador no soporta Web Speech API');
      if (onEnd) onEnd();
      return;
    }

    // Cancelar cualquier audio anterior
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = 'es-ES'; // Idioma español
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      if (onStart) onStart();
    };

    // Simula movimiento dinámico al pronunciar palabras o por intervalos si el navegador no dispara boundary
    utterance.onboundary = (event) => {
      if (onBoundary) onBoundary(event);
    };

    utterance.onend = () => {
      if (onEnd) onEnd();
    };

    utterance.onerror = (err) => {
      console.error('Error en Web Speech API:', err);
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  },

  detener() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
};