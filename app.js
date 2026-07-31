// ─── Datos del flujo ────────────────────────────────────
const SITUACIONES = [
  { id: 'sin_asignar',   label: 'No tengo nada asignado' },
  { id: 'no_se_cual',    label: 'Tengo cosas, pero no sé cuál agarrar' },
  { id: 'idea_suelta',   label: 'Tengo una idea suelta' },
  { id: 'aportar_valor', label: 'Quiero aportar valor, pero no sé desde dónde' },
  { id: 'poca_energia',  label: 'Estoy con poca energía' },
  { id: 'trabado',       label: 'No sé, estoy trabado' }
];

// Cada opción puede ser un string simple, o { label, desc } cuando conviene
// aclarar a qué se refiere. "tieneTexto: true" agrega un textarea (ligado a
// state.textoLibre) además de las opciones, y mantiene el botón "Continuar"
// en vez de auto-avanzar (porque hay un campo de texto en la misma pantalla).
const SECONDARY = {
  sin_asignar:   { pregunta: '¿Qué tipo de cosa te serviría hacer?', opciones: ['Algo útil para el equipo', 'Algo para mejorar calidad', 'Algo exploratorio', 'Algo estratégico', 'Sorprendeme'] },
  no_se_cual:    { pregunta: '¿Qué te cuesta decidir?', opciones: ['No sé qué tiene más impacto', 'No sé qué es más urgente', 'No sé qué depende de otros', 'Todo parece medio chico', 'Todo parece demasiado grande', 'No tengo criterio claro'] },
  idea_suelta:   {
    pregunta: '¿Qué forma tiene esa idea?',
    opciones: ['Es un problema que vi', 'Es una mejora posible', 'Es una duda', 'Es algo que se repite', 'Es una oportunidad', 'No sé cómo clasificarla'],
    tieneTexto: true
  },
  aportar_valor: {
    pregunta: '¿Qué tipo de valor querés generar?',
    opciones: [
      { label: 'Claridad',    desc: 'Ayudás a que algo confuso se entienda mejor' },
      { label: 'Evidencia',   desc: 'Sumás datos o pruebas que respaldan una decisión' },
      { label: 'Calidad',     desc: 'Mejorás qué tan bien está hecho algo' },
      { label: 'Velocidad',   desc: 'Ayudás a que algo se resuelva o entregue más rápido' },
      { label: 'Alineación',  desc: 'Ayudás a que el equipo esté de acuerdo en algo' },
      { label: 'Aprendizaje', desc: 'Generás conocimiento nuevo para el equipo' }
    ]
  },
  poca_energia:  { pregunta: '¿Qué nivel de esfuerzo te da?', opciones: ['Tamaño S (60-90 min)', 'Tamaño M (medio día)', 'Algo mecánico', 'Algo liviano pero útil', 'Algo sin mucha decisión', 'Solo ordenar algo'] },
  trabado:       { pregunta: '¿Qué frase se parece más a lo que te pasa?', opciones: ['No sé por dónde empezar', 'No sé qué importa', 'Estoy esperando algo', 'Tengo muchas cosas mezcladas', 'Tengo una idea pero no sé qué hacer con ella', 'No tengo energía', 'Ninguna, sorprendeme'] }
};

const BADGE_CLASS = {
  'Acción rápida':      'rapida',
  'Útil para el equipo':'equipo',
  'Estratégica':        'estrategica'
};

// Tamaños de esfuerzo (reemplazan el tiempo exacto). XL implica épica con mini-tareas.
const SIZE_INFO = {
  S:  { hint: '60-90 min' },
  M:  { hint: 'Medio día' },
  L:  { hint: '1 día' },
  XL: { hint: 'Épica — varios días' }
};

