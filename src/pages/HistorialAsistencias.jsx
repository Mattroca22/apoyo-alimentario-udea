import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import AdminDashboard from '../components/AdminDashboard';
import * as XLSX from 'xlsx';
import EvolucionModal from '../components/EvolucionModal';
import AsistenteAvatar from '../components/AvatarAI/AsistenteAvatar';

export default function HistorialAsistencias() {
  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Estados para filtros
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAlertMode, setIsAlertMode] = useState(false);
  const [selectedCodigo, setSelectedCodigo] = useState(null);

  useEffect(() => {
    fetchAsistencias();
  }, []);

  const fetchAsistencias = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('asistencias')
      .select(`
        *, 
        estudiantes (
          nombres, 
          apellidos, 
          facultad,
          valoraciones_nutricionales (
            fecha_valoracion,
            clasificacion_minsalud,
            edad
          )
        )
      `)
      .order('fecha_hora', { ascending: false });

    if (error) {
      console.error("Error al traer datos:", error);
    } else {
      // Eliminar registros duplicados exactos (mismo estudiante y misma fecha/hora)
      const uniqueData = Array.from(
        new Map((data || []).map(item => [`${item.codigo_estudiante}-${item.fecha_hora}`, item])).values()
      );
      setAsistencias(uniqueData);
    }
    setLoading(false);
  };

  // Helper para el semáforo nutricional
  const getStatusIndicator = (clasificacion) => {
    if (!clasificacion) return { emoji: '⚪', label: 'Sin datos', color: 'text-gray-400' };
    const c = clasificacion.toLowerCase();
    if (c.includes('normal') || c.includes('adecuado')) return { emoji: '🟢', label: 'Normal', color: 'text-green-600' };
    if (c.includes('sobre')) return { emoji: '🟡', label: 'Sobrepeso', color: 'text-yellow-600' };
    if (c.includes('bajo')) return { emoji: '🟠', label: 'Bajo peso', color: 'text-orange-600' };
    if (c.includes('obesidad')) return { emoji: '🔴', label: 'Obesidad', color: 'text-red-600' };
    return { emoji: '⚪', label: clasificacion, color: 'text-gray-500' };
  };

  // Lógica de filtrado
  const filteredAsistencias = asistencias.filter(item => {
    const matchesSearch = item.codigo_estudiante.toString().includes(searchTerm);
    
    // Obtenemos las valoraciones y ordenamos para evaluar la más reciente
    const valoraciones = item.estudiantes?.valoraciones_nutricionales || [];
    const sortedVal = [...valoraciones].sort((a, b) => new Date(b.fecha_valoracion) - new Date(a.fecha_valoracion));
    const ultimaClasificacion = sortedVal.length > 0 ? sortedVal[0].clasificacion_minsalud : '';
    
    const matchesAlert = isAlertMode 
      ? (ultimaClasificacion.toLowerCase().includes('bajo') || ultimaClasificacion.toLowerCase().includes('sobre') || ultimaClasificacion.toLowerCase().includes('obesidad')) 
      : true;
      
    return matchesSearch && matchesAlert;
  });

  // Ordenar estrictamente por fecha descendente y tomar los 15 más recientes sin repetir
  const limitedAsistencias = filteredAsistencias
    .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
    .slice(0, 15);

  // 1. Exportar por rango de fechas seleccionado
  const exportToExcel = async () => {
    if (!startDate || !endDate) return alert("Por favor selecciona ambas fechas");

    const filteredByDate = asistencias.filter(item => {
      const itemDate = new Date(item.fecha_hora).toISOString().split('T')[0];
      return itemDate >= startDate && itemDate <= endDate;
    });

    if (filteredByDate.length === 0) {
      return alert("No hay registros en el rango de fechas seleccionado.");
    }

    const headerInfo = [
      ["UNIVERSIDAD DE ANTIOQUIA"],
      ["PROGRAMA DE APOYO ALIMENTARIO - REPORTE OFICIAL DE ASISTENCIAS"],
      ["Nota de Confidencialidad: Información de uso institucional y protegida por la Ley 1581 de Protección de Datos Personales y Ley 2618."],
      ["Fecha de generación:", new Date().toLocaleString()],
      []
    ];

    const tableHeaders = ["Código Estudiante", "Nombre del Estudiante", "Estado Nutricional", "Fecha y Hora de Asistencia"];

    const rows = filteredByDate.map(item => {
      const valoraciones = item.estudiantes?.valoraciones_nutricionales || [];
      const sortedVal = [...valoraciones].sort((a, b) => new Date(b.fecha_valoracion) - new Date(a.fecha_valoracion));
      const clasificacion = sortedVal.length > 0 ? sortedVal[0].clasificacion_minsalud : 'No registrado';

      return [
        item.codigo_estudiante,
        item.estudiantes ? `${item.estudiantes.nombres} ${item.estudiantes.apellidos}` : 'N/A',
        clasificacion,
        new Date(item.fecha_hora).toLocaleString()
      ];
    });

    const wsData = [...headerInfo, tableHeaders, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(wsData);

    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 30 },
      { wch: 22 },
      { wch: 25 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reporte Asistencias");
    XLSX.writeFile(workbook, `Reporte_Oficial_Asistencias_UdeA_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // 2. Exportar absolutamente todos los registros (Histórico Completo)
  const exportAllToExcel = async () => {
    if (asistencias.length === 0) {
      return alert("No hay registros disponibles en la base de datos.");
    }

    const headerInfo = [
      ["UNIVERSIDAD DE ANTIOQUIA"],
      ["PROGRAMA DE APOYO ALIMENTARIO - REPORTE GENERAL HISTÓRICO"],
      ["Nota de Confidencialidad: Información de uso institucional y protegida por la Ley 1581 de Protección de Datos Personales y Ley 2618."],
      ["Fecha de generación:", new Date().toLocaleString()],
      ["Total de registros exportados:", asistencias.length],
      []
    ];

    const tableHeaders = ["Código Estudiante", "Nombre del Estudiante", "Estado Nutricional", "Fecha y Hora de Asistencia"];

    const rows = asistencias.map(item => {
      const valoraciones = item.estudiantes?.valoraciones_nutricionales || [];
      const sortedVal = [...valoraciones].sort((a, b) => new Date(b.fecha_valoracion) - new Date(a.fecha_valoracion));
      const clasificacion = sortedVal.length > 0 ? sortedVal[0].clasificacion_minsalud : 'No registrado';

      return [
        item.codigo_estudiante,
        item.estudiantes ? `${item.estudiantes.nombres} ${item.estudiantes.apellidos}` : 'N/A',
        clasificacion,
        new Date(item.fecha_hora).toLocaleString()
      ];
    });

    const wsData = [...headerInfo, tableHeaders, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(wsData);

    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 30 },
      { wch: 22 },
      { wch: 25 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Histórico Completo");
    XLSX.writeFile(workbook, `Reporte_Historico_Completo_UdeA_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-[#135838] mb-6">Historial de Entregas</h2>
      
      {!loading && <AdminDashboard rawData={asistencias} />}

      {/* Asistente Virtual 3D Integrado */}
      <div className="my-8 bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-xl font-bold text-[#135838] mb-4">Asistente Virtual IA</h3>
        <AsistenteAvatar />
      </div>

      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 my-8">
        <div className="flex flex-wrap gap-4 items-end justify-center mb-6">
          <div className="flex flex-col">
            <label className="text-xs text-gray-600 mb-1">Fecha inicio:</label>
            <input type="date" className="p-2 border rounded" onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="flex flex-col">
            <label className="text-xs text-gray-600 mb-1">Fecha fin:</label>
            <input type="date" className="p-2 border rounded" onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <button 
            onClick={exportToExcel} 
            className="bg-[#135838] text-white px-5 py-2 rounded font-bold hover:bg-green-800 transition-colors"
          >
            Exportar por Fecha
          </button>
          <button 
            onClick={exportAllToExcel} 
            className="bg-slate-700 text-white px-5 py-2 rounded font-bold hover:bg-slate-800 transition-colors"
            title="Descarga absoluta de toda la base de datos"
          >
            📊 Exportar Histórico
          </button>
        </div>

        <div className="flex gap-4 items-end justify-center pt-4 border-t border-gray-200">
          <input 
            type="text" 
            placeholder="Buscar por código..." 
            className="w-full max-w-sm p-2 border rounded" 
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button 
            onClick={() => setIsAlertMode(!isAlertMode)}
            className={`p-2 rounded text-2xl border ${isAlertMode ? 'bg-yellow-100 border-yellow-400' : 'bg-white'}`}
          >
            ⚠️
          </button>
        </div>
      </div>

      {loading ? <p>Cargando...</p> : (
        <div className="bg-white shadow-md rounded-lg overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Código</th>
                <th className="p-3">Estudiante</th>
                <th className="p-3">Estado</th>
                <th className="p-3">Fecha</th>
                <th className="p-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {limitedAsistencias.map((item) => {
                const valoraciones = item.estudiantes?.valoraciones_nutricionales || [];
                const sortedVal = [...valoraciones].sort((a, b) => new Date(b.fecha_valoracion) - new Date(a.fecha_valoracion));
                const clasificacion = sortedVal.length > 0 ? sortedVal[0].clasificacion_minsalud : null;
                const status = getStatusIndicator(clasificacion);

                return (
                  <tr key={item.id || `${item.codigo_estudiante}-${item.fecha_hora}`} className="hover:bg-gray-50 border-b">
                    <td className="p-3">{item.codigo_estudiante}</td>
                    <td className="p-3">{item.estudiantes ? `${item.estudiantes.nombres} ${item.estudiantes.apellidos}` : 'N/A'}</td>
                    <td className="p-3 font-semibold">
                      <span className={`flex items-center gap-1 ${status.color}`}>
                        {status.emoji} {status.label}
                      </span>
                    </td>
                    <td className="p-3">{new Date(item.fecha_hora).toLocaleString()}</td>
                    <td className="p-3">
                      <button onClick={() => setSelectedCodigo(item.codigo_estudiante)} className="bg-[#135838] text-white px-3 py-1 rounded text-sm hover:bg-green-800">
                        Ver Evolución
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedCodigo && (
        <EvolucionModal codigoEstudiante={selectedCodigo} onClose={() => setSelectedCodigo(null)} />
      )}
    </div>
  );
}