const sleep = ms => new Promise(r => setTimeout(r, ms));

async function groqRequest(system, prompt, maxTokens, retries = 2) {
  for (let intento = 0; ; intento++) {
    const res = await fetch('/groq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system, prompt, maxTokens })
    });

    // 429 = rate limit de Groq. Reintentamos con backoff antes de fallar.
    if (res.status === 429 && intento < retries) {
      await sleep(1500 * (intento + 1));
      continue;
    }
    if (!res.ok) throw new Error(`Groq error ${res.status}`);

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error('Respuesta vacía de Groq');
    return text;
  }
}

// Devuelve el bloque de contexto de la gema del proyecto activo (o '' si no hay).
function gemaContext(state) {
  const gemas = typeof GEMAS !== 'undefined' ? GEMAS : {};
  const gema = state.gema && gemas[state.gema];
  if (!gema) return '';
  return `\n\nCONTEXTO DEL PROYECTO en el que trabaja la persona. Usalo para que TODAS las acciones sean específicas a este proyecto, su producto, su usuario y sus problemas reales. No propongas nada genérico ni de otro dominio: enganchá cada acción con este contexto.
--- INICIO CONTEXTO ---
${gema.brief}
--- FIN CONTEXTO ---`;
}

// Cuántas tareas de Backlog inyectamos (Committed y Discussion/Hold van todas).
// Cap para controlar el consumo de tokens de Groq (tier gratuito, tope diario).
const MAX_BACKLOG_TASKS = 10;

// Devuelve el bloque con las tareas reales del board del proyecto (o '' si no hay).
function boardContext(state) {
  const tasks = state.boardTasks;
  if (!tasks || !tasks.length) return '';

  // Prioridad: Committed (comprometido) completa → Backlog (top 10).
  // No incluimos In progress: esas tareas ya tienen a alguien asignado.
  const committed = tasks.filter(t => t.status === 'Committed');
  const backlog = tasks.filter(t => t.status === 'Backlog');
  const backlogTop = backlog.slice(0, MAX_BACKLOG_TASKS);

  const seleccionadas = [...committed, ...backlogTop];

  const lista = seleccionadas.map(t => {
    const meta = [t.priority && `prio ${t.priority}`, t.category].filter(Boolean).join(', ');
    return `- [${t.status}] ${t.name}${meta ? ` (${meta})` : ''}`;
  }).join('\n');

  const notaRecorte = backlog.length > backlogTop.length
    ? `\n(De Backlog se muestran las primeras ${backlogTop.length} de ${backlog.length}; Committed va completa.)`
    : '';

  return `\n\nTAREAS REALES DEL BOARD del proyecto (estado actual del trabajo). ESTO MANDA: es lo que el equipo necesita priorizar. La gran mayoría de las acciones deben ANCLAR a una de estas tareas concretas (nombrala tal cual) para avanzarla, desbloquearla o dividirla en un primer paso hacible. Priorizá lo Comprometido (Committed) por sobre el Backlog. El CONTEXTO DEL PROYECTO (la gema) es SOLO APOYO: sirve para explicar por qué una tarea del board importa y cómo encararla mejor, NO para inventar trabajo nuevo fuera del board.
Regla de los 3 caminos: al menos 2 deben anclar a tareas reales del board (distintas entre sí). Como MÁXIMO 1 puede proponer algo que no está en el board (un gap de la gema), y solo si es realmente prioritario y fuerte; si no lo es, que los 3 sean del board. Nunca dupliques una tarea que ya existe acá.
--- INICIO TAREAS ---
${lista}${notaRecorte}
--- FIN TAREAS ---`;
}

