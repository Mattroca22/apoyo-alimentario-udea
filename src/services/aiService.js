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
      const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "AQ.Ab8RN6KQbTdfTAicPH4R4Xr932zlC_BWmr_-Iy-9XH_Vy0IikQ";

      if (!GEMINI_API_KEY) {
        throw new Error("La variable VITE_GEMINI_API_KEY no está definida.");
      }

      // Mapeo seguro asegurando alternancia de roles requerida por Gemini
      let formattedContents = [];
      let lastRole = null;

      for (const msg of historialMensajes) {
        const role = msg.role === 'assistant' ? 'model' : 'user';
        const text = msg.content || '';

        // Omitir mensajes vacíos o repetidos consecutivamente en el mismo rol para evitar error 400 de Gemini
        if (role === lastRole) continue;

        formattedContents.push({
          role: role,
          parts: [{ text: text }]
        });
        lastRole = role;
      }

      // Asegurar que el historial empiece con 'user'
      if (formattedContents.length > 0 && formattedContents[0].role !== 'user') {
        formattedContents.shift();
      }

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: "Eres el asistente virtual gerencial del Programa de Apoyo Alimentario de la Universidad de Antioquia (SANA). Ayuda al administrador de forma clara, concisa y en español." }]
          },
          contents: formattedContents
        })
      });

      const data = await response.json();

      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      } else {
        console.error("Respuesta de Gemini inválida:", data);
        throw new Error(data.error?.message || "No se pudo conectar con la API de Gemini.");
      }
    }

  } catch (error) {
    console.error("Error al consultar la inteligencia artificial:", error);
    return `⚠️ Error al conectar con la Inteligencia Artificial: ${error.message}`;
  }
};