const MICRO_ICON = {
  chica:       `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5V1h4M9 1h4v4M13 9v4H9M5 13H1V9"/></svg>`,
  estrategica: `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="1,11 5,6 8,8 13,2"/><polyline points="10,2 13,2 13,5"/></svg>`,
  otra:        `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4h8"/><path d="M7 2l3 2-3 2"/><path d="M1 10h8"/><path d="M7 8l3 2-3 2"/></svg>`
};

const STEPS = [
  { n: 1, title: '¿Qué te pasa?',  hint: 'Tu situación' },
  { n: 2, title: 'El detalle',     hint: 'Acotamos un poco' },
  { n: 3, title: 'Los caminos',    hint: '3 propuestas' },
  { n: 4, title: 'Tu acción',      hint: 'Listo para usar' }
];

// ─── Estado ─────────────────────────────────────────────
let state = freshState();

function freshState() {
  return {
    step: 1,
    gema: null,
    boardTasks: null,
    situacion: null,
    textoLibre: '',
    detalle: null,
    // La IA elige el mejor formato para cada caso; el usuario puede cambiarlo
    // después desde los chips de "Ajustar" en la pantalla final.
    outputType: 'sorpresa',
    aiResult: null,
    cardSeleccionada: null,
    outputFinal: null,
    loadingCards: new Set(),
    // Cuántas veces se tocó "Otra" por posición de card (0, 1, 2). Al llegar a
    // 3 se abre el modal de contexto libre en vez de regenerar directo, y se
    // resetea para volver a empezar el ciclo (2 directas + 1 con modal).
    otraCount: {},
    // { index } cuando el modal de "Otra" está abierto; null si está cerrado.
    otraModal: null
  };
}

// ─── DOM refs ────────────────────────────────────────────
const $main      = document.getElementById('main');
const $footer    = document.getElementById('footer');
const $sidebar   = document.getElementById('sidebar');
const $modalRoot = document.getElementById('modalRoot');

