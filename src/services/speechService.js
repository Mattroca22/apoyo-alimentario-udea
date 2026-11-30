export const speechService = {
  hablar(texto, onStart, onBoundary, onEnd) {
    if (!('speechSynthesis' in window)) {
      console.warn('Este navegador no soporta Web Speech API');
      if (onEnd) onEnd();
      return;
    }

    // Cancelar cualquier audio anterior
    window.speechSynthesis.cancel();

    // Limpiar caracteres especiales de markdown para que no los lea literal
    const textoLimpio = texto.replace(/[*#_]/g, '');
    const utterance = new SpeechSynthesisUtterance(textoLimpio);
    
    const ejecutarLectura = () => {
      const voces = window.speechSynthesis.getVoices();
      const vozElegida = voces.find(v => 
        v.lang.toLowerCase().includes('es') && 
        (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('pablo') || v.name.toLowerCase().includes('carlos') || v.name.toLowerCase().includes('microsoft') || v.name.toLowerCase().includes('google'))
      ) || voces.find(v => v.lang.toLowerCase().includes('es')) || voces[0];

      if (vozElegida) {
        utterance.voice = vozElegida;
      }

      // Configuración de tono grave y velocidad
      utterance.lang = 'es-ES';
      utterance.rate = 1.0;
      utterance.pitch = 0.4; // Tono grave característico de Bender

      utterance.onstart = () => {
        if (onStart) onStart();
      };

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
    };

    // Manejo asíncrono de voces en móviles y navegadores web
    const vocesDisponibles = window.speechSynthesis.getVoices();
    if (vocesDisponibles.length > 0) {
      ejecutarLectura();
    } else {
      window.speechSynthesis.onvoiceschanged = ejecutarLectura;
    }
  },

  detener() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
};
```

### Súbelo a producción:
1. Reemplaza todo el contenido de tu archivo **`src/services/speechService.js`** con el código anterior[cite: 6].
2. Súbelo a tu repositorio ejecutando en tu terminal:
   ```bash
   git add src/services/speechService.js
   git commit -m "fix: actualizar speechService con tono grave y soporte movil"
   git push origin main