const SYSTEM_CARDS = `Sos un asistente interno de destrabe para un equipo de diseño UX.
Tu objetivo es ayudar a alguien que se siente trabado, sin tareas o sin dirección.
Respondé SOLO con JSON válido, sin texto extra ni markdown adicional.
Tono: práctico, humano, un poco liviano. Español rioplatense.
No des consejos genéricos. No pidas proyecto primero.
Siempre generá acciones concretas y accionables.
Si te dan CONTEXTO DEL PROYECTO, anclá cada acción a ese producto, usuario y problemas concretos; que se note que conocés el proyecto.
REGLA DE TAMAÑOS: cada acción lleva un "tamano" en vez de un tiempo exacto: S, M, L o XL. NUNCA generes algo de menos de 60 minutos — no existen acciones de 15 o 30 minutos, ese piso quedó chico y no aporta.
- S = 60-90 minutos. Es el tamaño MÁS CHICO posible, no hay nada más pequeño que esto.
- M = medio día (2-4 horas).
- L = un día completo de trabajo enfocado.
- XL = más de un día. Cuando una acción da XL, NO la presentes como una sola tarea gigante: convertila en una ÉPICA. En ese caso, además de "primerPaso" (que debe describir el arranque general), completá el array "miniTareas" con 3 a 5 mini-tareas concretas y secuenciales (cada una del tamaño de una S o M) que en conjunto completan la épica. Para S, M y L, "miniTareas" va como array vacío [].

REGLA DE ENTREGABLE: el campo "outputEsperado" tiene que ser un entregable concreto que ya quedó hecho (un mensaje enviado, un comentario dejado, un borrador escrito, una definición anotada, una pregunta mandada) — NUNCA puede ser "una lista de tareas", "un resumen/plan de priorización" ni nada que describa solo mirar/ordenar/revisar/explorar. Antes de responder, revisá cada una de las 3: si el "outputEsperado" empieza con "una lista de", "un resumen de", "un plan de" o similar, o si el "primerPaso" es "abrir el board y ordenar/revisar/explorar...", DESCARTALA y generá otra acción distinta que sí termine en algo hecho.
Ejemplo de acción MALA (no generar esto, en ningún tipo): título "Priorizar/revisar tareas del board", primerPaso "abrir el board y ordenar/leer las tareas", output "una lista de tareas priorizadas".
Ejemplo de acción BUENA: título "Mandar un mensaje pidiendo prioridad", primerPaso "escribirle a tu líder preguntando cuál de las 3 tareas del board es más urgente ahora", output "un mensaje enviado y una respuesta esperada para decidir con criterio".
El equipo tiene una app para generar usuarios sintéticos: https://synthetic.tuggsy.com/ . Si —y solo si— una acción se beneficiaría de entender mejor al usuario (discovery, research, definir o validar una persona), sugerí generar uno ahí e incluí el link tal cual en el primer paso. No lo fuerces en acciones que no lo necesitan.
Si te dan TAREAS REALES DEL BOARD, ese board MANDA: es lo que hay que priorizar. Al menos 2 de los 3 caminos deben anclar a tareas reales del board (nombrándolas, distintas entre sí), para avanzarlas, desbloquearlas o dar un primer paso hacible. Como máximo 1 camino puede ser un gap de la gema, y solo si es realmente prioritario; si no, que los 3 sean del board. La gema es apoyo (por qué importa y cómo encarar), no fuente de trabajo nuevo. No inventes tareas que ya están en el board.

IMPORTANTE: Todas las acciones deben ser propias del trabajo de UX cuando tenga sentido. Ejemplos de acciones UX válidas: mapear un flujo de usuario, revisar research existente, hacer un benchmark de competidores, armar un documento de discovery, escribir guía de entrevista, priorizar hallazgos, definir criterios de éxito para una feature, hacer un audit de usabilidad, explorar patrones de diseño, sistematizar feedback de usuarios, preparar una propuesta de diseño, armar mapa de empatía, generar prototipos rápidos en papel, etc. Si el contexto no da pistas de área específica, elegí la acción UX más útil para la situación.`;

