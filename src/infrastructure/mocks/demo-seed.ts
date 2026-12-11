import type { Priority, Status, SupportRequest } from '../../domain/support-requests/support-request'

const customers = ['Taller Boreal', 'Estudio Bruma', 'Laboratorio Umbral', 'Mercado Áureo', 'Nodo Horizonte']
const teams = ['Equipo de plataformas', 'Mesa de ayuda', 'Equipo de redes', 'Equipo de seguridad']

const incidents: [string, string, Priority, Status, number, number?][] = [
  ['Acceso intermitente al portal de operaciones', 'El portal devuelve un error al iniciar sesión desde la red interna. El incidente afecta a varias estaciones.', 'critical', 'open', 0, 0],
  ['Sincronización detenida en terminales de inventario', 'Los movimientos recientes no aparecen en el inventario central. Las terminales muestran que el envío sigue pendiente.', 'high', 'in_progress', 3, 0],
  ['Alta de permisos para el espacio de reportes', 'Se requiere acceso de lectura al tablero de informes para el equipo de operaciones de la sede de pruebas.', 'medium', 'open', 1],
  ['Conexión inestable en la red de invitados', 'Dos dispositivos de laboratorio pierden la conexión al cambiar de sala. La red de personal funciona correctamente.', 'medium', 'in_progress', 2, 2],
  ['Restauración de una carpeta compartida', 'Una carpeta compartida desapareció después de reorganizar el espacio. Se solicita restaurar la última copia disponible.', 'high', 'resolved', 4, 0],
  ['Ajuste de alertas para el panel de actividad', 'El panel notifica cada actualización de bajo impacto. Se solicita agrupar esas alertas en un resumen.', 'low', 'closed', 0, 1],
  ['Cola de impresión sin respuesta', 'La impresora del área de prototipos retiene los trabajos nuevos. Reiniciar la cola no recuperó el servicio.', 'medium', 'open', 2],
  ['Fallo de autenticación multifactor', 'Las claves de verificación del entorno de prueba expiran antes de completar la autenticación.', 'high', 'in_progress', 1, 3],
  ['Certificado próximo a vencer', 'El monitor de infraestructura detectó que el certificado del entorno de ensayo se acerca a su vencimiento.', 'high', 'open', 4, 3],
  ['Exportación de reportes incompleta', 'La exportación del informe de operaciones solo incluye las primeras filas del intervalo seleccionado.', 'medium', 'resolved', 3, 0],
  ['Actualización de navegadores de laboratorio', 'Las estaciones de demostración necesitan la misma versión del navegador para las pruebas de interfaz.', 'low', 'closed', 2, 1],
  ['Latencia elevada en el enlace principal', 'El enlace principal registra picos de latencia durante las transferencias más largas. El enlace de respaldo está disponible.', 'critical', 'in_progress', 4, 2],
  ['Revisión del acceso a archivos históricos', 'Se solicita verificar los permisos de lectura de la colección de archivos archivados tras la última reorganización.', 'low', 'open', 0],
  ['Dispositivo de respaldo sin espacio', 'El destino de copias de ensayo alcanzó su capacidad. La tarea del último turno figura como incompleta.', 'high', 'open', 3, 0],
  ['Configuración de una impresión segura', 'Se solicita habilitar liberación de trabajos con código para la impresora de la sala de formación.', 'low', 'resolved', 1, 1],
  ['Desconexión del lector de terminal', 'El lector del punto de autoservicio se desconecta después de reanudar la estación desde suspensión.', 'medium', 'closed', 3, 1],
  ['Revisión de reglas de acceso remoto', 'Se requiere verificar las reglas vigentes del canal remoto antes de habilitar el entorno de ensayo.', 'high', 'resolved', 2, 3],
  ['Panel en blanco al cambiar de sede', 'Al cambiar la sede seleccionada, la vista de resumen queda en blanco hasta refrescar la página.', 'medium', 'open', 4],
  ['Renovación del inventario de estaciones', 'Se solicita actualizar el inventario ficticio después de reemplazar dos estaciones de demostración.', 'low', 'closed', 0, 1],
  ['Archivo de respaldo dañado', 'La comprobación programada encontró un archivo de respaldo ilegible. Las copias previas siguen disponibles.', 'critical', 'resolved', 1, 0],
  ['Recuperación de acceso a una terminal', 'Una terminal de pruebas perdió el perfil operativo después de reiniciar. Se necesita recuperar el acceso local.', 'high', 'in_progress', 2, 1],
  ['Verificación del registro de eventos', 'Se solicita comprobar por qué faltan eventos del turno anterior en el visor de auditoría de pruebas.', 'medium', 'open', 3, 3],
  ['Cambio de red en sala de demostración', 'El punto de red de la sala debe pasar al segmento reservado para equipos de demostración.', 'low', 'closed', 4, 2],
  ['Notificaciones ausentes al cerrar casos', 'Las solicitudes de ensayo se cierran correctamente pero el aviso final no aparece en la bandeja del portal.', 'medium', 'resolved', 1, 0],
]

export function createDemoSeed(): SupportRequest[] {
  const base = new Date()
  base.setUTCHours(13, 30, 0, 0)
  const origin = Math.min(base.getTime(), Date.now())

  return incidents.map(([title, description, priority, status, customer, team], index) => {
    const createdAt = new Date(origin - (index * 10 + 1) * 3_600_000).toISOString()
    const updatedAt = index === 0 ? createdAt : new Date(Date.parse(createdAt) + 35 * 60_000).toISOString()
    const assignedTo = team === undefined ? undefined : teams[team]
    return {
      id: 'NX-' + (1048 - index),
      title,
      description,
      customer: customers[customer] ?? 'Cliente de demostración',
      priority,
      status,
      createdAt,
      updatedAt,
      ...(assignedTo === undefined ? {} : { assignedTo }),
    }
  })
}
