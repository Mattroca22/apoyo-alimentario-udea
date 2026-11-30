import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function RegistroEntregas() {
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [alerta, setAlerta] = useState(null);
  const [stats, setStats] = useState({ servidosHoy: 0 });

  // Cargar contador en vivo de almuerzos servidos hoy (Módulo 3.2)
  const cargarStats = async () => {
    const hoyISO = new Date().toISOString().split('T')[0];
    const { count, error } = await supabase
      .from('asistencias')
      .select('*', { count: 'exact', head: true })
      .gte('fecha_hora', `${hoyISO}T00:00:00`);
    
    if (!error) {
      setStats({ servidosHoy: count || 0 });
    }
  };

  useEffect(() => {
    cargarStats();
  }, []);

  const handleRegistrarEntrega = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setLoading(true);
    setAlerta(null);

    try {
      const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      const hoy = diasSemana[new Date().getDay()];
      const hoyISO = new Date().toISOString().split('T')[0];

      // 1. Consultar estudiante por codigo_estudiantil
      const { data: estudiante, error: errorEstudiante } = await supabase
        .from('estudiantes')
        .select('*')
        .eq('codigo_estudiantil', codigo.trim())
        .maybeSingle();

      if (errorEstudiante) throw new Error("Error al consultar la base de datos.");
      
      // CASO D (Parte 1): Estudiante no encontrado / No activo
      if (!estudiante) {
        setAlerta({
          tipo: 'gris',
          titulo: 'ESTUDIANTE NO ENCONTRADO',
          detalle: 'El código ingresado no existe en el registro del sistema.'
        });
        setLoading(false);
        return;
      }

      // CASO D: Estudiante No Activo o Suspendido por ausencias
      if (estudiante.estado_beneficio === false) {
        setAlerta({
          tipo: 'gris',
          titulo: 'ESTUDIANTE NO ACTIVO O SUSPENDIDO POR AUSENCIAS',
          detalle: `Beneficiario: ${estudiante.nombres} ${estudiante.apellidos} - Estado inactivo en plataforma.`
        });
        setLoading(false);
        return;
      }

      // CASO C: Sin Reserva Semanal / Día no autorizado hoy
      if (!estudiante.dias_beneficio || !estudiante.dias_beneficio.includes(hoy)) {
        setAlerta({
          tipo: 'amarilla',
          titulo: 'AVISO: ESTUDIANTE NO AUTORIZADO PARA EL DÍA DE HOY',
          detalle: `Días autorizados: ${estudiante.dias_beneficio ? estudiante.dias_beneficio.join(', ') : 'Ninguno'}. Jornada actual: ${hoy}.`
        });
        setLoading(false);
        return;
      }

      // CASO B: Alerta Roja - Bloqueo por Duplicidad (Ya reclamó hoy)
      const { data: asistenciaHoy, error: errorAsistencia } = await supabase
        .from('asistencias')
        .select('*')
        .eq('codigo_estudiante', codigo.trim())
        .gte('fecha_hora', `${hoyISO}T00:00:00`);

      if (errorAsistencia) throw new Error("Error al validar asistencias previas.");
      
      if (asistenciaHoy && asistenciaHoy.length > 0) {
        const timestamp = new Date(asistenciaHoy[0].fecha_hora);
        const horaExacta = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setAlerta({
          tipo: 'roja',
          titulo: 'ATENCIÓN: BENEFICIO YA ENTREGADO HOY',
          detalle: `El estudiante ${estudiante.nombres} ${estudiante.apellidos} ya reclamó su almuerzo en la jornada de hoy a las ${horaExacta}.`
        });
        setLoading(false);
        return;
      }

      // CASO A: Confirmación Verde - Estudiante Apto y Beneficio Aprobado
      const { error: insertError } = await supabase
        .from('asistencias')
        .insert([{ codigo_estudiante: codigo.trim() }]);

      if (insertError) throw new Error("Error al registrar la asistencia.");

      setAlerta({
        tipo: 'verde',
        titulo: 'ESTUDIANTE APTO · BENEFICIO APROBADO',
        detalle: `Entrega exitosa. Estudiante: ${estudiante.nombres} ${estudiante.apellidos} (${estudiante.carrera || 'General'}). Plato servido.`
      });
      setCodigo('');
      cargarStats();

    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getAlertStyle = (tipo) => {
    switch (tipo) {
      case 'verde':
        return 'bg-green-50 border-green-500 text-green-800';
      case 'roja':
        return 'bg-red-50 border-red-500 text-red-800';
      case 'amarilla':
        return 'bg-yellow-50 border-yellow-500 text-yellow-800';
      case 'gris':
      default:
        return 'bg-gray-100 border-gray-400 text-gray-800';
    }
  };

  return (
    <div className="p-8 flex flex-col items-center">
      {/* Panel de Control Operativo en vivo para Auxiliares (Módulo 3.2) */}
      <div className="max-w-md w-full bg-white p-4 rounded-xl shadow-md border border-gray-200 mb-6 flex justify-between items-center">
        <div>
          <p className="text-xs text-gray-500 font-semibold uppercase">Control Operativo Comedor</p>
          <h3 className="text-lg font-bold text-[#135838]">Almuerzos Servidos Hoy</h3>
        </div>
        <div className="bg-[#135838] text-white px-4 py-2 rounded-lg font-bold text-xl">
          {stats.servidosHoy}
        </div>
      </div>

      <div className="max-w-md w-full bg-white p-6 rounded-xl shadow-lg border border-gray-200">
        <h2 className="text-xl font-bold text-[#135838] mb-4">Registro de Asistencia</h2>
        <form onSubmit={handleRegistrarEntrega}>
          <label className="block text-sm font-semibold mb-2 text-gray-700">Código Estudiantil</label>
          <input 
            type="text" 
            value={codigo} 
            onChange={(e) => setCodigo(e.target.value)} 
            className="w-full border border-gray-300 rounded-lg p-2 mb-4 focus:ring-2 focus:ring-[#135838] outline-none" 
            placeholder="Ej: 1035222" 
            required 
          />
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#135838] text-white py-2 rounded-lg font-bold hover:bg-[#0f442b] transition-colors"
          >
            {loading ? 'Validando...' : 'Confirmar Asistencia'}
          </button>
        </form>

        {/* Visualización de Alertas Operativas en Puerta (Casos A, B, C y D) */}
        {alerta && (
          <div className={`mt-6 p-4 rounded-lg border-l-4 ${getAlertStyle(alerta.tipo)} shadow-sm`}>
            <h4 className="font-bold text-sm tracking-wide mb-1">{alerta.titulo}</h4>
            <p className="text-sm">{alerta.detalle}</p>
          </div>
        )}
      </div>
    </div>
  );
}