async function generateCards(state) {
  const SITUACION_LABELS = {
    sin_asignar: 'No tengo nada asignado',
    no_se_cual: 'Tengo cosas, pero no sé cuál agarrar',
    esperando: 'Estoy esperando a alguien',
    idea_suelta: 'Tengo una idea suelta',
    aportar_valor: 'Quiero aportar valor, pero no sé desde dónde',
    poca_energia: 'Estoy con poca energía',
    trabado: 'No sé, estoy trabado'
  };
  const OUTPUT_LABELS = {
    nota: 'una nota', mensaje: 'un mensaje de Slack', checklist: 'una checklist',
    tarea: 'una tarea', propuesta: 'una propuesta',
    preguntas: 'preguntas para destrabar', sorpresa: 'lo que mejor le quede al caso'
  };

  const tieneTexto = state.textoLibre && state.textoLibre.trim().length > 2;
  const contextoProyecto = gemaContext(state) + boardContext(state);

  const prompt = `${contextoProyecto}${contextoProyecto ? '\n\n' : ''}${tieneTexto ? `La persona describió su situación con estas palabras exactas:
"${state.textoLibre.trim()}"

Esto es lo más importante. Las recomendaciones deben ser ESPECÍFICAS a lo que escribió arriba, no genéricas.
` : ''}La persona también seleccionó:
- Situación: ${SITUACION_LABELS[state.situacion] || state.situacion}
- Detalle: ${state.detalle}
- Quiere producir: ${OUTPUT_LABELS[state.outputType] || state.outputType}

${tieneTexto ? 'Usá las palabras exactas de la persona para generar caminos concretos y relevantes a SU caso específico.' : 'Detectá el tipo de bloqueo.'} Generá exactamente 3 caminos de acción distintos.

Respondé con este JSON exacto:
{
  "diagnostico": "1-2 frases sobre qué tipo de bloqueo es, tono rioplatense, empezando con 'Parece...' o similar",
  "bloqueo": "tipo principal de bloqueo en una o dos palabras",
  "cards": [
    {
      "titulo": "título concreto de la acción",
      "tipo": "Acción rápida",
      "bloqueo": "qué bloqueo específico resuelve",
      "porque": "por qué esta acción sirve para este caso puntual",
      "tamano": "S, M, L o XL — nunca menos de S",
      "primerPaso": "acción concreta y específica para arrancar ahora mismo (si tamano es XL, describí el arranque general de la épica)",
      "miniTareas": ["solo si tamano es XL: 3 a 5 mini-tareas concretas y secuenciales; si no, array vacío []"],
      "outputEsperado": "qué queda al terminar"
    },
    {
      "titulo": "...",
      "tipo": "Útil para el equipo",
      "bloqueo": "...",
      "porque": "...",
      "tamano": "...",
      "primerPaso": "...",
      "miniTareas": [],
      "outputEsperado": "..."
    },
    {
      "titulo": "...",
      "tipo": "Estratégica",
      "bloqueo": "...",
      "porque": "...",
      "tamano": "...",
      "primerPaso": "...",
      "miniTareas": [],
      "outputEsperado": "..."
    }
  ]
}`;

  const raw = await groqRequest(SYSTEM_CARDS, prompt, 1000);
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Respuesta de IA inválida');
  return JSON.parse(match[0]);
}

const SYSTEM_OUTPUT = `Sos un asistente interno de destrabe para un equipo de diseño UX.
Generá un artefacto de trabajo práctico, listo para copiar y usar.
Español rioplatense. Sin consejos genéricos. Solo el artefacto, sin explicaciones extra ni encabezados que digan "Aquí está tu...".
- Si es mensaje de Slack: natural, directo, listo para enviar. Sin formato markdown.
- Si es checklist: ítems accionables con guión y checkbox tipo "- [ ] ítem"
- Si es tarea: título, descripción breve, criterios de aceptación y primer paso
- Si es propuesta: problema / propuesta / por qué importa / próximo paso
- Si son preguntas: preguntas cortas y precisas para destrabar, numeradas
- Si es nota: estructurada, con secciones si tiene sentido, escaneable
- Si es sorpresa: elegí el formato más útil para el caso
Si la acción trata de entender, definir o validar al usuario, mencioná que el equipo puede generar un usuario sintético en https://synthetic.tuggsy.com/ e incluí el link tal cual.
Si te dan MINI-TAREAS DE LA ÉPICA, estructurá el output como una checklist con esas mini-tareas como ítems (formato "- [ ] ítem"), sin importar el formato pedido — salvo que pidan mensaje de Slack, en cuyo caso mencionalas como una lista dentro del mensaje.`;

async function generateOutput(card, outputType, state) {
  const OUTPUT_LABELS = {
    nota: 'Nota', mensaje: 'Mensaje de Slack', checklist: 'Checklist',
    tarea: 'Tarea', propuesta: 'Propuesta',
    preguntas: 'Preguntas para destrabar', sorpresa: 'el formato más útil'
  };

  // El output redacta un artefacto para un camino YA elegido: alcanza con la gema
  // de apoyo. No inyectamos las tareas del board (el título ya trae la tarea) para
  // mantener el request liviano y evitar el rate limit de Groq.
  const contextoProyecto = gemaContext(state);

  const esEpica = card.tamano === 'XL' && Array.isArray(card.miniTareas) && card.miniTareas.length > 0;
  const miniTareasBlock = esEpica
    ? `\n\nMINI-TAREAS DE LA ÉPICA:\n${card.miniTareas.map(t => `- ${t}`).join('\n')}`
    : '';

  const prompt = `${contextoProyecto}${contextoProyecto ? '\n\n' : ''}La persona eligió esta acción:
Título: ${card.titulo}
Tipo: ${card.tipo}
Por qué sirve: ${card.porque}
Primer paso: ${card.primerPaso}
Output esperado: ${card.outputEsperado}${miniTareasBlock}

Situación base: ${state.situacion} → ${state.detalle}
${state.textoLibre ? `Contexto adicional: ${state.textoLibre}` : ''}

Generá el output final como: ${OUTPUT_LABELS[outputType] || outputType}
${contextoProyecto ? 'Aterrizá el output en el proyecto: usá su producto, usuario y problemas concretos. Nada genérico.\n' : ''}Tiene que ser copiable y listo para usar directamente.`;

  return groqRequest(SYSTEM_OUTPUT, prompt, 700);
}

