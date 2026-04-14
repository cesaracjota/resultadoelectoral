export default async function handler(req, res) {
  // Extraemos los parámetros de la URL
  const { endpoint, idEleccion, tipoFiltro } = req.query; 

  if (!endpoint) {
    return res.status(400).json({ success: false, error: 'Endpoint no especificado' });
  }

  // Reconstruimos la URL oficial de la ONPE
  // Ej: https://resultadoelectoral.onpe.gob.pe/presentacion-backend/resumen-general/participantes?idEleccion=10&tipoFiltro=eleccion
  const targetUrl = `https://resultadoelectoral.onpe.gob.pe/presentacion-backend/resumen-general/${endpoint}?idEleccion=${idEleccion || '10'}&tipoFiltro=${tipoFiltro || 'eleccion'}`;

  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        // Headers críticos para hacer Bypass al Firewall (Cloudflare) de la ONPE
        'Referer': 'https://resultadoelectoral.onpe.gob.pe/main/resumen',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*'
      }
    });

    if (!response.ok) {
      throw new Error(`Cloudflare/ONPE regresó un error de estado: ${response.status}`);
    }

    const data = await response.json();
    
    // Configuración de encabezados (CORS y Caché)
    res.setHeader('Access-Control-Allow-Origin', '*');
    // Para no saturar el server de la app, podemos cachear resultados por 2 segundos en el Edge
    res.setHeader('Cache-Control', 's-maxage=2, stale-while-revalidate');

    return res.status(200).json(data);

  } catch (error) {
    console.error('Error en Proxy Vercel:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
}
