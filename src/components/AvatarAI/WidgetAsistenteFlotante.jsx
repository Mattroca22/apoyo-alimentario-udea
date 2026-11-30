import { useState } from 'react';
import AsistenteAvatar from './AsistenteAvatar';

export default function WidgetAsistenteFlotante() {
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Ventana flotante del asistente */}
      {abierto && (
        <div className="mb-3 w-[90vw] max-w-[700px] bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden transition-all animate-fadeIn">
          {/* Cabecera del Widget */}
          <div className="bg-[#135838] px-4 py-3 text-white flex justify-between items-center border-b-4 border-[#cda851]">
            <div className="flex items-center gap-2">
              <span className="text-lg">🤖</span>
              <h3 className="font-bold text-sm tracking-wide">Asistente Virtual SANA (Ollama)</h3>
            </div>
            <button 
              onClick={() => setAbierto(false)}
              className="text-white hover:bg-[#0f442b] px-2.5 py-1 rounded-lg text-sm font-bold transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Contenedor del Asistente (Reutiliza tu componente AsistenteAvatar sin el margin vertical 'my-6') */}
          <div className="p-2 max-h-[80vh] overflow-y-auto">
            <AsistenteAvatar />
          </div>
        </div>
      )}

      {/* Botón flotante para abrir/cerrar */}
      <button
        onClick={() => setAbierto(!abierto)}
        className="bg-[#135838] hover:bg-[#0f442b] text-white p-4 rounded-full shadow-2xl flex items-center justify-center transition-transform hover:scale-105 border-2 border-[#cda851] group relative"
        title="Asistente IA SANA"
      >
        <span className="text-2xl">🤖</span>
        {!abierto && (
          <span className="absolute right-full mr-3 bg-white text-[#135838] text-xs font-bold px-3 py-1.5 rounded-lg shadow-md border border-gray-200 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
            Asistente IA UdeA
          </span>
        )}
      </button>
    </div>
  );
}