// ─── Helpers ─────────────────────────────────────────────
function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderMarkdown(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^# (.+)$/gm, '<h2 class="md-h2">$1</h2>')
    .replace(/^## (.+)$/gm, '<h3 class="md-h3">$1</h3>')
    .replace(/^- \[ \] (.+)$/gm, '<label class="md-check"><input type="checkbox" disabled> <span>$1</span></label>')
    .replace(/^- \[x\] (.+)$/gim, '<label class="md-check checked"><input type="checkbox" checked disabled> <span>$1</span></label>')
    .replace(/^- (.+)$/gm, '<span class="md-li">· $1</span>')
    .replace(/^\d+\. (.+)$/gm, '<span class="md-li md-li-num">$1</span>')
    .replace(/\n\n/g, '<div class="md-gap"></div>')
    .replace(/\n/g, '<br>');
}

// Valor seleccionado en cada paso, para mostrar bajo el título en el sidebar
function stepValue(n) {
  switch (n) {
    case 1: { const s = SITUACIONES.find(x => x.id === state.situacion); return s ? s.label : ''; }
    case 2: return state.detalle || '';
    case 3: return state.aiResult ? '3 caminos listos' : '';
    case 4: return state.cardSeleccionada ? state.cardSeleccionada.titulo : '';
    default: return '';
  }
}

// ¿Se puede saltar a este paso? (requiere que lo previo esté completo)
function stepReachable(n) {
  switch (n) {
    case 1: return true;
    case 2: return !!state.situacion;
    case 3: return !!state.detalle;
    case 4: return !!state.cardSeleccionada;
    default: return false;
  }
}

async function goToStep(n) {
  if (n === state.step || !stepReachable(n)) return;
  state.step = n;
  render();
  if (n === 3 && !state.aiResult) await loadCards();
  if (n === 4 && !state.outputFinal) await loadOutput();
}

function renderSidebar() {
  $sidebar.innerHTML = `
    <div class="sidebar-brand">
      <span class="logo">TaskRadar</span>
      <span class="sidebar-tagline">No tengo tareas</span>
    </div>
    <nav class="sidebar-nav">
      ${STEPS.map(s => {
        const reachable = stepReachable(s.n);
        const isActive  = s.n === state.step;
        const isDone     = s.n < state.step && reachable;
        const val        = stepValue(s.n);
        const cls = ['nav-step',
          isActive ? 'active' : '',
          isDone ? 'done' : '',
          !reachable ? 'locked' : ''
        ].filter(Boolean).join(' ');
        return `
          <button class="${cls}" data-step="${s.n}" ${!reachable ? 'disabled' : ''}>
            <span class="nav-marker">${isDone ? '✓' : s.n}</span>
            <span class="nav-text">
              <span class="nav-title">${esc(s.title)}</span>
              <span class="nav-sub">${esc(val || s.hint)}</span>
            </span>
          </button>`;
      }).join('')}
    </nav>
    <button class="sidebar-reset" id="btnSidebarReset">↺ Empezar de nuevo</button>`;

  $sidebar.querySelectorAll('.nav-step').forEach(btn => {
    btn.addEventListener('click', () => goToStep(parseInt(btn.dataset.step)));
  });
  document.getElementById('btnSidebarReset').addEventListener('click', () => {
    state = freshState();
    render();
  });
}

// ─── Render principal ────────────────────────────────────
function render() {
  renderSidebar();
  switch (state.step) {
    case 1: renderStep1(); break;
    case 2: renderStep2(); break;
    case 3: renderStep3(); break; // Los caminos
    case 4: renderStep4(); break; // Tu acción
  }
  renderOtraModal();
}

// ─── Modal de contexto libre para "Otra" ─────────────────
function renderOtraModal() {
  if (!state.otraModal) { $modalRoot.innerHTML = ''; return; }

  $modalRoot.innerHTML = `
    <div class="modal-overlay" id="otraModalOverlay">
      <div class="modal-box">
        <div class="modal-title">Contame qué buscás</div>
        <div class="modal-subtitle">Ya generamos un par de variantes. Decime en una frase qué te gustaría que tenga este camino y genero uno a partir de eso.</div>
        <textarea id="otraModalInput" placeholder="Ej: algo que involucre hablar con usuarios reales" rows="3"></textarea>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="otraModalCancelar">Cancelar</button>
          <button class="btn btn-primary" id="otraModalGenerar">Generar camino</button>
        </div>
      </div>
    </div>`;

  const $overlay   = document.getElementById('otraModalOverlay');
  const $input     = document.getElementById('otraModalInput');
  const $cancelar  = document.getElementById('otraModalCancelar');
  const $generar   = document.getElementById('otraModalGenerar');

  $input.focus();

  const cerrar = () => { state.otraModal = null; renderOtraModal(); };

  $overlay.addEventListener('click', e => { if (e.target === $overlay) cerrar(); });
  $cancelar.addEventListener('click', cerrar);

  $generar.addEventListener('click', async () => {
    const { index } = state.otraModal;
    const texto = $input.value.trim();
    state.otraModal = null;
    state.loadingCards.add(index);
    renderStep3();
    renderOtraModal();
    try {
      const cards = state.aiResult.cards;
      const newCard = await refineCard(cards[index], 'otra', state, texto);
      state.aiResult.cards[index] = newCard;
    } catch {
      // se mantiene la card original si falla
    }
    state.loadingCards.delete(index);
    renderStep3();
  });
}

// ─── Paso 1: ¿Qué te está pasando? ──────────────────────
function renderStep1() {
  const gemas = typeof GEMAS !== 'undefined' ? GEMAS : {};
  const gemaOptions = Object.values(gemas);

  $main.innerHTML = `
    <div class="step-header">
      <div class="step-title">¿Qué te está pasando realmente?</div>
      <div class="step-subtitle">Te ayudo a encontrar algo útil para hacer ahora.</div>
    </div>
    ${gemaOptions.length ? `
    <div class="proyecto-selector">
      <label class="proyecto-label" for="gemaSelect">¿En qué proyecto estás trabajando?</label>
      <select id="gemaSelect" class="proyecto-select">
        <option value="">Sin proyecto (genérico)</option>
        ${gemaOptions.map(g => `<option value="${esc(g.id)}" ${state.gema === g.id ? 'selected' : ''}>${esc(g.nombre)}</option>`).join('')}
      </select>
      <span class="proyecto-hint">Si elegís uno, las propuestas se orientan a ese proyecto.</span>
    </div>` : ''}
    <div class="option-list">
      ${SITUACIONES.map(s => `
        <div class="option-card ${state.situacion === s.id ? 'selected' : ''}" data-id="${s.id}">
          ${esc(s.label)}
        </div>`).join('')}
    </div>
    <div style="margin-top:20px">
      <textarea id="textoLibre" placeholder="Contame en una frase, si querés." rows="2">${esc(state.textoLibre)}</textarea>
    </div>`;

  const puedeAvanzar = !!state.situacion || state.textoLibre.trim().length > 2;

  $footer.innerHTML = `
    <div class="footer-inner">
      <button class="btn btn-primary" id="btnNext" ${!puedeAvanzar ? 'disabled' : ''}>Continuar →</button>
    </div>`;

  $main.querySelectorAll('.option-card').forEach(el => {
    el.addEventListener('click', () => {
      if (state.situacion !== el.dataset.id) {
        state.situacion = el.dataset.id;
        state.detalle = null;
        state.aiResult = null; state.cardSeleccionada = null; state.outputFinal = null;
      }
      renderStep1();
    });
  });

  const $gemaSelect = document.getElementById('gemaSelect');
  if ($gemaSelect) {
    $gemaSelect.addEventListener('change', e => {
      state.gema = e.target.value || null;
      // El contexto de proyecto cambió: invalidamos lo generado río abajo.
      state.boardTasks = null;
      state.aiResult = null; state.cardSeleccionada = null; state.outputFinal = null;
    });
  }

  document.getElementById('textoLibre').addEventListener('input', e => {
    state.textoLibre = e.target.value;
    const canGo = !!state.situacion || state.textoLibre.trim().length > 2;
    document.getElementById('btnNext').disabled = !canGo;
  });
  document.getElementById('btnNext').addEventListener('click', () => {
    if (!state.situacion && state.textoLibre.trim().length > 2) {
      state.situacion = 'trabado';
    }
    if (state.situacion) { state.step = 2; render(); }
  });
}

// ─── Paso 2: Pregunta contextual ─────────────────────────
function renderStep2() {
  const q = SECONDARY[state.situacion];
  if (!q) { state.step = 1; render(); return; }

  const getLabel = op => typeof op === 'string' ? op : op.label;
  const getDesc  = op => typeof op === 'string' ? null : op.desc;

  $main.innerHTML = `
    <div class="step-header">
      <div class="step-title">${esc(q.pregunta)}</div>
    </div>
    <div class="option-list">
      ${q.opciones.map(op => {
        const label = getLabel(op);
        const desc = getDesc(op);
        return `
        <div class="option-card ${desc ? 'has-desc' : ''} ${state.detalle === label ? 'selected' : ''}" data-val="${esc(label)}">
          <div class="option-card-text">
            <span>${esc(label)}</span>
            ${desc ? `<span class="option-card-desc">${esc(desc)}</span>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
    ${q.tieneTexto ? `
    <div style="margin-top:20px">
      <textarea id="textoIdea" placeholder="Contame la idea con tus palabras, si querés." rows="3">${esc(state.textoLibre)}</textarea>
    </div>` : ''}`;

  const puedeAvanzar = () => !!state.detalle || state.textoLibre.trim().length > 2;

  $footer.innerHTML = q.tieneTexto ? `
    <div class="footer-inner">
      <button class="btn btn-ghost" id="btnBack">← Atrás</button>
      <button class="btn btn-primary" id="btnNext" ${!puedeAvanzar() ? 'disabled' : ''}>Continuar →</button>
    </div>` : `
    <div class="footer-inner">
      <button class="btn btn-ghost" id="btnBack">← Atrás</button>
    </div>`;

  $main.querySelectorAll('.option-card').forEach(el => {
    el.addEventListener('click', async () => {
      state.detalle = el.dataset.val;
      state.aiResult = null; state.cardSeleccionada = null; state.outputFinal = null;

      if (q.tieneTexto) {
        // Hay un campo de texto en la misma pantalla: no auto-avanza.
        renderStep2();
        return;
      }

      state.step = 3;
      render();
      await loadCards();
    });
  });

  if (q.tieneTexto) {
    document.getElementById('textoIdea').addEventListener('input', e => {
      state.textoLibre = e.target.value;
      document.getElementById('btnNext').disabled = !puedeAvanzar();
    });
    document.getElementById('btnNext').addEventListener('click', async () => {
      if (!puedeAvanzar()) return;
      state.aiResult = null; state.cardSeleccionada = null; state.outputFinal = null;
      state.step = 3;
      render();
      await loadCards();
    });
  }

  document.getElementById('btnBack').addEventListener('click', () => { state.step = 1; render(); });
}

// ─── Paso 3: Cards de IA ─────────────────────────────────
function renderStep3() {
  if (!state.aiResult) {
    $main.innerHTML = `
      <div class="loading-state">
        <div class="spinner" style="width:36px;height:36px;border-width:3px"></div>
        <div class="loading-title">Analizando tu situación...</div>
        <div class="loading-subtitle">Un segundo mientras armo los caminos.</div>
      </div>`;
    $footer.innerHTML = `<div class="footer-inner"><button class="btn btn-ghost" id="btnBack">← Atrás</button></div>`;
    document.getElementById('btnBack').addEventListener('click', () => { state.step = 2; render(); });
    return;
  }

  const { diagnostico, cards } = state.aiResult;

  function buildCardHtml(card, i) {
    const badge = BADGE_CLASS[card.tipo] || 'rapida';
    if (state.loadingCards.has(i)) {
      return `
        <div class="action-card action-card-loading">
          <div class="card-loading-inner">
            <div class="spinner"></div>
            <span>Generando...</span>
          </div>
        </div>`;
    }
    const tamano = card.tamano || 'S';
    const sizeHint = SIZE_INFO[tamano]?.hint || '';
    const esEpica = tamano === 'XL' && Array.isArray(card.miniTareas) && card.miniTareas.length > 0;

    const pasoHtml = esEpica ? `
        <div class="card-primer-paso-box card-epica-box">
          <div class="card-primer-paso-label">🗂 Épica — mini-tareas para arrancar</div>
          <ol class="card-minitareas-list">
            ${card.miniTareas.map(t => `<li>${esc(t)}</li>`).join('')}
          </ol>
        </div>` : `
        <div class="card-primer-paso-box">
          <div class="card-primer-paso-label">Primer paso concreto</div>
          <div class="card-primer-paso-text">${esc(card.primerPaso)}</div>
        </div>`;

    return `
      <div class="action-card" data-index="${i}">
        <div class="card-header-row">
          <span class="card-badge card-badge-${badge}">${esc(card.tipo)}</span>
          <span class="card-size card-size-${tamano.toLowerCase()}" title="${esc(sizeHint)}">${esc(tamano)}</span>
        </div>
        <div class="card-title">${esc(card.titulo)}</div>
        <div class="card-bloqueo">Resuelve: ${esc(card.bloqueo)}</div>
        <div class="card-porque">"${esc(card.porque)}"</div>
        ${pasoHtml}
        <div class="card-entregable">
          <span class="card-entregable-label">Entregable:</span> ${esc(card.outputEsperado)}
        </div>
        <div class="card-micro-actions">
          <button class="card-micro-btn btn-refine" data-index="${i}" data-tipo="chica" ${tamano === 'S' ? 'disabled title="Ya es lo más chico posible"' : ''}>
            <span class="micro-icon">${MICRO_ICON.chica}</span> Más chica
          </button>
          <button class="card-micro-btn btn-refine" data-index="${i}" data-tipo="estrategica" ${esEpica ? 'disabled title="Ya es una épica (XL)"' : ''}>
            <span class="micro-icon">${MICRO_ICON.estrategica}</span> Estratégica
          </button>
          <button class="card-micro-btn btn-refine" data-index="${i}" data-tipo="otra">
            <span class="micro-icon">${MICRO_ICON.otra}</span> Otra
          </button>
        </div>
        <button class="btn-elegir-camino" data-index="${i}">Elegir camino</button>
      </div>`;
  }

  $main.innerHTML = `
    <div class="step-header">
      <div class="step-title">Te propongo 3 caminos</div>
    </div>
    <div class="diagnostico-box">${esc(diagnostico)}</div>
    <div class="cards-grid" id="cardsGrid">
      ${cards.map((card, i) => buildCardHtml(card, i)).join('')}
    </div>`;

  $footer.innerHTML = `<div class="footer-inner"><button class="btn btn-ghost" id="btnBack">← Atrás</button></div>`;

  document.getElementById('btnBack').addEventListener('click', () => { state.step = 2; render(); });

  $main.querySelectorAll('.btn-elegir-camino').forEach(btn => {
    btn.addEventListener('click', async () => {
      state.cardSeleccionada = cards[parseInt(btn.dataset.index)];
      state.outputFinal = null;
      state.step = 4;
      render();
      await loadOutput();
    });
  });

  $main.querySelectorAll('.btn-refine').forEach(btn => {
    btn.addEventListener('click', async () => {
      const i = parseInt(btn.dataset.index);
      const tipo = btn.dataset.tipo;

      if (tipo === 'otra') {
        state.otraCount[i] = (state.otraCount[i] || 0) + 1;
        if (state.otraCount[i] >= 3) {
          state.otraCount[i] = 0; // se resetea: los próximos 2 clicks vuelven a ser directos
          state.otraModal = { index: i };
          renderOtraModal();
          return;
        }
      }

      state.loadingCards.add(i);
      document.getElementById('cardsGrid').innerHTML = cards.map((c, idx) => buildCardHtml(c, idx)).join('');
      try {
        const newCard = await refineCard(cards[i], tipo, state);
        state.aiResult.cards[i] = newCard;
      } catch {
        // keep original on error
      }
      state.loadingCards.delete(i);
      renderStep3();
    });
  });
}

// ─── Paso 4: Output final ────────────────────────────────
function renderStep4() {
  const card = state.cardSeleccionada;
  const badge = BADGE_CLASS[card?.tipo] || 'rapida';

  $main.innerHTML = `
    <div class="step-header">
      <div class="step-title">Tu próxima acción</div>
    </div>
    <div class="chosen-card-ref">
      <span class="card-badge card-badge-${badge}">${esc(card?.tipo || '')}</span>
      <span class="chosen-card-name">${esc(card?.titulo || '')}</span>
    </div>
    <div class="output-box" id="outputBox">
      ${state.outputFinal
        ? `<div class="output-text">${esc(state.outputFinal)}</div>`
        : `<div class="ai-loading"><div class="spinner"></div> Generando...</div>`}
    </div>
    ${state.outputFinal ? `
      <div class="refine-bar">
        <div class="refine-bar-actions">
          <span class="refine-bar-label">Ajustar</span>
          <button class="refine-chip" data-refine="Hacelo más corto, mantené lo esencial">Más corto</button>
          <button class="refine-chip" data-refine="Hacelo más informal y directo, tono rioplatense">Más informal</button>
          <button class="refine-chip" data-refine="Hacelo más claro y estructurado">Más claro</button>
          <span class="refine-bar-divider"></span>
          <span class="refine-bar-label">Convertir a</span>
          <button class="refine-chip" data-refine="Convertilo en una checklist con ítems accionables usando formato '- [ ] ítem'">Checklist</button>
          <button class="refine-chip" data-refine="Convertilo en una tarea con título, descripción breve y primer paso">Tarea</button>
        </div>
        <button class="refine-regen" id="btnRegenerar">↺ Regenerar</button>
      </div>` : ''}`;

  $footer.innerHTML = `
    <div class="footer-inner">
      <button class="btn btn-ghost" id="btnVolver">← Volver a caminos</button>
      ${state.outputFinal ? `<button class="btn btn-primary" id="btnCopiar">Copiar</button>` : ''}
      <button class="btn btn-ghost" id="btnReset">Empezar de nuevo</button>
    </div>`;

  document.getElementById('btnVolver').addEventListener('click', () => { state.step = 3; render(); });
  document.getElementById('btnReset').addEventListener('click', () => { state = freshState(); render(); });

  if (state.outputFinal) {
    document.getElementById('btnCopiar').addEventListener('click', () => {
      navigator.clipboard.writeText(state.outputFinal).then(() => {
        const btn = document.getElementById('btnCopiar');
        const orig = btn.textContent;
        btn.textContent = '¡Copiado!';
        setTimeout(() => { btn.textContent = orig; }, 2000);
      });
    });

    $main.querySelectorAll('[data-refine]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const instruction = btn.dataset.refine;
        const prev = state.outputFinal;
        state.outputFinal = null;
        renderStep4();
        try {
          state.outputFinal = await refineOutput(prev, instruction);
        } catch {
          state.outputFinal = prev;
        }
        renderStep4();
      });
    });

    document.getElementById('btnRegenerar')?.addEventListener('click', async () => {
      state.outputFinal = null;
      renderStep4();
      await loadOutput();
    });
  }
}

