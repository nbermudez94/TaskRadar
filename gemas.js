// ─── Gemas de proyecto ──────────────────────────────────
// Cada gema es un "brief" compacto destilado de un documento estratégico más largo.
// Se inyecta como contexto en los prompts de IA para que las propuestas salgan
// orientadas al proyecto y no genéricas.
//
// PROTOTIPO: por ahora el brief está destilado a mano desde el .md original.
// Próximo paso: leer este mismo brief desde una página de Notion.

const GEMAS = {
  smartsense: {
    id: 'smartsense',
    nombre: 'SmartSense by Digi',
    // Nombre exacto del valor en la property "Project" del UX Board de Notion.
    boardProject: 'SmartSense',
    // Brief compacto. Rol: explicar POR QUÉ una tarea del board importa y CÓMO
    // encararla. Es apoyo del board, no fuente de trabajo nuevo.
    brief: `PROYECTO: SmartSense by Digi — plataforma IoT que evoluciona de "monitoring dashboards" hacia "operational intelligence" (detectar → explicar → priorizar → recomendar → ejecutar → documentar → auditar) para operaciones distribuidas y reguladas (retail, food service, pharma, healthcare, supply chain).

PRODUCTOS DONDE HAY TRABAJO UX:
- VOYAGE: monitoreo de shipments en tránsito (ubicación + temperatura). Donde hay más evidencia y dolor de UX.
- SmartSense ONE: plataforma modular (Monitor, Operate, Guard, Assure, Service, Label, Schedule) con UX común y modelo de datos compartido; muchos usuarios migran de versiones anteriores.

DOLOR CENTRAL (el hallazgo clave): la interfaz es data-rich pero decision-poor. Muestra mapa, tabla, filtros, temperaturas y timestamps, pero no transforma esos datos en una decisión clara: el usuario debe inferir si hay riesgo, si el dato es actual, si excede el umbral, cuánto duró y qué hacer. Riesgo de falsa confianza.

FOCOS DE MEJORA (cada problema con su dirección de diseño):
- La alerta no lleva al incidente afectado → Incident Hub: la alerta abre directo el contexto (severidad, umbral, estado, última lectura, frescura, segmento afectado, acción recomendada, escalamiento, audit trail).
- Se ven datos, no una respuesta → Shipment Health Summary: card superior con Status (OK/Watch/At Risk/Critical/Data stale), por qué, umbral, temp máx, duración y acción recomendada.
- Datos poco confiables o desactualizados → Data Trust Layer: frescura, timezone, estado del sensor, gaps y mismatch expuestos como feature de producto, no higiene de backend.
- Eventos como puntos aislados → Timeline del tramo afectado: inicio/fin, duración, tramo de ruta y curva de temperatura con overlay de umbral.
- Usuarios que migran de versiones anteriores → Migration UX: onboarding por rol, guías de "qué cambió", ayuda contextual.

PATRÓN TRANSVERSAL ("Decision Summary"): toda pantalla operativa debería responder — ¿Qué pasó? ¿Es malo? ¿Cuán malo? ¿Por qué? ¿El dato es confiable? ¿Qué hago ahora? ¿Qué evidencia queda registrada?

PRINCIPIOS: diseñar decision-first (no data-first); mostrar umbrales inline; badges de frescura/confianza; disclosure progresivo por rol (experto vs ocasional). La IA solo resume, prioriza, explica y draftea — nunca decide sola en contexto regulado; siempre con evidencia y aprobación humana.`
  }
};

if (typeof module !== 'undefined') module.exports = GEMAS;
