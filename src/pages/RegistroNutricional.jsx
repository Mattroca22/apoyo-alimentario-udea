import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function RegistroNutricional() {
  const [formData, setFormData] = useState({
    codigo_estudiante: '',
    numero_documento: '',
    estrato: '',
    nombres: '',
    apellidos: '',
    carrera: '',
    facultad: '',
    edad: '',
    sexo_biologico: 'Femenino',
    peso_kg: '',
    talla_cm: '',
    circunferencia_cintura_cm: '',
    tipo_procedencia: 'Local - Medellín / Área Metropolitana',
    departamento_origen: '',
    municipio_origen: '',
    tiempo_residencia_meses: '',
    estructura_convivencia: 'Con familia',
    condicion_laboral: 'Estudia únicamente',
    personas_a_cargo: '0',
    condicion_especial: 'Ninguna',
    actividad_fisica_oms: 'Persona Activa',
    preferencia_dietaria: 'Omnívora',
    diabetes: false,
    hipertension: false,
    gastritis: false,
    anemia: false,
    tca: false,
    alergia_gluten: false,
    alergia_lactosa: false,
    alergia_huevo: false,
    alergia_frutos_secos: false,
    alergia_pescado: false,
    notas_practicante: ''
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  useEffect(() => {
    const consultarSupabase = async () => {
      const codigoLimpio = formData.codigo_estudiante.trim();
      if (!codigoLimpio || codigoLimpio.length < 4) return;

      try {
        const { data } = await supabase
          .from('estudiantes')
          .select('*')
          .eq('codigo_estudiantil', codigoLimpio)
          .maybeSingle();

        if (data) {
          setFormData((prev) => ({
            ...prev,
            numero_documento: data.numero_documento || '',
            nombres: data.nombres || '',
            apellidos: data.apellidos || '',
            carrera: data.carrera || '',
            facultad: data.facultad || '',
            estrato: data.estrato || ''
          }));
        }
      } catch (err) {
        console.error("Error consultando estudiante:", err);
      }
    };
    consultarSupabase();
  }, [formData.codigo_estudiante]);

  const imc = (parseFloat(formData.peso_kg) / Math.pow(parseFloat(formData.talla_cm) / 100, 2) || 0).toFixed(1);
  const clasificacion = imc <= 0 ? 'Requiere datos' : imc < 18.5 ? 'Delgadez' : imc < 25 ? 'Eutrófico' : imc < 30 ? 'Sobrepeso' : 'Obesidad';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const listaPatologias = [];
    if (formData.diabetes) listaPatologias.push('Diabetes');
    if (formData.hipertension) listaPatologias.push('Hipertensión');
    if (formData.gastritis) listaPatologias.push('Gastritis');
    if (formData.anemia) listaPatologias.push('Anemia');
    if (formData.tca) listaPatologias.push('Trastornos Conducta Alimentaria');

    const listaAlergias = [];
    if (formData.alergia_gluten) listaAlergias.push('Gluten / Trigo');
    if (formData.alergia_lactosa) listaAlergias.push('Lactosa');
    if (formData.alergia_huevo) listaAlergias.push('Huevo');
    if (formData.alergia_frutos_secos) listaAlergias.push('Maní / Frutos Secos');
    if (formData.alergia_pescado) listaAlergias.push('Pescado / Mariscos');

    try {
      const { error } = await supabase
        .from('valoraciones_nutricionales')
        .insert([{
          codigo_estudiante: formData.codigo_estudiante.trim(),
          edad: parseInt(formData.edad) || null,
          sexo_biologico: formData.sexo_biologico,
          peso_kg: parseFloat(formData.peso_kg) || null,
          talla_cm: parseFloat(formData.talla_cm) || null,
          circunferencia_cintura_cm: parseFloat(formData.circunferencia_cintura_cm) || null,
          imc: parseFloat(imc) || null,
          clasificacion_minsalud: clasificacion,
          tipo_procedencia: formData.tipo_procedencia,
          departamento_origen: formData.departamento_origen,
          municipio_origen: formData.municipio_origen,
          tiempo_residencia_meses: parseInt(formData.tiempo_residencia_meses) || null,
          estructura_convivencia: formData.estructura_convivencia,
          condicion_laboral: formData.condicion_laboral,
          personas_a_cargo: parseInt(formData.personas_a_cargo) || 0,
          condicion_especial: formData.condicion_especial,
          actividad_fisica: formData.actividad_fisica_oms,
          preferencia_dietaria: formData.preferencia_dietaria,
          patologias: listaPatologias,
          alergias: listaAlergias,
          notas_practicante: formData.notas_practicante || null
        }]);

      if (error) throw error;
      alert("✅ ¡Valoración y caracterización guardadas correctamente!");
    } catch (err) {
      alert("Error al guardar: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfaf7] p-6 flex items-center justify-center">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl border border-[#eaddcd]">
        <div className="bg-[#135838] p-8 text-white rounded-t-2xl border-b-4 border-[#cda851]">
          <h1 className="text-3xl font-bold">Registro y Caracterización Nutricional</h1>
          <p className="text-sm opacity-90 mt-1">Sistema de Apoyo Alimentario — Universidad de Antioquia</p>
        </div>

        <form className="p-8 space-y-6" onSubmit={handleSubmit}>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#135838] mb-4 border-b pb-2">1. Información Académica y Básica</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Código Estudiantil</label>
               <input type="text" name="codigo_estudiante" value={formData.codigo_estudiante} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" required />
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Documento de Identidad</label>
               <input type="text" name="numero_documento" value={formData.numero_documento} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Estrato Socioeconómico</label>
               <input type="number" name="estrato" value={formData.estrato} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Nombres Completos</label>
               <input type="text" name="nombres" value={formData.nombres} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Apellidos Completos</label>
               <input type="text" name="apellidos" value={formData.apellidos} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Carrera / Programa Académico</label>
               <input type="text" name="carrera" value={formData.carrera} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Facultad</label>
               <input type="text" name="facultad" value={formData.facultad} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
          </div>

          <h3 className="text-xs font-bold uppercase tracking-wider text-[#135838] mb-4 border-b pb-2 pt-2">2. Procedencia y Caracterización Socioeconómica</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tipo de Procedencia</label>
                <select name="tipo_procedencia" value={formData.tipo_procedencia} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 bg-white outline-none">
                   <option value="Local - Medellín / Área Metropolitana">Local - Medellín / Área Metropolitana</option>
                   <option value="Foráneo - Municipio de Antioquia">Foráneo - Municipio de Antioquia</option>
                   <option value="Foráneo - Otro Departamento">Foráneo - Otro Departamento</option>
                </select>
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Tiempo de Residencia en Medellín (Meses)</label>
               <input type="number" name="tiempo_residencia_meses" value={formData.tiempo_residencia_meses} onChange={handleChange} placeholder="Ej: 24" className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Departamento de Origen</label>
               <input type="text" name="departamento_origen" value={formData.departamento_origen} onChange={handleChange} placeholder="Ej: Antioquia" className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Municipio de Origen</label>
               <input type="text" name="municipio_origen" value={formData.municipio_origen} onChange={handleChange} placeholder="Ej: Rionegro" className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Estructura de Convivencia</label>
                <select name="estructura_convivencia" value={formData.estructura_convivencia} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 bg-white outline-none">
                   <option value="Vivir solo">Vivir solo</option>
                   <option value="Con familia">Con familia</option>
                   <option value="En residencia estudiantil">En residencia estudiantil</option>
                   <option value="Con compañeros">Con compañeros</option>
                </select>
             </div>
             <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Condición Laboral</label>
                <select name="condicion_laboral" value={formData.condicion_laboral} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 bg-white outline-none">
                   <option value="Estudia únicamente">Estudia únicamente</option>
                   <option value="Estudia y trabaja">Estudia y trabaja</option>
                </select>
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-600 mb-1">Personas a Cargo</label>
               <input type="number" name="personas_a_cargo" value={formData.personas_a_cargo} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
          </div>

          <h3 className="text-xs font-bold uppercase tracking-wider text-[#135838] mb-4 border-b pb-2 pt-2">3. Antropometría y Valoración Nutricional</h3>
          
          <div className="bg-[#f0f9f4] p-4 rounded-xl border border-[#c3e6cb] grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
             <div>
               <label className="block text-xs font-bold text-[#135838] mb-1">Edad</label>
               <input type="number" name="edad" value={formData.edad} onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-bold text-[#135838] mb-1">Peso (kg)</label>
               <input type="number" step="0.1" name="peso_kg" value={formData.peso_kg} onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-bold text-[#135838] mb-1">Estatura (cm)</label>
               <input type="number" name="talla_cm" value={formData.talla_cm} onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div>
               <label className="block text-xs font-bold text-[#135838] mb-1">Cintura (cm)</label>
               <input type="number" name="circunferencia_cintura_cm" value={formData.circunferencia_cintura_cm} onChange={handleChange} className="w-full bg-white border border-gray-200 rounded-lg p-2 text-sm text-gray-800 outline-none" />
             </div>
             <div className="text-center bg-white border-2 border-[#cda851] rounded-lg p-2">
                <label className="block text-[10px] font-bold text-gray-500 uppercase">IMC / OMS</label>
                <div className="text-xl font-bold text-[#135838]">{imc}</div>
                <div className="text-[10px] font-bold text-[#135838] uppercase bg-[#f0eadd] py-0.5 rounded">{clasificacion}</div>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Condición Especial</label>
                <select name="condicion_especial" value={formData.condicion_especial} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 bg-white outline-none">
                   <option value="Ninguna">Ninguna (Población General)</option>
                   <option value="Deportista de Alto Rendimiento">Deportista de Alto Rendimiento</option>
                   <option value="Gestante">Gestante</option>
                   <option value="Discapacidad Motora">Discapacidad Motora / Silla de Ruedas</option>
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Clasificación Actividad Física (OMS)</label>
                <select name="actividad_fisica_oms" value={formData.actividad_fisica_oms} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 bg-white outline-none">
                   <option value="Inactividad Física">1. Inactividad Física</option>
                   <option value="Comportamiento Sedentario">2. Comportamiento Sedentario</option>
                   <option value="Persona Activa">3. Persona Activa (Cumple mínimos OMS)</option>
                </select>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Tipo de Dieta / Preferencia</label>
                <select name="preferencia_dietaria" value={formData.preferencia_dietaria} onChange={handleChange} className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-800 bg-white outline-none">
                   <option value="Omnívora">Omnívora</option>
                   <option value="Vegetariana">Vegetariana</option>
                   <option value="Vegana">Vegana</option>
                   <option value="Hiposódica">Hiposódica</option>
                   <option value="Apta para Diabéticos">Apta para Diabéticos</option>
                   <option value="Libre de Gluten">Libre de Gluten</option>
                </select>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
               <label className="block text-xs font-bold text-gray-600 mb-2">Antecedentes Clínicos / Patologías</label>
               <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center text-xs"><input type="checkbox" name="gastritis" checked={formData.gastritis} onChange={handleChange} className="mr-2"/>Gastritis</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="anemia" checked={formData.anemia} onChange={handleChange} className="mr-2"/>Anemia</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="hipertension" checked={formData.hipertension} onChange={handleChange} className="mr-2"/>Hipertensión</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="diabetes" checked={formData.diabetes} onChange={handleChange} className="mr-2"/>Diabetes</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="tca" checked={formData.tca} onChange={handleChange} className="mr-2"/>Trastorno Conducta Alim.</label>
               </div>
            </div>
            <div>
               <label className="block text-xs font-bold text-gray-600 mb-2">Alergias e Intolerancias</label>
               <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center text-xs"><input type="checkbox" name="alergia_lactosa" checked={formData.alergia_lactosa} onChange={handleChange} className="mr-2"/>Lactosa</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="alergia_gluten" checked={formData.alergia_gluten} onChange={handleChange} className="mr-2"/>Gluten / Trigo</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="alergia_huevo" checked={formData.alergia_huevo} onChange={handleChange} className="mr-2"/>Huevo</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="alergia_frutos_secos" checked={formData.alergia_frutos_secos} onChange={handleChange} className="mr-2"/>Maní / Frutos Secos</label>
                  <label className="flex items-center text-xs"><input type="checkbox" name="alergia_pescado" checked={formData.alergia_pescado} onChange={handleChange} className="mr-2"/>Pescado / Mariscos</label>
               </div>
            </div>
          </div>

          <textarea name="notas_practicante" value={formData.notas_practicante} onChange={handleChange} placeholder="Observaciones clínicas y notas de la practicante..." rows="3" className="w-full border border-gray-200 rounded-lg p-3 text-sm text-gray-800 outline-none"></textarea>
          
          <button type="submit" disabled={loading} className="w-full bg-[#135838] text-white py-3 rounded-lg font-bold hover:bg-[#0f442b] transition-colors">
            {loading ? 'Guardando Registro...' : 'Guardar Valoración y Caracterización Completa'}
          </button>
        </form>
      </div>
    </div>
  );
}