// ─── Loaders IA ──────────────────────────────────────────
async function loadCards() {
  // Set nuevo de 3 caminos: reiniciamos el ciclo de clicks de "Otra".
  state.otraCount = {};
  state.otraModal = null;

  // Si hay proyecto con board, traemos sus tareas reales antes de generar.
  // Si Notion falla, seguimos solo con la gema (fallback silencioso).
  const gemas = typeof GEMAS !== 'undefined' ? GEMAS : {};
  const gema = state.gema && gemas[state.gema];
  if (gema && gema.boardProject && !state.boardTasks) {
    try {
      state.boardTasks = await getProjectTasks(gema.boardProject, ['Committed', 'Backlog']);
    } catch (e) {
      state.boardTasks = null;
    }
  }

  try {
    state.aiResult = await generateCards(state);
  } catch (e) {
    state.aiResult = {
      diagnostico: 'No pudimos conectar con la IA. Verificá tu conexión e intentá de nuevo.',
      bloqueo: 'desconocido',
      cards: [
        { titulo: 'Error de conexión', tipo: 'Acción rápida',       bloqueo: '-', porque: 'Revisá la conexión', tamano: 'S', miniTareas: [], primerPaso: 'Recargá la página e intentá de nuevo', outputEsperado: '-' },
        { titulo: 'Error de conexión', tipo: 'Útil para el equipo', bloqueo: '-', porque: '-',                  tamano: 'S', miniTareas: [], primerPaso: '-',                                     outputEsperado: '-' },
        { titulo: 'Error de conexión', tipo: 'Estratégica',         bloqueo: '-', porque: '-',                  tamano: 'S', miniTareas: [], primerPaso: '-',                                     outputEsperado: '-' }
      ]
    };
  }
  render();
}

async function loadOutput() {
  try {
    state.outputFinal = await generateOutput(state.cardSeleccionada, state.outputType, state);
  } catch {
    state.outputFinal = 'No pudimos generar el output. Verificá tu conexión e intentá de nuevo.';
  }
  renderStep4();
}

// ─── Init ────────────────────────────────────────────────
render();
