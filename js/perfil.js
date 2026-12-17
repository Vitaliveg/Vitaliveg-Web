/* =========================================================
   VitaliVeg · Mi perfil (método de Wendy Wood)
   Registro → cuestionario de contexto (4 pasos, se pueden saltar) → panel con
   Plantilla 1 (matriz del entorno, fija y editable) y Plantilla 2 (habit tracker × 7 días).
   Todo se guarda en localStorage, solo en este navegador.
   ========================================================= */
(function () {
  'use strict';
  /* ---------- Cuenta (SIMULACIÓN del acceso con Google) ----------
     Versión de prueba: "Entrar con Google" no se conecta con Google ni pide contraseña.
     Cada cuenta simulada guarda su perfil aparte en este navegador ('vv-perfil-v3@correo'),
     así se puede probar cómo sería entrar con la misma cuenta y encontrar los mismos datos.
     Para la versión real: reemplazar leerNube/guardarNube por Google Identity Services +
     Google Drive (carpeta oculta appDataFolder, permiso drive.appdata) y CUENTA.entrar por el
     acceso real. El resto del perfil no necesita cambios. */
  var CLAVE_LOCAL = 'vv-perfil-v3', CLAVE_SESION = 'vv-cuenta-sim', CLAVE_CUENTAS = 'vv-cuentas-sim';
  function leerJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var sesion = leerJSON(CLAVE_SESION);
  var CLAVE, CLAVE_BORRADOR;
  function fijarClaves() {
    CLAVE = sesion && sesion.correo ? CLAVE_LOCAL + '@' + sesion.correo : CLAVE_LOCAL;
    CLAVE_BORRADOR = sesion && sesion.correo ? 'vv-perfil-borrador@' + sesion.correo : 'vv-perfil-borrador';
  }
  fijarClaves();
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var VV = window.VV || {};
  VV.abrir = VV.abrir || function (d) { d.showModal(); };
  VV.cerrar = VV.cerrar || function (d) { d.close(); };
  VV.aviso = VV.aviso || function (t) { window.alert(t); };
  VV.confirmar = VV.confirmar || function (o) { return Promise.resolve(window.confirm((o.titulo || '') + ' ' + (o.texto || ''))); };

  /* ---------- Preguntas del cuestionario (editables) ---------- */
  var PASOS = [
    { titulo: 'Contexto y carga diaria', nota: 'Puedes saltar cualquier pregunta y cambiar tus respuestas cuando quieras desde “Mi contexto”.', preguntas: [
      { id: 'cocina', tipo: 'una', txt: '¿Quién cocina y hace las compras en casa?', ayuda: 'Elige una', op: ['Solo yo', 'Compartido', 'Compro comida hecha'] },
      { id: 'tiempo', tipo: 'una', txt: 'Tiempo real para cocinar en días laborales', ayuda: 'Elige una', op: ['– 15 min', '15 a 30 min', '+ 30 min', 'Cocino por lotes el fin de semana (meal prep)'] },
      { id: 'energia', tipo: 'escala', txt: 'Nivel de energía y carga mental actual', ayuda: 'De 1 a 5', min: 'Muy agotada', max: 'Con energía para probar cosas nuevas' },
      { id: 'acceso', tipo: 'una', txt: 'Presupuesto y acceso', ayuda: '¿Tienes fácil acceso a tiendas con variedad de alimentos vegetales (legumbres, tofu, bebidas fortificadas, suplementos) y un presupuesto holgado para ello?', op: ['Sí', 'Moderado', 'Busco opciones económicas y de supermercado tradicional'] }
    ]},
    { titulo: 'Relación emocional y barreras', preguntas: [
      { id: 'relacion', tipo: 'varias', txt: '¿Cómo describirías tu relación actual con tu alimentación?', ayuda: 'Puedes elegir varias', op: ['La disfruto y me siento bien', 'Me genera ansiedad saber si me faltan nutrientes', 'Me abruma cocinar o planificar', 'Siento culpa cuando no como “perfecto”'] },
      { id: 'obstaculo', tipo: 'varias', max: 2, txt: 'Tu mayor obstáculo hoy', ayuda: 'Elige máximo 2', op: ['Falta de tiempo', 'Falta de ideas de menú', 'Cansancio físico o mental', 'Entorno familiar o social poco compatible', 'Costo de los alimentos'] }
    ]},
    { titulo: 'Mapa nutricional y clínico', preguntas: [
      { id: 'tiempoVeg', tipo: 'una', txt: 'Tiempo llevando alimentación 100% vegetal', ayuda: 'Elige una', op: ['Menos de 6 meses', '6 meses a 2 años', 'Más de 2 años', 'Estoy en transición'] },
      { id: 'suplementos', tipo: 'varias', exclusiva: 'Ninguno', txt: 'Suplementación actual: ¿qué tomas hoy?', ayuda: 'Puedes elegir varias', op: ['Vitamina B12', 'Vitamina D', 'Hierro', 'Omega-3', 'Ninguno'] },
      { id: 'salud', tipo: 'varias', exclusiva: 'Ninguno', txt: 'Salud menstrual y síntomas cotidianos', ayuda: 'Puedes elegir varias', op: ['Ciclos irregulares', 'Sangrado abundante', 'Fatiga constante', 'Caída de cabello', 'Problemas digestivos o hinchazón', 'Ninguno', 'Otro'] },
      { id: 'examenes', tipo: 'una', txt: 'Últimos exámenes de sangre', ayuda: 'Elige una', op: ['Hace menos de 6 meses', 'Entre 6 meses y 1 año', 'Hace más de 1 año', 'Nunca'] },
      { id: 'condicion', tipo: 'texto', txt: '¿Alguna enfermedad o condición que tener en cuenta?', ayuda: 'Respuesta libre', ph: 'Ej: Hipotiroidismo, anemia, embarazo planificado…' }
    ]},
    { titulo: 'Objetivo accionable', preguntas: [
      { id: 'exito', tipo: 'texto', txt: '¿Qué sería un “éxito” para ti en las próximas 4 semanas?', ayuda: 'Elige 1 prioridad principal, pequeña y realista, y descríbela', ph: 'Ej: Tomar mi B12 todos los días y cocinar legumbres 3 veces por semana.' }
    ]}
  ];
  // Respuestas guardadas con los textos anteriores de las opciones
  var OPCION_ANTES = { 'Menos de 15 min': '– 15 min', 'Más de 30 min': '+ 30 min', 'Nunca me he hecho un chequeo enfocado en esto': 'Nunca' };
  function migrarContexto() {
    if (!E.contexto) return;
    Object.keys(E.contexto).forEach(function (k) {
      var v = E.contexto[k];
      if (typeof v === 'string' && OPCION_ANTES[v]) E.contexto[k] = OPCION_ANTES[v];
    });
  }

  /* ---------- Plantilla 1 · Matriz de arquitectura del entorno (Wood) ---------- */
  var PILARES = [
    { id: 'visibilidad', nombre: 'Visibilidad y acceso', bueno: 'Dejar 2 botellas de agua llenas en el escritorio y fruta lavada al frente en el refrigerador.', malo: 'Guardar snacks/galletas en envases opacos en el estante más alto o no comprarlos.' },
    { id: 'preparacion', nombre: 'Preparación previa', bueno: 'Dejar picadas las verduras base y cocidas las proteínas para 3 días (meal prep).', malo: 'Desinstalar apps de delivery o cerrar sesión para exigir contraseña.' },
    { id: 'contexto', nombre: 'Contexto estable', bueno: 'Comer siempre sentada en la mesa del comedor, sin pantallas.', malo: 'Evitar comer en el sofá o frente al computador.' },
    { id: 'recompensa', nombre: 'Recompensa inmediata', bueno: 'Usar especias, limón, aceite de oliva o texturas crujientes.', malo: 'Escuchar un pódcast o música favorita solo mientras cocino saludable.' }
  ];

  /* ---------- Plantilla 2 · Ejemplos del habit tracker (uno por fila fija) ---------- */
  var EJEMPLOS = [
    { h: 'Hidratación: tomar 1 vaso de agua apenas me levanto (al lado de la cama).', f: 'Olvidé dejar el vaso en la noche.' },
    { h: 'Almuerzo: incluir vegetales ya listos del refri al llegar.', f: 'Se acabaron el martes, faltó preparar más.' },
    { h: 'Snack tarde: fruta picada a las 17:00 en vez de galletas.', f: 'Había galletas visibles sobre la mesa.' },
    { h: 'Cena sin pantallas: cenar en la mesa sin celular ni TV.', f: '¿Qué lo dificultó?' }
  ];
  var MAX_HABITOS = 6;
  var DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  /* ---------- Estado ---------- */
  function vacio() { return { usuaria: null, contexto: {}, contextoListo: false, habitos: [], semanas: {}, matriz: {} }; }
  function cargar() {
    if (!sesion) return vacio(); // sin cuenta no hay perfil: se entra con Google o se mira el ejemplo
    try {
      var e = JSON.parse(localStorage.getItem(CLAVE));
      if (e && typeof e === 'object') { var b = vacio(); for (var k in b) if (!(k in e)) e[k] = b[k]; return e; }
    } catch (err) {}
    var nuevo = vacio();
    // Sin cuenta no hay perfil guardado; una cuenta nueva parte en blanco
    return nuevo;
  }
  var E = cargar();
  // Si el navegador no deja guardar (modo incógnito estricto, sin espacio), se avisa en vez de fallar en silencio
  var avisoNoGuarda = false;
  function guardar() {
    if (!sesion || demo) return true; // sin cuenta y en el perfil de ejemplo no se guarda nada
    try { localStorage.setItem(CLAVE, JSON.stringify(E)); avisoNoGuarda = false; return true; }
    catch (err) {
      if (!avisoNoGuarda && VV.aviso) VV.aviso('Este navegador no está dejando guardar tus datos (¿modo incógnito o sin espacio?). Lo que marques ahora se perderá al cerrar la página.', null, null, 'error');
      avisoNoGuarda = true; return false;
    }
  }

  /* ---------- Fechas ---------- */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function hoyISO() { return iso(new Date()); }
  function lunes(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
  function desdeISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function sumaDias(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  var semanaHoy = iso(lunes(new Date()));
  var semanaVista = semanaHoy;
  function txtSemana(k) {
    var a = desdeISO(k), b = sumaDias(a, 6);
    var t = a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + MESES[a.getMonth()] : '') + ' al ' + b.getDate() + ' ' + MESES[b.getMonth()];
    return k === semanaHoy ? 'Esta semana · ' + t : t;
  }
  function diasPasados(k) { // cuántos días de esa semana ya llegaron (incluye hoy)
    if (k < semanaHoy) return 7;
    if (k > semanaHoy) return 0;
    return ((new Date().getDay() + 6) % 7) + 1;
  }
  function semana(k) {
    if (!E.semanas[k]) E.semanas[k] = { marcas: {}, friccion: {}, matriz: {} };
    var s = E.semanas[k]; s.marcas = s.marcas || {}; s.friccion = s.friccion || {}; s.matriz = s.matriz || {};
    return s;
  }
  // El habit tracker siempre muestra al menos 4 filas. Los hábitos de la versión
  // anterior (nombre + señal) pasan a un solo texto "Hábito: cuándo y dónde".
  function asegurarFilas() {
    if (!Array.isArray(E.habitos)) E.habitos = [];
    E.habitos.forEach(function (h) {
      if (h.texto == null) h.texto = (h.nombre || '') + (h.senal ? (h.nombre ? ': ' : '') + h.senal : '');
    });
    while (E.habitos.length < EJEMPLOS.length) E.habitos.push({ id: uid(), texto: '' });
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ---------- Vistas ---------- */
  function mostrar(vista) {
    $$('[data-vista]').forEach(function (v) { v.hidden = v.getAttribute('data-vista') !== vista; });
    window.scrollTo(0, 0);
  }
  /* Entrar y salir de la cuenta simulada */
  function cuentasUsadas() { var c = leerJSON(CLAVE_CUENTAS); return Array.isArray(c) ? c : []; }
  function entrarCuenta(correo, nombre) {
    correo = correo.trim().toLowerCase();
    sesion = { correo: correo, nombre: (nombre || '').trim() };
    var lista = cuentasUsadas().filter(function (c) { return c.correo !== correo; });
    lista.unshift(sesion);
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
      localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(lista.slice(0, 5)));
    } catch (e) {}
    demo = false; pintarDemo();
    fijarClaves(); E = cargar();
    // Primera vez con esta cuenta: ofrece traer el perfil que quedó guardado solo en este navegador (versión anterior)
    var anterior = !E.usuaria && perfilAnterior();
    if (anterior) {
      VV.confirmar({
        titulo: '¿Pasar tu perfil a esta cuenta?',
        texto: 'En este navegador hay un perfil guardado sin cuenta' + (anterior.usuaria.nombre ? ' (' + anterior.usuaria.nombre + ')' : '') + '. Si lo pasas, quedará guardado en ' + correo + '.',
        si: 'Sí, pasarlo', no: 'Empezar de cero'
      }).then(function (ok) {
        if (ok) { E = anterior; guardar(); try { localStorage.removeItem(CLAVE_LOCAL); } catch (e) {} }
        seguir();
      });
      return;
    }
    seguir();
    function seguir() {
      inicio();
    // cuenta nueva: deja listos nombre y correo en "Crea tu perfil"
    if (!E.contextoListo && formPerfil) {
      if (!formPerfil.nombre.value && sesion.nombre) formPerfil.nombre.value = sesion.nombre;
      if (!formPerfil.correo.value) formPerfil.correo.value = correo;
    }
    pintarCuenta();
      VV.aviso(E.contextoListo ? 'Entraste como ' + correo + '. Aquí están tus datos guardados.' : 'Entraste como ' + correo + '. Completa tu perfil para empezar.');
    }
  }
  function perfilAnterior() {
    var p = leerJSON(CLAVE_LOCAL);
    return p && p.usuaria && p.contextoListo ? p : null;
  }
  function salirCuenta() {
    sesion = null;
    try { localStorage.removeItem(CLAVE_SESION); } catch (e) {}
    fijarClaves(); E = cargar(); inicio(); pintarCuenta();
  }
  function pintarCuenta() {
    $$('[data-cuenta]').forEach(function (el) { el.hidden = !sesion; });
    $$('[data-cuenta-correo]').forEach(function (el) { el.textContent = sesion ? sesion.correo : ''; });
    $$('[data-sin-cuenta]').forEach(function (el) { el.hidden = !!sesion || editandoPerfil; });
    $$('[data-campos-cuenta]').forEach(function (el) { el.hidden = !sesion && !editandoPerfil; });
  }

  /* ---------- Perfil de ejemplo: para mirar cómo funciona antes de crear el propio.
     Vive solo en la memoria de la página: se puede marcar y escribir, pero nada se guarda. ---------- */
  var demo = false;
  function perfilEjemplo() {
    var e = vacio(), hoyI = (new Date().getDay() + 6) % 7;
    e.usuaria = { nombre: 'Valentina', edad: '29', correo: '', acepto: true, creado: hoyISO() };
    e.contexto = {
      cocina: 'Compartido', tiempo: '15 a 30 min', energia: '3', acceso: 'Moderado',
      relacion: ['Me genera ansiedad saber si me faltan nutrientes'], obstaculo: ['Falta de tiempo', 'Falta de ideas de menú'],
      tiempoVeg: '6 meses a 2 años', suplementos: ['Vitamina B12'], salud: ['Fatiga constante'], examenes: 'Hace más de 1 año',
      condicion: '', exito: 'Tomar la B12 según mi pauta y almorzar legumbres 3 veces por semana.', actualizado: hoyISO()
    };
    e.contextoListo = true;
    e.habitos = EJEMPLOS.map(function (x, i) { return { id: 'ej' + i, texto: x.h }; });
    // Patrón de ✓ (1) y ✗ (2) creíble: la semana pasada casi completa y esta semana hasta hoy
    var patron = [[1, 1, 1, 2, 1, 1, 1], [1, 2, 1, 1, 1, 0, 1], [1, 1, 2, 1, 1, 1, 0], [0, 1, 1, 1, 2, 1, 1]];
    var pasada = iso(sumaDias(lunes(new Date()), -7)), m0 = {}, m1 = {};
    e.habitos.forEach(function (h, i) {
      m0[h.id] = patron[i].slice();
      m1[h.id] = patron[(i + 1) % 4].map(function (v, d) { return d <= hoyI ? v : 0; });
    });
    var matriz = {};
    PILARES.forEach(function (p) { matriz[p.id] = { bueno: p.bueno, malo: p.malo }; });
    var fric = {}; EJEMPLOS.forEach(function (x, i) { if (i < 3) fric['ej' + i] = x.f; });
    e.matriz = matriz;
    e.semanas[pasada] = { marcas: m0, friccion: {} };
    e.semanas[semanaHoy] = { marcas: m1, friccion: fric };
    return e;
  }
  function pintarDemo() {
    $$('[data-demo]').forEach(function (el) { el.hidden = !demo; });
    $$('[data-solo-cuenta]').forEach(function (el) { el.hidden = demo; });
    medirDemo();
  }
  // alto de la banda del ejemplo: la pastilla del índice se corre bajo ella
  function medirDemo() {
    var b = $('.demo-banda');
    document.documentElement.style.setProperty('--demo-h', (demo && b ? b.offsetHeight : 0) + 'px');
  }
  window.addEventListener('resize', medirDemo);
  function verEjemplo() {
    demo = true; semanaVista = semanaHoy; E = perfilEjemplo();
    asegurarFilas(); pintarDemo(); pintarPanel(); mostrar('panel'); medirDemo();
  }
  function salirEjemplo() {
    demo = false; pintarDemo(); E = cargar(); semanaVista = semanaHoy; inicio();
  }
  $$('[data-ver-ejemplo]').forEach(function (b) { b.addEventListener('click', verEjemplo); });
  $$('[data-salir-ejemplo]').forEach(function (b) { b.addEventListener('click', salirEjemplo); });

  // La matriz del entorno es una sola (fija y editable), ya no una por semana.
  // Si viene de la versión semanal, toma la última semana que tenga algo anotado.
  function migrarMatriz() {
    if (E.matriz && Object.keys(E.matriz).length) return;
    E.matriz = {};
    var claves = Object.keys(E.semanas || {}).sort().reverse();
    for (var i = 0; i < claves.length; i++) {
      var mz = E.semanas[claves[i]] && E.semanas[claves[i]].matriz;
      if (mz && Object.keys(mz).some(function (p) { return mz[p] && ((mz[p].bueno || '').trim() || (mz[p].malo || '').trim()); })) {
        E.matriz = JSON.parse(JSON.stringify(mz)); guardar(); break;
      }
    }
  }
  function inicio() {
    migrarContexto();
    migrarMatriz();
    if (!E.usuaria || !E.contextoListo) { abrirFormPerfil(false); return; }
    asegurarFilas(); pintarPanel(); mostrar('panel');
  }

  /* ---------- Crear / editar perfil: datos + contexto en un solo formulario ---------- */
  var formPerfil = $('[data-form-perfil]'), editandoPerfil = false;
  function htmlPregunta(q) {
    var v = E.contexto[q.id];
    var ayuda = q.ayuda ? '<span class="campo__ayuda">' + esc(q.ayuda) + '</span>' : '';
    if (q.tipo === 'texto') {
      return '<div class="pregunta"><p class="lbl-p" id="t-' + q.id + '">' + esc(q.txt) + '</p>' + ayuda +
        '<label class="cuest-tu" for="q-' + q.id + '">Tu respuesta</label>' +
        '<textarea class="entrada" id="q-' + q.id + '" name="' + q.id + '" rows="3" aria-describedby="t-' + q.id + '"' + (q.ph ? ' placeholder="' + esc(q.ph) + '"' : '') + '>' + esc(v || '') + '</textarea></div>';
    }
    if (q.tipo === 'escala') {
      var h = '<fieldset class="pregunta"><legend>' + esc(q.txt) + '</legend>' + ayuda + '<div class="opciones">';
      for (var i = 1; i <= 5; i++) {
        var et = i + (i === 1 ? ' · ' + q.min : i === 5 ? ' · ' + q.max : '');
        h += '<label class="opcion"><input type="radio" name="' + q.id + '" value="' + i + '"' + (String(v) === String(i) ? ' checked' : '') + '><span>' + esc(et) + '</span></label>';
      }
      return h + '</div></fieldset>';
    }
    var multi = q.tipo === 'varias';
    var html = '<fieldset class="pregunta" data-q="' + q.id + '"' + (q.max ? ' data-max="' + q.max + '"' : '') + (q.exclusiva ? ' data-excl="' + esc(q.exclusiva) + '"' : '') + '><legend>' + esc(q.txt) + '</legend>' + ayuda + '<div class="opciones">';
    q.op.forEach(function (o) {
      var marcado = multi ? (Array.isArray(v) && v.indexOf(o) > -1) : v === o;
      html += '<label class="opcion"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + q.id + '" value="' + esc(o) + '"' + (marcado ? ' checked' : '') + '><span>' + esc(o) + '</span></label>';
    });
    return html + '</div></fieldset>';
  }
  function abrirFormPerfil(editar) {
    editandoPerfil = !!editar;
    var u = E.usuaria || {};
    formPerfil.nombre.value = u.nombre || ''; formPerfil.edad.value = u.edad || ''; formPerfil.correo.value = u.correo || '';
    var html = '';
    PASOS.forEach(function (p, i) {
      var barra = '';
      for (var k = 0; k < PASOS.length; k++) barra += '<i' + (k <= i ? ' class="lleno"' : '') + '></i>';
      html += '<section class="cuest-sec"><header class="cuest-sec__cab"><div class="cuest-sec__prog" aria-hidden="true">' + barra + '</div>' +
        '<span class="ante">' + (i + 1) + ' de ' + PASOS.length + '</span>' +
        '<h2 class="cuest-sec__t">' + esc(p.titulo) + '</h2>' + (p.nota ? '<p class="cuest-sec__nota">' + esc(p.nota) + '</p>' : '') + '</header><div class="cuest-sec__preguntas">';
      p.preguntas.forEach(function (q) { html += htmlPregunta(q); });
      html += '</div></section>';
    });
    $('[data-cuest-preguntas]').innerHTML = html;
    // primer ingreso: recupera lo que alcanzó a escribir antes de salir
    var b = !editandoPerfil && leerBorrador();
    if (b) {
      formPerfil.nombre.value = b.nombre || ''; formPerfil.edad.value = b.edad || ''; formPerfil.correo.value = b.correo || '';
      Object.keys(b.r || {}).forEach(function (n) {
        var v = b.r[n];
        $$('[name="' + n + '"]', formPerfil).forEach(function (c) {
          if (c.type === 'checkbox' || c.type === 'radio') c.checked = Array.isArray(v) && v.indexOf(c.value) > -1;
          else c.value = v || '';
        });
      });
    }
    reglasOpciones();
    $$('.campo__error', formPerfil).forEach(function (e) { e.textContent = ''; });
    $$('[aria-invalid]', formPerfil).forEach(function (c) { c.setAttribute('aria-invalid', 'false'); });
    $('[data-cancelar-edicion]').hidden = !editandoPerfil;
    $('[data-guardar-perfil]').textContent = editandoPerfil ? 'Guardar cambios' : 'Listo';
    $('[data-reg-ante]').textContent = editandoPerfil ? 'Mi perfil · editar respuestas' : 'Mi perfil · primer ingreso';
    $('[data-estado-registro]').textContent = '';
    // paso 1 (datos) y paso 2 (contexto); al editar se ven ambos juntos
    formPerfil.acepto.checked = editandoPerfil || !!(b && b.acepto) || !!(E.usuaria && E.usuaria.acepto);
    $('[data-reg-crear-caja]').hidden = editandoPerfil;
    $('[data-reg-card-t]').textContent = editandoPerfil ? 'Mis datos' : 'Crea tu perfil';
    $('[data-reg-volver]').hidden = editandoPerfil;
    pasoRegistro(editandoPerfil ? 'ambos' : 1);
    pintarCuenta();
    mostrar('registro');
  }
  function pasoRegistro(p) {
    $('[data-reg-paso1]').hidden = p === 2;
    $('[data-reg-paso2]').hidden = p === 1;
  }
  function erroresDatos() {
    var nombre = formPerfil.nombre.value.trim(), correo = formPerfil.correo.value.trim(), edad = formPerfil.edad.value.trim(), nEdad = +edad, errores = [];
    errorCampo(formPerfil.nombre, 'e-r-nombre', !nombre ? 'Escribe tu nombre para empezar.' : '', errores);
    errorCampo(formPerfil.edad, 'e-r-edad', edad && (!/^\d+$/.test(edad) || nEdad < 14 || nEdad > 100) ? 'Escribe tu edad en años, entre 14 y 100 (o déjala en blanco).' : '', errores);
    errorCampo(formPerfil.correo, 'e-r-correo', correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? 'Revisa el correo: debe verse como nombre@correo.cl (o déjalo en blanco).' : '', errores);
    errorCampo(formPerfil.acepto, 'e-r-acepto', !formPerfil.acepto.checked ? 'Marca esta casilla para crear tu perfil.' : '', errores);
    return errores;
  }
  function reglasOpciones() {
    $$('fieldset[data-q]', formPerfil).forEach(function (fs) {
      var max = +fs.getAttribute('data-max') || 0, excl = fs.getAttribute('data-excl');
      var cajas = $$('input[type="checkbox"]', fs);
      function aplicar(cambiada) {
        if (excl && cambiada && cambiada.checked) {
          cajas.forEach(function (c) { if (cambiada.value === excl ? c !== cambiada : c.value === excl) c.checked = false; });
        }
        if (max) { var n = cajas.filter(function (c) { return c.checked; }).length; cajas.forEach(function (c) { c.disabled = !c.checked && n >= max; }); }
      }
      cajas.forEach(function (c) { c.addEventListener('change', function () { aplicar(c); }); });
      aplicar(null);
    });
  }
  if (formPerfil) {
    formPerfil.addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = formPerfil.nombre.value.trim(), correo = formPerfil.correo.value.trim(), edad = formPerfil.edad.value.trim();
      var est = $('[data-estado-registro]'); est.className = 'estado-form'; est.textContent = '';
      var errores = erroresDatos();
      if (errores.length) {
        if (!editandoPerfil) pasoRegistro(1);
        est.textContent = 'Revisa ' + (errores.length === 1 ? 'el dato marcado' : 'los datos marcados') + ' en “Crea tu perfil”.'; est.classList.add('error');
        errores[0].focus(); errores[0].scrollIntoView({ block: 'center' }); return;
      }
      E.usuaria = { nombre: nombre, edad: edad, correo: correo, acepto: true, creado: (E.usuaria && E.usuaria.creado) || hoyISO() };
      PASOS.forEach(function (p) {
        p.preguntas.forEach(function (q) {
          if (q.tipo === 'varias') E.contexto[q.id] = $$('input[name="' + q.id + '"]:checked', formPerfil).map(function (c) { return c.value; });
          else if (q.tipo === 'texto') E.contexto[q.id] = (formPerfil[q.id].value || '').trim();
          else { var c = $('input[name="' + q.id + '"]:checked', formPerfil); E.contexto[q.id] = c ? c.value : ''; }
        });
      });
      E.contextoListo = true; E.contexto.actualizado = hoyISO(); guardar();
      try { localStorage.removeItem(CLAVE_BORRADOR); } catch (err) {}
      asegurarFilas(); pintarPanel(); mostrar('panel');
    });
    $('[data-cancelar-edicion]').addEventListener('click', function () { pintarPanel(); mostrar('panel'); });
    // "Crear mi perfil" revisa los datos y pasa al cuestionario de contexto
    $('[data-reg-seguir]').addEventListener('click', function () {
      var errores = erroresDatos();
      if (errores.length) { errores[0].focus(); return; }
      guardarBorrador(); pasoRegistro(2); window.scrollTo(0, 0);
      var t = $('[data-reg-paso2] .nota'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    });
    $('[data-reg-volver]').addEventListener('click', function () { pasoRegistro(1); window.scrollTo(0, 0); formPerfil.nombre.focus({ preventScroll: true }); });
    formPerfil.acepto.addEventListener('change', function () { if (formPerfil.acepto.checked) errorCampo(formPerfil.acepto, 'e-r-acepto', '', []); });

    // Borrador: en el primer ingreso, cada respuesta se guarda mientras se escribe
    var tBorr;
    function guardarBorrador() {
      if (!sesion) return;
      if (editandoPerfil) return;
      var b = { nombre: formPerfil.nombre.value, edad: formPerfil.edad.value, correo: formPerfil.correo.value, acepto: formPerfil.acepto.checked, r: {} };
      $$('[data-cuest-preguntas] input, [data-cuest-preguntas] textarea', formPerfil).forEach(function (c) {
        if (c.type === 'checkbox' || c.type === 'radio') { if (c.checked) (b.r[c.name] = b.r[c.name] || []).push(c.value); }
        else b.r[c.name] = c.value;
      });
      try { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(b)); } catch (err) {}
    }
    formPerfil.addEventListener('input', function () { clearTimeout(tBorr); tBorr = setTimeout(guardarBorrador, 400); });
    formPerfil.addEventListener('change', function () { clearTimeout(tBorr); tBorr = setTimeout(guardarBorrador, 100); });
    // al corregir un campo marcado, se quita su error
    ['nombre', 'edad', 'correo'].forEach(function (n) {
      formPerfil[n].addEventListener('input', function () { errorCampo(formPerfil[n], 'e-r-' + n, '', []); });
    });
  }
  function errorCampo(campo, id, txt, lista) {
    var el = document.getElementById(id); if (el) el.textContent = txt;
    campo.setAttribute('aria-invalid', txt ? 'true' : 'false');
    if (txt) lista.push(campo);
  }
  function leerBorrador() { try { return JSON.parse(localStorage.getItem(CLAVE_BORRADOR)); } catch (err) { return null; } }

  /* ---------- Panel ---------- */
  function pintarPanel() {
    $('[data-nombre]').textContent = E.usuaria ? E.usuaria.nombre : 'tú';
    var ex = (E.contexto && E.contexto.exito || "").trim(), objetivo = $("[data-dato-exito]");
    if (objetivo) { objetivo.textContent = ex || "Aún no lo defines. Escríbelo en “Mi contexto”."; objetivo.classList.toggle("vacio-txt", !ex); }
    pintarMatriz(); pintarTracker(); pintarResumen();
  }

  /* Resumen del panel: casillas cumplidas de esta semana y racha de días seguidos */
  function marcaDia(d) { // ¿algún hábito quedó cumplido (✓) ese día?
    var s = E.semanas[iso(lunes(d))]; if (!s || !s.marcas) return false;
    var i = (d.getDay() + 6) % 7;
    return E.habitos.some(function (h) { var m = s.marcas[h.id]; return m && m[i] === 1; });
  }
  function pintarResumen() {
    var s = E.semanas[semanaHoy] || { marcas: {} }, hechas = 0;
    var activos = E.habitos.filter(function (h) { return (h.texto || '').trim(); });
    var filas = activos.length ? activos : E.habitos, total = filas.length * 7;
    filas.forEach(function (h) { (s.marcas[h.id] || []).forEach(function (v) { if (v === 1) hechas++; }); });
    var el = function (q) { return $('[data-dato-' + q + ']'); };
    if (!el('hechas')) return;
    el('hechas').textContent = hechas; el('total').textContent = total;
    el('barra').style.width = (total ? Math.round(hechas / total * 100) : 0) + '%';
    // racha: días seguidos con al menos un ✓; si hoy aún no marcas nada, cuenta desde ayer
    var d = new Date(), racha = 0;
    if (!marcaDia(d)) d = sumaDias(d, -1);
    while (marcaDia(d) && racha < 400) { racha++; d = sumaDias(d, -1); }
    el('racha').textContent = racha; el('racha-u').textContent = racha === 1 ? 'día' : 'días';
  }

  /* Navegación de semanas (compartida por las dos plantillas) */
  function pintarSemanaNav() {
    $$('[data-sem-txt]').forEach(function (el) { el.textContent = txtSemana(semanaVista); });
    var max = iso(sumaDias(desdeISO(semanaHoy), 7)); // permite preparar la semana siguiente
    $$('[data-sem-sig]').forEach(function (b) { b.disabled = semanaVista >= max; });
  }
  $$('[data-sem-prev]').forEach(function (b) { b.addEventListener('click', function () { semanaVista = iso(sumaDias(desdeISO(semanaVista), -7)); pintarMatriz(); pintarTracker(); }); });
  $$('[data-sem-sig]').forEach(function (b) { b.addEventListener('click', function () { semanaVista = iso(sumaDias(desdeISO(semanaVista), 7)); pintarMatriz(); pintarTracker(); }); });

  /* ---------- Plantilla 1 · Matriz de arquitectura del entorno ---------- */
  var tGuardado;
  var TXT_GUARDADO = '';
  function avisoGuardado() {
    var el = $('[data-guardado]'); if (!el) return;
    el.textContent = guardar() ? 'Guardado ✓' : 'No se pudo guardar en este navegador.';
    clearTimeout(tGuardado);
    tGuardado = setTimeout(function () { el.textContent = TXT_GUARDADO; }, 2200);
  }
  function pintarMatriz() {
    pintarSemanaNav();
    var m = E.matriz || (E.matriz = {}), html = '';
    PILARES.forEach(function (p) {
      var v = m[p.id] || {};
      html += '<div class="hab-fila hab-fila--matriz"><p class="hab-pilar">' + esc(p.nombre) + '</p>' +
        '<div class="hab-celda"><span class="hab-et" aria-hidden="true">Hábito saludable · reducir fricción</span><textarea class="hab-campo" rows="3" data-m="' + p.id + '" data-k="bueno" aria-label="' + esc(p.nombre) + ': hábito saludable, reducir fricción" placeholder="Ej: ' + esc(p.bueno) + '">' + esc(v.bueno || '') + '</textarea></div>' +
        '<div class="hab-celda"><span class="hab-et" aria-hidden="true">Mal hábito · aumentar fricción</span><textarea class="hab-campo" rows="3" data-m="' + p.id + '" data-k="malo" aria-label="' + esc(p.nombre) + ': mal hábito, aumentar fricción" placeholder="Ej: ' + esc(p.malo) + '">' + esc(v.malo || '') + '</textarea></div></div>';
    });
    $('[data-matriz]').innerHTML = html;
    $$('[data-matriz] [data-m]').forEach(function (el) {
      var t;
      el.addEventListener('input', function () {
        var mm = E.matriz || (E.matriz = {}), id = el.getAttribute('data-m'), k = el.getAttribute('data-k');
        mm[id] = mm[id] || {}; mm[id][k] = el.value;
        clearTimeout(t); t = setTimeout(avisoGuardado, 500);
      });
    });
  }

  /* ---------- Plantilla 2 · Habit tracker ---------- */
  var SIMBOLO = ['', '✓', '✗'], NOMBRE_E = ['vacía', 'cumplida', 'no cumplida'];
  function nombreHabito(h, i) { var t = (h.texto || '').trim(); return t ? (t.length > 40 ? t.slice(0, 38) + '…' : t) : 'Hábito ' + (i + 1); }
  function pintarTracker() {
    pintarSemanaNav();
    var s = semana(semanaVista), n = diasPasados(semanaVista), inicioSem = desdeISO(semanaVista);
    var hoyIdx = semanaVista === semanaHoy ? n - 1 : -1;
    var cab = '<span>Hábito + contexto (señal)</span><span class="hab-cab__dias">';
    DIAS.forEach(function (d, i) { cab += '<span' + (i === hoyIdx ? ' class="hoy"' : '') + '>' + d + '</span>'; });
    $('[data-tracker-cab]').innerHTML = cab + '</span><span>Fricción detectada</span>';
    var html = '';
    E.habitos.forEach(function (h, i) {
      var m = s.marcas[h.id] || [], ej = EJEMPLOS[i] || {};
      html += '<div class="hab-fila hab-fila--tracker">' +
        '<div class="hab-celda"><textarea class="hab-campo" rows="2" data-hab-texto="' + h.id + '" aria-label="Hábito ' + (i + 1) + ' y su contexto" placeholder="' + esc(ej.h ? 'Ej: ' + ej.h : 'Ej: hábito + cuándo y dónde lo harás.') + '">' + esc(h.texto || '') + '</textarea>' +
        (i >= EJEMPLOS.length ? '<button class="hab-quitar" type="button" data-quitar="' + h.id + '" aria-label="Quitar hábito ' + (i + 1) + '">×</button>' : '') + '</div>' +
        '<div class="hab-dias" role="group" aria-label="Días de la semana">';
      for (var d = 0; d < 7; d++) {
        var e = m[d] || 0, fut = d >= n;
        html += '<span class="hab-dia' + (d === hoyIdx ? ' hoy' : '') + '"><span class="hab-dia__et" aria-hidden="true">' + DIAS[d] + '</span>' +
          '<button class="dia" type="button" data-h="' + h.id + '" data-d="' + d + '" data-e="' + e + '"' + (fut ? ' disabled' : '') +
          ' aria-label="' + esc(nombreHabito(h, i)) + ', ' + DIAS[d] + ' ' + sumaDias(inicioSem, d).getDate() + ': ' + (fut ? 'aún no llega' : NOMBRE_E[e]) + '">' + SIMBOLO[e] + '</button></span>';
      }
      html += '</div><div class="hab-celda"><textarea class="hab-campo hab-campo--fric" rows="1" data-friccion="' + h.id + '" aria-label="Fricción detectada en el hábito ' + (i + 1) + '" placeholder="Ej: ' + esc(ej.f || '¿Qué lo dificultó?') + '">' + esc(s.friccion[h.id] || '') + '</textarea></div></div>';
    });
    $('[data-tracker]').innerHTML = html;
    var mas = $('[data-agregar-fila]'); if (mas) mas.hidden = E.habitos.length >= MAX_HABITOS; pintarResumen();

    function marcarDia(b, valor) {
      var ss = semana(semanaVista), id = b.getAttribute('data-h'), d = +b.getAttribute('data-d');
      var arr = ss.marcas[id] || [0, 0, 0, 0, 0, 0, 0];
      arr[d] = valor == null ? ((arr[d] || 0) + 1) % 3 : valor; // vacía → ✓ → ✗ → vacía
      ss.marcas[id] = arr; guardar(); pintarResumen();
      b.setAttribute('data-e', arr[d]); b.textContent = SIMBOLO[arr[d]];
      b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/: [^:]*$/, ': ' + NOMBRE_E[arr[d]]));
    }
    $$('[data-tracker] .dia').forEach(function (b) {
      var tLargo, largo = false;
      b.addEventListener('click', function () { if (largo) { largo = false; return; } marcarDia(b); });
      // dejar vacía: mantener presionado, clic derecho o tecla Supr / Retroceso
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); if (b.getAttribute('data-e') !== '0') marcarDia(b, 0); });
      b.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        largo = false;
        tLargo = setTimeout(function () { largo = true; if (b.getAttribute('data-e') !== '0') { marcarDia(b, 0); if (navigator.vibrate) navigator.vibrate(15); } }, 550);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(tLargo); }); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); marcarDia(b, 0); } });
    });
    $$('[data-hab-texto]').forEach(function (t) {
      var tm;
      t.addEventListener('input', function () {
        var id = t.getAttribute('data-hab-texto');
        E.habitos.forEach(function (h) { if (h.id === id) h.texto = t.value; });
        pintarResumen();
        clearTimeout(tm); tm = setTimeout(guardar, 500);
      });
    });
    $$('[data-friccion]').forEach(function (t) {
      var tm;
      t.addEventListener('input', function () {
        semana(semanaVista).friccion[t.getAttribute('data-friccion')] = t.value;
        clearTimeout(tm); tm = setTimeout(guardar, 500);
      });
    });
    $$('[data-tracker] [data-quitar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pos = -1;
        E.habitos.forEach(function (h, i) { if (h.id === b.getAttribute('data-quitar')) pos = i; });
        if (pos < 0) return;
        var h = E.habitos.splice(pos, 1)[0]; guardar(); pintarTracker();
        VV.aviso('Quitaste un hábito.', 'Deshacer', function () {
          if (E.habitos.some(function (x) { return x.id === h.id; })) return;
          E.habitos.splice(Math.min(pos, E.habitos.length), 0, h); guardar(); pintarTracker();
        });
      });
    });
  }
  var btnFila = $('[data-agregar-fila]');
  if (btnFila) btnFila.addEventListener('click', function () {
    if (E.habitos.length >= MAX_HABITOS) return;
    E.habitos.push({ id: uid(), texto: '' }); guardar(); pintarTracker();
    var t = $$('[data-hab-texto]').pop(); if (t) t.focus();
  });

  /* ---------- Mi contexto (ventana, edición y PDF) ---------- */
  var dlg = $('#ventana-contexto');
  // Etiquetas cortas para el resumen de "Mi contexto" y el PDF
  var ETQ = {
    cocina: '¿Quién cocina y hace las compras?', tiempo: 'Tiempo para cocinar en días laborales', energia: 'Energía y carga mental',
    acceso: 'Presupuesto y acceso', relacion: 'Relación con la alimentación', obstaculo: 'Mayor obstáculo',
    tiempoVeg: 'Tiempo con alimentación 100% vegetal', suplementos: 'Suplementación actual', salud: 'Salud menstrual y síntomas',
    examenes: 'Últimos exámenes de sangre', condicion: 'Enfermedad o condición', exito: 'Éxito en 4 semanas'
  };
  function filasContexto(conDatos) {
    var html = '';
    if (conDatos && E.usuaria) {
      html += '<div class="contexto-grupo" style="padding-top:8px">Datos</div>';
      html += '<div><dt>Nombre</dt><dd>' + esc(E.usuaria.nombre) + '</dd></div>';
      if (E.usuaria.edad) html += '<div><dt>Edad</dt><dd>' + esc(E.usuaria.edad) + ' años</dd></div>';
      if (E.usuaria.correo) html += '<div><dt>Correo</dt><dd>' + esc(E.usuaria.correo) + '</dd></div>';
    }
    PASOS.forEach(function (p, i) {
      html += '<div class="contexto-grupo">' + (i + 1) + ' · ' + esc(p.titulo) + '</div>';
      p.preguntas.forEach(function (q) {
        var v = E.contexto[q.id];
        var txt = Array.isArray(v) ? v.join(' · ') : (q.tipo === 'escala' && v ? v + ' de 5' : v);
        html += '<div><dt>' + esc(ETQ[q.id] || q.txt) + '</dt><dd>' + (txt ? esc(txt) : '<span class="contexto-vacio">Sin respuesta (saltada)</span>') + '</dd></div>';
      });
    });
    return html;
  }
  var MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaLarga(isoTxt) {
    var p = String(isoTxt || '').split('-'); if (p.length !== 3) return '';
    return (+p[2]) + ' de ' + MESES_LARGOS[+p[1] - 1] + ' de ' + p[0];
  }
  var btnCtx = $('[data-abrir-contexto]');
  if (btnCtx) btnCtx.addEventListener('click', function () {
    $('[data-contexto-lista]').innerHTML = filasContexto(false);
    var be = $('[data-editar-contexto]'); if (be) be.hidden = demo;
    var f = fechaLarga(E.contexto && E.contexto.actualizado), fe = $('[data-contexto-fecha]');
    if (fe) { fe.textContent = f ? 'Actualizado el ' + f : ''; fe.hidden = !f; }
    VV.abrir(dlg);
  });
  var btnEditar = $('[data-editar-contexto]');
  if (btnEditar) btnEditar.addEventListener('click', function () { VV.cerrar(dlg); abrirFormPerfil(true); });
  var btnPdf = $('[data-pdf]');
  if (btnPdf) btnPdf.addEventListener('click', function () {
    var w = window.open('', '_blank');
    if (!w) { VV.aviso('Tu navegador bloqueó la ventana del PDF. Permite las ventanas emergentes para este sitio y vuelve a intentarlo.', null, null, 'error'); return; }
    var fecha = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
    w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Mi contexto · VitaliVeg</title>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500&family=DM+Mono:wght@500&family=DM+Sans:wght@400;500&display=swap">' +
      '<style>body{font-family:"DM Sans",sans-serif;color:#43143D;margin:40px;font-size:13px;line-height:1.5}h1{font-family:"Cormorant Garamond",serif;font-weight:400;font-size:34px;margin:0 0 4px}' +
      '.m{font-family:"DM Mono",monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#667436}dl{margin:16px 0 0}dl div{display:grid;grid-template-columns:1fr 1.2fr;gap:16px;padding:8px 0;border-bottom:1px solid #ddd}' +
      'dt{color:#6b4766}dd{margin:0;font-weight:500}.contexto-grupo{display:block!important;border:0!important;padding-top:18px!important;font-family:"DM Mono",monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#667436}' +
      '.nota{margin-top:24px;padding:10px 14px;background:#FFF0A7;font-size:11px}</style></head><body>' +
      '<p class="m">VitaliVeg · Mi contexto</p><h1>' + esc(E.usuaria ? E.usuaria.nombre : '') + '</h1><p class="m" style="color:#43143D">Generado el ' + esc(fecha) + '</p>' +
      '<dl>' + filasContexto(true) + '</dl><p class="nota">Guía educativa: no reemplaza la evaluación de un/a nutricionista o médico/a.</p>' +
      '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>');
    w.document.close();
  });

  /* ---------- Borrar datos ---------- */
  var btnBorrar = $('[data-borrar]');
  if (btnBorrar) btnBorrar.addEventListener('click', function () {
    VV.confirmar({
      titulo: '¿Borrar todos tus datos?',
      texto: 'Se borran tu perfil, tus respuestas y todo tu seguimiento de esta cuenta, y no se puede deshacer.',
      si: 'Sí, borrar todo', no: 'Cancelar', peligro: true
    }).then(function (ok) {
      if (!ok) return;
      try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_BORRADOR); } catch (e) {}
      salirCuenta();   // vuelve al estado inicial: sin sesión, solo "Entrar con Google"
      window.scrollTo({ top: 0, behavior: 'instant' });
      VV.aviso('Tus datos se borraron.');
    });
  });

  /* ---------- Ventana "Entrar con Google" (simulada) ---------- */
  var dlgG = document.getElementById('ventana-google'), formG = $('[data-form-google]');
  function pintarCuentasUsadas() {
    var caja = $('[data-cuentas-usadas]'); if (!caja) return;
    var lista = cuentasUsadas();
    caja.hidden = !lista.length;
    $('[data-cuentas-lista]').innerHTML = lista.map(function (c) {
      return '<li><button type="button" class="g-cuenta" data-usar-cuenta="' + esc(c.correo) + '" data-usar-nombre="' + esc(c.nombre || '') + '">' +
        '<span class="g-cuenta__ini" aria-hidden="true">' + esc((c.nombre || c.correo).charAt(0).toUpperCase()) + '</span>' +
        '<span><b>' + esc(c.nombre || c.correo.split('@')[0]) + '</b><small>' + esc(c.correo) + '</small></span></button></li>';
    }).join('');
  }
  $$('[data-entrar-google]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!dlgG) return;
      formG.reset(); $('#e-g-correo').textContent = ''; pintarCuentasUsadas(); VV.abrir(dlgG);
    });
  });
  if (dlgG) dlgG.addEventListener('click', function (e) {
    var b = e.target.closest('[data-usar-cuenta]'); if (!b) return;
    VV.cerrar(dlgG); entrarCuenta(b.getAttribute('data-usar-cuenta'), b.getAttribute('data-usar-nombre'));
  });
  if (formG) formG.addEventListener('submit', function (e) {
    e.preventDefault();
    var correo = formG.correo.value.trim();
    var malo = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
    errorCampo(formG.correo, 'e-g-correo', malo ? 'Escribe un correo, por ejemplo nombre@gmail.com.' : '', []);
    if (malo) { formG.correo.focus(); return; }
    VV.cerrar(dlgG); entrarCuenta(correo, formG.nombre.value);
  });
  $$('[data-cerrar-sesion]').forEach(function (b) {
    b.addEventListener('click', function () {
      VV.confirmar({ titulo: '¿Cerrar sesión?', texto: 'Tus datos quedan guardados en tu cuenta. Para volver a verlos, entra otra vez con Google.', si: 'Cerrar sesión', no: 'Cancelar' })
        .then(function (ok) { if (ok) salirCuenta(); });
    });
  });

  /* ---------- Arranque ---------- */
  inicio();
  pintarCuenta();
})();
