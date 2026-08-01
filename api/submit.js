// Función serverless de Vercel: recibe las respuestas del formulario
// y las guarda como un nuevo registro en Airtable.
//
// Requiere estas variables de entorno configuradas en Vercel
// (Project Settings -> Environment Variables):
//   AIRTABLE_TOKEN      -> Personal Access Token de Airtable
//   AIRTABLE_BASE_ID    -> ID de la base (empieza con "app...")
//   AIRTABLE_TABLE_NAME -> Nombre exacto de la tabla (ej. "Respuestas")
 
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método no permitido' });
    return;
  }
 
  // Se limpia cada variable por si el valor quedó con espacios, saltos de
  // línea, pegado dos veces, o con la URL completa de Airtable en vez de
  // solo el ID (son errores comunes al copiar/pegar en Vercel).
  const clean = (v) => (v || '').trim().split(/\s+/)[0];
  // Si el valor contiene "appXXXXXXX...", se queda solo con esa parte,
  // sin importar qué más haya pegado alrededor (URL completa, otro ID, etc).
  const extractId = (v, prefix) => {
    const c = clean(v);
    const match = c.match(new RegExp(prefix + '[a-zA-Z0-9]+'));
    return match ? match[0] : c;
  };
  const AIRTABLE_TOKEN = clean(process.env.AIRTABLE_TOKEN);
  const AIRTABLE_BASE_ID = extractId(process.env.AIRTABLE_BASE_ID, 'app');
  const AIRTABLE_TABLE_NAME = extractId(process.env.AIRTABLE_TABLE_NAME, 'tbl');
 
  // Log de diagnóstico (no expone el token completo)
  console.log('Config Airtable:', {
    baseId: AIRTABLE_BASE_ID,
    tableName: AIRTABLE_TABLE_NAME,
    tokenPreview: AIRTABLE_TOKEN ? AIRTABLE_TOKEN.slice(0, 8) + '...' : '(vacío)',
    tokenLength: AIRTABLE_TOKEN.length,
  });
 
  if (!AIRTABLE_TOKEN || !AIRTABLE_BASE_ID || !AIRTABLE_TABLE_NAME) {
    console.error('Faltan variables de entorno de Airtable');
    res.status(500).json({ error: 'El servidor no está configurado correctamente.' });
    return;
  }
 
  try {
    const data = req.body || {};
    const fields = mapFields(data);
 
    const airtableUrl = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE_NAME)}`;
    console.log('Llamando a Airtable:', airtableUrl);
 
    const airtableRes = await fetch(airtableUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AIRTABLE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        records: [{ fields }],
        typecast: true, // permite que Airtable ajuste tipos automáticamente
      }),
    });
 
    if (!airtableRes.ok) {
      const errText = await airtableRes.text();
      console.error('Error de Airtable:', errText);
      res.status(502).json({ error: 'No se pudo guardar en Airtable', details: errText });
      return;
    }
 
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Error inesperado:', err);
    res.status(500).json({ error: 'Error inesperado en el servidor' });
  }
};
 
// Traduce los nombres de campo del formulario (en minúsculas, con guion bajo)
// a los nombres de columna que vas a crear en Airtable.
function mapFields(data) {
  return {
    Nombre: data.nombre || '',
    Email: data.email || '',
    'Teléfono': data.telefono || '',
    'Dirección del proyecto': data.direccion_proyecto || '',
    Espacios: data.espacios || '',
    'Fecha límite': data.fecha_limite || '',
    Estilos: data.estilos || '',
    'Escala minimalista-maximalista (1-5)': data.escala_minimal_maximal || '',
    'Escala formal-relajado (1-5)': data.escala_formal_relajado || '',
    'Referencias (link)': data.referencias_link || '',
    'Palabras de estilo': data.palabras_estilo || '',
    'Colores que le gustan': data.colores_si || '',
    'Colores que no le gustan': data.colores_no || '',
    'Tono general': data.tono_general || '',
    Materiales: data.materiales || '',
    'Colores específicos': data.colores_especificos || '',
    Presupuesto: data.presupuesto || '',
    Prioridades: data.prioridades || '',
    'Comentarios sobre presupuesto': data.comentarios_presupuesto || '',
    'Número de adultos': data.num_adultos || '',
    'Número de niños': data.num_ninos || '',
    Mascotas: data.mascotas || '',
    Actividades: data.actividades || '',
    'Rutina diaria': data.rutina_diaria || '',
    'Problemas actuales': data.problemas_actuales || '',
    Almacenamiento: data.almacenamiento || '',
    'Muebles a conservar': data.muebles_conservar || '',
    'Requerimientos especiales': data.requerimientos_especiales || '',
    'Definitivamente no quiere': data.definitivamente_no || '',
    'Comentarios finales': data.comentarios_finales || '',
  };
}
