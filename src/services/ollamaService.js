const OLLAMA_HOST = 'http://localhost:11434';
const MODEL_NAME = 'llama3'; // O el modelo local que uses

const SYSTEM_PROMPT = {
  role: 'system',
  content: `Eres la Dra. Asistente, la inteligencia artificial oficial, experta en nutrición y gestión del Programa de Apoyo Alimentario de la Universidad de Antioquia (UdeA). 
  Tu función es asistir al personal administrativo consultando métricas de beneficiarios, cupos de comedor y restricciones dietéticas. Sé concisa, profesional e institucional. Responde siempre en español.`
};

export async function consultarOllama(historialMensajes) {
  try {
    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: [SYSTEM_PROMPT, ...historialMensajes],
        stream: false,
      }),
    });

    if (!response.ok) throw new Error('Error al conectar con Ollama');
    const data = await response.json();
    return data.message?.content || 'Sin respuesta';
  } catch (error) {
    console.error('Error Ollama:', error);
    return '⚠️ Error: No se pudo conectar con Ollama local. Verifica que esté parando en el puerto 11434.';
  }
}