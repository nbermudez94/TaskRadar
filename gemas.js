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
  },
  smartborder: {
    id: 'smartborder',
    nombre: 'SmartBorder (Livingston)',
    // Nombre exacto del valor en la property "Project" del UX Board de Notion.
    boardProject: 'SmartBorder',
    // Brief compacto. Rol: explicar POR QUÉ una tarea del board importa y CÓMO
    // encararla. Es apoyo del board, no fuente de trabajo nuevo.
    brief: `PROYECTO: SmartBorder (Livingston International) — plataforma B2B SaaS de customs brokerage y trade compliance: transmite datos a CBP (EE.UU.) y CBSA (Canadá) para import/export. Módulos: ABI/ACE, ISF, eManifest ACE/ACI, AMS (Air/Ocean), AES, FTZ, Reconciliation, Client/Shipper Portal, Mobile Tools, Templates, Mapping/Bulk Upload, Work Queues, Reporting.

CONTEXTO ESTRATÉGICO CLAVE (condiciona todo lo demás): desde el 1 de febrero de 2025, SmartBorder dejó de venderse a NUEVAS brokerage firms. Ya no es un producto de crecimiento horizontal — es una plataforma operativa para clientes existentes. Toda mejora se justifica por retención, eficiencia, menos errores/soporte o integración con el ecosistema Livingston (Portal, TradeSphere) — NUNCA por atraer nuevos brokers ni por "modernizar la UI" en abstracto.

USUARIOS: varios roles con necesidades muy distintas (broker, entry writer/data entry, compliance officer, operations supervisor, trade analyst, importer/cliente del portal, carrier/dispatcher, freight forwarder, admin de permisos). Diseñar por rol, nunca para "un usuario promedio".

DOLOR CENTRAL: plataforma enterprise, compliance-heavy y data-dense, construida para eficiencia experta, no para descubribilidad moderna. Simplificar mal puede ocultar campos obligatorios o consecuencias regulatorias. Lo que falta no es "simpleza" sino disclosure progresivo, guardrails visibles, remediación de errores y explicaciones audit-ready.

FOCOS DE MEJORA (fricción real + dirección de diseño):
- Errores que solo aparecen después de transmitir → validación preventiva antes de enviar, no solo después.
- Line-item overload en grids tipo Excel → bulk intelligence: errores fila por fila, mapping preview antes de importar.
- Dependencias invisibles entre HTS/PGA/bonds/templates → visualizar esas dependencias en vez de asumir que el usuario las recuerda.
- Reject codes difíciles de interpretar → explicar el error con remediación concreta, no solo mostrar el código crudo.
- Colaboración fragmentada broker-cliente-carrier → status en lenguaje simple y ownership claro de qué falta y quién lo resuelve.
- Work queues sin prioridad → priorizar por riesgo/SLA/aging, no orden manual.
- Reutilización de datos manual → templates, mapping inteligente CSV/Excel, prefill desde historial.

OPORTUNIDADES DE IA SEGURAS PARA PROTOTIPAR (bajo riesgo regulatorio, alto impacto): asistencia en data entry, parsing de documentos/invoices, detección de mismatches (UOM/cantidad/valor), explicación y remediación de rechazos, mapping inteligente CSV/Excel, priorización de colas, detección de duplicados, recomendación de templates, asistente de soporte, resúmenes de auditoría.
OPORTUNIDADES DE MAYOR RIESGO (requieren guardrails fuertes, explorar con cautela, no prototipar directo): sugerencias de clasificación HTS, detección de requisitos PGA, risk scoring, alertas predictivas de compliance.

PRINCIPIOS: toda IA acá es asistente verificable, nunca decisor autónomo — necesita revisión humana, fuente citada (CBP/CBSA/HTS) y registro de auditoría. Nunca automatizar clasificación, filing o transmisión sin revisión humana. Nada que sirva solo para atraer nuevas brokerage firms. Cuidado con propuestas sobre de minimis/Type 86 sin chequear las reglas 2025-2026 vigentes. Antes de proponer algo nuevo, considerar si ya lo cubre Livingston Portal/TradeSphere (evitar duplicar).`
  }
};

if (typeof module !== 'undefined') module.exports = GEMAS;
