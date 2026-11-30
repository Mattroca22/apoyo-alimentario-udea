export const consultarIA = async (historialMensajes) => {
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  try {
    if (isLocal) {
      // --- Entorno Local (Ollama) ---
      const ultimoMensaje = historialMensajes[historialMensajes.length - 1]?.content || '';

      const response = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
          prompt: `Eres Bender, el asistente virtual del Programa de Apoyo Alimentario de la Universidad de Antioquia (SANA). Responde con un toque divertido pero profesional en español: ${ultimoMensaje}`,
          stream: false
        })
      });

      const data = await response.json();
      return data.response;

    } else {
      // --- Entorno Web / Producción (Gemini API) ---
      const GEMINI_API_KEY = "AIzaSyCL9_h2PJAac3Rh9FNq1BEGG4hKKYzSgds";

      const contents = [];
      let ultimoRol = null;

      for (const msg of historialMensajes) {
        const rolActual = msg.role === 'assistant' ? 'model' : 'user';
        const texto = msg.content || '';

        if (rolActual === ultimoRol) continue;

        contents.push({
          role: rolActual,
          parts: [{ text: texto }]
        });
        ultimoRol = rolActual;
      }

      if (contents.length > 0 && contents[0].role !== 'user') {
        contents.shift();
      }

      // Cambiamos al modelo gemini-1.0-pro que soporta perfectamente generateContent en la API v1beta
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.0-pro:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: "Instrucción de sistema: Eres Bender, el asistente virtual gerencial del Programa de Apoyo Alimentario de la Universidad de Antioquia (SANA). Ayuda al administrador de forma clara, concisa y con algo de personalidad en español." }]
            },
            ...contents
          ]
        })
      });

      const data = await response.json();

      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      } else {
        console.error("Estructura de respuesta de Gemini no válida:", data);
        throw new Error(data.error?.message || "Respuesta vacía de la API de Gemini.");
      }
    }

  } catch (error) {
    console.error("Error crítico en consultarIA:", error);
    return `⚠️ Error de conexión con la IA: ${error.message}`;
  }
};