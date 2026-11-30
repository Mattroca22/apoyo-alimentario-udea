import React, { useState } from 'react';
import AvatarCanvas from './AvatarCanvas';
import { speechService } from '../../services/speechService';
import { supabase } from '../../supabaseClient';
import { consultarIA } from '../../services/aiService';

export default function AsistenteAvatar() {
  const [mensaje, setMensaje] = useState('');
  const [chatLog, setChatLog] = useState([
    { remitente: 'ia', texto: '¡Hola! Soy tu asistente virtual de UdeA. ¿En qué puedo ayudarte hoy en el panel de administración?' }
  ]);
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const enviarMensaje = async (e) => {
    e.preventDefault();
    if (!mensaje.trim() || loading) return;

    const textoUsuario = mensaje;
    setMensaje('');
    
    // Actualizar chat log con el mensaje del usuario
    const nuevoLog = [...chatLog, { remitente: 'usuario', texto: textoUsuario }];
    setChatLog(nuevoLog);
    setLoading(true);

    try {
      // 1. Consultar datos frescos y exactos de Supabase si la pregunta lo amerita
      let contextoBD = '';
      const textoLower = textoUsuario.toLowerCase();
      
      if (textoLower.includes('beneficiarios') || textoLower.includes('cupos') || textoLower.includes('comedor') || textoLower.includes('cuantos') || textoLower.includes('estudiantes')) {
        const { count, error } = await supabase
          .from('estudiantes')
          .select('*', { count: 'exact', head: true });

        if (!error) {
          contextoBD = `\n[DATO OFICIAL DE SUPABASE: El número exacto y real de estudiantes registrados en la base de datos es ${count}. Utiliza estrictamente este número si te preguntan cantidades.]`;
        }
      }

      // 2. Preparar el historial completo estructurando los roles
      const historialParaIA = nuevoLog.map((msg, index) => {
        let contenido = msg.texto;
        if (index === nuevoLog.length - 1 && msg.remitente === 'usuario' && contextoBD) {
          contenido += contextoBD;
        }
        return {
          role: msg.remitente === 'usuario' ? 'user' : 'assistant',
          content: contenido
        };
      });

      // 3. Consultar a la IA (Pollinations.ai / Ollama)
      const respuestaIA = await consultarIA(historialParaIA);

      setChatLog((prev) => [...prev, { remitente: 'ia', texto: respuestaIA }]);
      setLoading(false);

      // 4. Activar voz del navegador con tono grave y sincronizar movimiento de boca
      speechService.hablar(
        respuestaIA,
        () => setIsSpeaking(true),   // Al empezar a hablar
        null,
        () => setIsSpeaking(false)   // Al terminar de hablar
      );

    } catch (error) {
      console.error('Error al procesar el mensaje:', error);
      setChatLog((prev) => [...prev, { remitente: 'ia', texto: '⚠️ Ocurrió un error al conectar con los servicios de IA.' }]);
      setLoading(false);
      setIsSpeaking(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
      {/* Columna Izquierda: Visualizador 3D del Avatar */}
      <div className="flex flex-col justify-between">
        <h3 className="text-lg font-bold text-[#135838] mb-3 flex items-center gap-2">
          🤖 Asistente Virtual 3D (Bender SANA)
        </h3>
        <div className="h-[350px] w-full">
          <AvatarCanvas isSpeaking={isSpeaking} />
        </div>
      </div>

      {/* Columna Derecha: Interfaz de Chat */}
      <div className="flex flex-col h-[400px] bg-gray-50 rounded-xl p-4 border border-gray-100">
        <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4">
          {chatLog.map((chat, idx) => (
            <div 
              key={idx} 
              className={`p-3 rounded-lg text-sm max-w-[85%] ${
                chat.remitente === 'usuario' 
                  ? 'ml-auto bg-[#135838] text-white rounded-br-none' 
                  : 'mr-auto bg-white text-gray-800 border border-gray-200 rounded-bl-none shadow-sm'
              }`}
            >
              <p>{chat.texto}</p>
            </div>
          ))}
          {loading && (
            <div className="mr-auto bg-white text-gray-500 p-3 rounded-lg text-sm border border-gray-200 shadow-sm animate-pulse">
              Bender está pensando...
            </div>
          )}
        </div>

        {/* Input de texto */}
        <form onSubmit={enviarMensaje} className="flex gap-2">
          <input 
            type="text"
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="Pregúntale algo al asistente..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#135838]"
          />
          <button 
            type="submit"
            disabled={loading}
            className="bg-[#135838] text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-[#0f452d] transition disabled:opacity-50"
          >
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}
```[cite: 6]

---

### 2. Archivo `src/services/speechService.js` (Para la voz masculina y grave)

Abre tu archivo `src/services/speechService.js` (que se ve en tu captura de carpetas) y asegúrate de que tenga esta configuración para forzar el tono grave (`pitch = 0.4`):

```javascript
export const speechService = {
  hablar(texto, onStart, onBoundary, onEnd) {
    if (!('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }

    window.speechSynthesis.cancel(); // Detiene cualquier audio anterior

    const utterance = new SpeechSynthesisUtterance(texto);
    const voces = window.speechSynthesis.getVoices();

    // Buscar una voz en español masculina o neutra
    const vozElegida = voces.find(v => 
      v.lang.toLowerCase().includes('es') && 
      (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('pablo') || v.name.toLowerCase().includes('carlos') || v.name.toLowerCase().includes('microsoft'))
    ) || voces.find(v => v.lang.toLowerCase().includes('es')) || voces[0];

    if (vozElegida) {
      utterance.voice = vozElegida;
    }

    // Configuración de Bender: Tono muy grave y velocidad natural
    utterance.pitch = 0.4; // Tono grave (0.1 a 2)
    utterance.rate = 1.0;  // Velocidad normal
    utterance.volume = 1.0;

    if (onStart) utterance.onstart = onStart;
    if (onEnd) utterance.onend = onEnd;
    utterance.onerror = (e) => {
      console.error("Error en síntesis de voz:", e);
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  }
};