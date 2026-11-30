export const consultarIA = async (historialMensajes) => {
  const ultimoMensaje = historialMensajes[historialMensajes.length - 1]?.content || '';

  try {
    // Usamos una API pública de IA totalmente gratuita y libre de claves para producción web
    const response = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { 
            role: 'system', 
            content: 'Eres Bender, el asistente virtual gerencial del Programa de Apoyo Alimentario de la Universidad de Antioquia (SANA). Responde al administrador de forma clara, concisa, profesional y con el característico toque divertido y cínico de Bender en español.' 
          },
          ...historialMensajes.map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content || ''
          }))
        ],
        model: 'openai',
        json: false
      })
    });

    if (!response.ok) {
      throw new Error(`Error en el servidor de IA: ${response.status}`);
    }

    const textoRespuesta = await response.text();
    return textoRespuesta || "¡Muereten de envidia! (No recibí respuesta del servidor).";

  } catch (error) {
    console.error("Error crítico en la IA web:", error);
    return `⚠️ Error de conexión con el servicio web de IA: ${error.message}`;
  }
};