async function refineCard(card, instruction, state, contextoLibre) {
  const INSTRUCCIONES = {
    chica:       `Generá una versión más chica de esta acción, tamaño S (60-90 minutos) — no hay nada más chico que eso, nunca bajes de ahí. Tiene que seguir teniendo un entregable real y concreto (un mensaje, una definición, un borrador puntual), nunca "revisar/ordenar/mirar algo" ni hacer una lista.`,
    estrategica: `Generá una versión más estratégica y de mayor impacto de esta acción. Puede subir de tamaño (L o incluso XL). Si queda XL, convertila en épica: completá "miniTareas" con 3 a 5 mini-tareas concretas y secuenciales.`,
    otra:        `Generá una acción completamente diferente del mismo tipo (${card.tipo}) para el mismo contexto. Si hay tareas del board, anclá a una tarea DISTINTA de las ya usadas. No repitas el título ni el primer paso anterior.`
  };

  const tieneTexto = state.textoLibre && state.textoLibre.trim().length > 2;
  const contextoProyecto = gemaContext(state) + boardContext(state);

  // Otros caminos ya visibles: la nueva acción NO debe repetir ninguno.
  const otrosCaminos = (state.aiResult?.cards || [])
    .filter(c => c && c !== card)
    .map(c => `- ${c.titulo}`)
    .join('\n');
  const bloqueEvitar = otrosCaminos
    ? `\n\nEstos caminos YA están en pantalla; NO propongas ninguno igual ni parecido (ni mismo título, ni misma tarea del board, ni mismo primer paso):\n${otrosCaminos}`
    : '';

  // Contexto libre que el usuario escribió en el modal de "Otra" (tercer click).
  // Se interpreta igual que el texto libre del paso 1: es lo más importante.
  const tieneContextoLibre = contextoLibre && contextoLibre.trim().length > 2;
  const bloqueContextoLibre = tieneContextoLibre
    ? `\n\nLa persona escribió esto sobre qué le gustaría en este nuevo camino:\n"${contextoLibre.trim()}"\n\nEsto es lo más importante. Usá estas palabras exactas para generar una acción específica a lo que pidió, no genérica.`
    : '';

  const prompt = `${contextoProyecto}${contextoProyecto ? '\n\n' : ''}${tieneTexto ? `Situación descrita por la persona: "${state.textoLibre.trim()}"` : `Situación: ${state.situacion} → ${state.detalle}`}

Acción actual a modificar:
- Título: ${card.titulo}
- Tipo: ${card.tipo}
- Por qué: ${card.porque}
- Primer paso: ${card.primerPaso}
${bloqueEvitar}${bloqueContextoLibre}

Instrucción: ${INSTRUCCIONES[instruction]}

Respondé SOLO con este JSON:
{
  "titulo": "título concreto de la acción",
  "tipo": "${card.tipo}",
  "bloqueo": "qué bloqueo resuelve",
  "porque": "por qué sirve para este caso",
  "tamano": "S, M, L o XL — nunca menos de S",
  "primerPaso": "acción concreta para arrancar ahora (si tamano es XL, describí el arranque general de la épica)",
  "miniTareas": ["solo si tamano es XL: 3 a 5 mini-tareas concretas y secuenciales; si no, array vacío []"],
  "outputEsperado": "qué queda al terminar"
}`;

  const raw = await groqRequest(SYSTEM_CARDS, prompt, 500);
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Respuesta de IA inválida');
  const parsed = JSON.parse(match[0]);
  parsed.tipo = card.tipo;
  return parsed;
}

async function refineOutput(currentOutput, instruction) {
  const system = `Sos un asistente interno. Modificá el artefacto según la instrucción.
Español rioplatense. Solo devolvé el artefacto modificado, sin explicaciones.`;

  const prompt = `Artefacto actual:
${currentOutput}

Instrucción: ${instruction}

Devolvé solo el artefacto modificado.`;

  return groqRequest(system, prompt, 700);
}
