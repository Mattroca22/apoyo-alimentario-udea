export const consultarIA = async (historialMensajes) => {
  // Detectar si estamos en entorno local (tu PC)
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  try {
    if (isLocal) {
      // --- 1. ENTORNO LOCAL: Ollama ---
      const ultimoMensaje = historialMensajes[historialMensajes.length - 1]?.content || '';

      const response = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
          prompt: `Eres el asistente virtual del Programa de Apoyo Alimentario de la Universidad de Antioquia (SANA). Responde de forma cordial y profesional en español: ${ultimoMensaje}`,
          stream: false
        })
      });

      const data = await response.json();
      return data.response;

    } else {
      // --- 2. ENTORNO WEB (Producción): Google Gemini API ---
      // Obtenemos la variable de Vite, o usamos un respaldo temporal directo si la plataforma de hosting no la inyectó correctamente
      const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "AQ.Ab8RN6KQbTdfTAicPH4R4Xr932zlC_BWmr_-Iy-9XH_Vy0IikQ";

      const contents = historialMensajes.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: "Instrucción de sistema: Eres el asistente virtual gerencial del Programa de Apoyo Alimentario de la Universidad de Antioquia (SANA). Ayuda al administrador de forma clara, concisa y en español." }]
            },
            ...contents
          ]
        })
      });

      const data = await response.json();

      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      } else {
        console.error("Respuesta de Gemini inválida:", data);
        throw new Error("No se pudo conectar con la API de Gemini.");
      }
    }

  } catch (error) {
    console.error("Error al consultar la inteligencia artificial:", error);
    // Devolvemos un mensaje amigable en el chat para identificar exactamente si falló la red o la API
    return "⚠️ Error al conectar con la Inteligencia Artificial en la web. Verifica la consola del navegador.";
  }
};