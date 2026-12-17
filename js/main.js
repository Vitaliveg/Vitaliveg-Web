/* =========================================================
   VitaliVeg · JS común (menú, contacto, entradas, firma de la portada, índice de Nutrientes)
   Todo está envuelto en safe(): si una parte falla, el resto sigue funcionando.
   ========================================================= */
(function () {
  'use strict';

  function safe(nombre, fn) { try { fn(); } catch (e) { console.warn('[VitaliVeg] ' + nombre, e); } }
  var menosMov = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Menú móvil ---------- */
  safe('menu', function () {
    var btn = $('[data-menu-btn]'), panel = $('[data-menu]');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
      var abre = !panel.classList.contains('abierto');
      panel.classList.toggle('abierto', abre);
      btn.setAttribute('aria-expanded', String(abre));
      btn.textContent = abre ? 'Cerrar' : 'Menú';
    });
    $$('a, button', panel).forEach(function (el) {
      el.addEventListener('click', function () {
        panel.classList.remove('abierto'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menú';
      });
    });
  });


  /* ---------- Barra de navegación: se esconde al bajar y aparece al subir ---------- */
  safe('cab-scroll', function () {
    var cab = $('.cab'), raiz = document.documentElement;
    if (!cab) return;
    var ultimo = window.scrollY, oculta = false, pendiente = false;
    function medir() { raiz.style.setProperty('--cab-h', cab.offsetHeight + 'px'); }
    function poner(o) {
      if (o === oculta) return;
      oculta = o;
      cab.classList.toggle('cab--oculta', o);
      raiz.classList.toggle('cab-oculta', o);
    }
    function revisar() {
      pendiente = false;
      var y = Math.max(0, window.scrollY), d = y - ultimo;
      var menuAbierto = !!$('[data-menu].abierto');
      if (y <= cab.offsetHeight || menuAbierto) poner(false);      // arriba de todo o con el menú abierto: siempre visible
      else if (d > 6) poner(true);                                 // bajando: se esconde
      else if (d < -6) poner(false);                               // subiendo: aparece
      if (Math.abs(d) > 6 || y <= cab.offsetHeight) ultimo = y;
    }
    medir();
    window.addEventListener('resize', medir);
    window.addEventListener('scroll', function () { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } }, { passive: true });
    // con teclado: si algo de la barra recibe foco, se muestra
    cab.addEventListener('focusin', function () { poner(false); });
  });

  /* ---------- Ventanas (dialog) ---------- */
  function abrir(d) { if (!d) return; if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  function cerrar(d) { if (!d) return; if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
  /* Ventana de confirmación con el diseño del sitio (en vez de la ventana gris del navegador).
     VV.confirmar({ titulo, texto, si, no }) devuelve una promesa con true / false. */
  function confirmar(op) {
    return new Promise(function (listo) {
      var d = document.createElement('dialog');
      d.className = 'ventana ventana--confirma';
      d.setAttribute('aria-labelledby', 'conf-t');
      d.innerHTML = '<div class="ventana__dentro"><h2 class="h3" id="conf-t"></h2><p class="conf-texto"></p>' +
        '<div class="acciones"><button class="btn btn--sin-flecha" type="button" data-si></button><button class="btn btn--contorno btn--sin-flecha" type="button" data-no></button></div></div>';
      d.querySelector('#conf-t').textContent = op.titulo || '¿Seguro?';
      d.querySelector('.conf-texto').textContent = op.texto || '';
      d.querySelector('[data-si]').textContent = op.si || 'Sí';
      d.querySelector('[data-no]').textContent = op.no || 'Cancelar';
      if (op.peligro) d.querySelector('[data-si]').classList.add('btn--peligro');
      var hecho = false;
      function fin(v) { if (hecho) return; hecho = true; cerrar(d); d.remove(); listo(v); }
      d.querySelector('[data-si]').addEventListener('click', function () { fin(true); });
      d.querySelector('[data-no]').addEventListener('click', function () { fin(false); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); fin(false); });
      d.addEventListener('click', function (e) { if (e.target === d) fin(false); });
      document.body.appendChild(d); abrir(d);
      d.querySelector('[data-no]').focus();
    });
  }
  /* Aviso breve abajo, con una acción opcional (por ejemplo "Deshacer"). */
  var tAviso;
  function aviso(texto, accion, fn, tipo) {
    var el = document.querySelector('.aviso-flot');
    if (!el) { el = document.createElement('div'); el.className = 'aviso-flot'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.innerHTML = '<span></span>'; el.firstChild.textContent = texto;
    el.classList.toggle('aviso-flot--error', tipo === 'error');
    if (accion && fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = accion; b.addEventListener('click', function () { fn(); el.classList.remove('visible'); }); el.appendChild(b); }
    el.classList.add('visible');
    clearTimeout(tAviso); tAviso = setTimeout(function () { el.classList.remove('visible'); }, tipo === 'error' ? 9000 : 6000);
  }
  window.VV = { abrir: abrir, cerrar: cerrar, safe: safe, menosMov: menosMov, confirmar: confirmar, aviso: aviso };

  safe('ventanas', function () {
    $$('dialog.ventana').forEach(function (d) {
      $$('[data-cerrar]', d).forEach(function (b) { b.addEventListener('click', function () { cerrar(d); }); });
      // clic en el fondo: cierra, salvo que haya texto escrito en un formulario (evita perderlo por un toque accidental)
      d.addEventListener('click', function (e) {
        if (e.target !== d) return;
        var escrito = $$('input:not([type=hidden]):not(.trampa), textarea', d).some(function (c) { return c.value.trim() !== '' && c.value !== c.getAttribute('data-prellenado'); });
        if (!escrito) cerrar(d);
      });
    });
    var contacto = $('#ventana-contacto');
    $$('[data-contacto]').forEach(function (b) {
      b.addEventListener('click', function () {
        abrir(contacto);
        var msg = b.getAttribute('data-contacto');
        if (msg) { var t = $('#c-mensaje'); if (t && !t.value) { t.value = msg; t.setAttribute('data-prellenado', msg); } }
        setTimeout(function () { var n = $('#c-nombre'); if (n) n.focus(); }, 50);
      });
    });
  });

  /* ---------- Formulario de contacto ----------
     Se envía con FormSubmit (formsubmit.co), sin mostrar el correo de destino en la página.
     El primer envío dispara un correo de activación a la casilla de destino: hay que confirmarlo una vez.
     Después, FormSubmit entrega un "alias" (cadena aleatoria): pégalo en ALIAS y el correo deja de estar en el código. */
  safe('contacto', function () {
    var form = $('[data-form-contacto]');
    if (!form) return;
    var ALIAS = ''; // ← pega aquí el alias que entrega FormSubmit tras activar
    // El destino se arma desde códigos para que no aparezca escrito en la página ni en el HTML
    var destino = ALIAS || [108, 105, 97, 64, 117, 99, 46, 99, 108].map(function (c) { return String.fromCharCode(c); }).join('');
    var estado = $('[data-form-estado]', form);
    var boton = $('button[type="submit"]', form);
    function marcarError(campo, id, txt, lista) {
      var el = document.getElementById(id);
      if (el) el.textContent = txt;
      campo.setAttribute('aria-invalid', txt ? 'true' : 'false');
      if (txt) lista.push(campo);
    }
    $$('input, textarea', form).forEach(function (c) {
      c.addEventListener('input', function () { if (c.getAttribute('aria-invalid') === 'true') { c.setAttribute('aria-invalid', 'false'); var e = document.getElementById('e-' + c.name); if (e) e.textContent = ''; } });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = form.nombre.value.trim(), correo = form.correo.value.trim(), mensaje = form.mensaje.value.trim();
      estado.className = 'estado-form';
      // errores campo por campo, en palabras simples
      var errores = [];
      marcarError(form.nombre, 'e-nombre', !nombre ? 'Escribe tu nombre.' : '', errores);
      marcarError(form.correo, 'e-correo', !correo ? 'Escribe tu correo para poder responderte.' : (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? 'Revisa el correo: debe verse como nombre@correo.cl.' : ''), errores);
      marcarError(form.mensaje, 'e-mensaje', (!mensaje || mensaje === form.mensaje.getAttribute('data-prellenado')) ? 'Escribe tu mensaje.' : '', errores);
      if (errores.length) {
        estado.textContent = errores.length === 1 ? 'Falta un dato: revísalo arriba.' : 'Faltan ' + errores.length + ' datos: revísalos arriba.';
        estado.classList.add('error'); errores[0].focus();
        return;
      }
      if (form._honey.value) return; // trampa para robots
      boton.disabled = true; estado.textContent = 'Enviando…';
      fetch('https://formsubmit.co/ajax/' + destino, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          nombre: nombre, email: correo, mensaje: mensaje,
          _subject: 'Nuevo mensaje desde VitaliVeg', _template: 'table', _captcha: 'false'
        })
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && (res.success === true || res.success === 'true')) {
          estado.textContent = '¡Gracias, ' + nombre.split(' ')[0] + '! Tu mensaje fue enviado.';
          estado.classList.add('ok'); form.reset(); form.mensaje.removeAttribute('data-prellenado');
        } else { throw new Error(res && res.message); }
      }).catch(function () {
        estado.textContent = 'No pudimos enviarlo en este momento. Inténtalo de nuevo en unos minutos.';
        estado.classList.add('error');
      }).then(function () { boton.disabled = false; });
    });
  });

  /* ---------- Entradas al hacer scroll ---------- */
  safe('aparece', function () {
    var els = $$('[data-aparece]');
    if (!els.length) return;
    if (menosMov || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('visto'); }); return; }
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visto'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el, i) {
      var d = el.getAttribute('data-aparece'); if (d) el.style.transitionDelay = d + 'ms';
      io.observe(el);
    });
    setTimeout(function () { els.forEach(function (el) { el.classList.add('visto'); }); }, 6000); // respaldo
  });

  /* ---------- Logos que se escriben solos (SVG con animación propia, data-escrito) ----------
     El del encabezado y el de la portada se escriben al cargar; el del pie, cuando aparece en pantalla.
     Sin JavaScript se escriben igual al cargar. Con "reducir movimiento" se ven completos de inmediato. */
  function escribir(svg) { try { svg.setCurrentTime(0); svg.unpauseAnimations(); } catch (e) {} }
  function congelar(svg, t) { try { svg.pauseAnimations(); svg.setCurrentTime(t || 0); } catch (e) {} }
  window.VV.escribir = escribir; window.VV.congelar = congelar;
  safe('escrito', function () {
    if (menosMov) return;
    var pie = $$('.pie [data-escrito]');
    if (!pie.length) return;
    if (!('IntersectionObserver' in window)) return;
    pie.forEach(function (svg) {
      congelar(svg, 0);
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { escribir(svg); io.disconnect(); }
      }, { threshold: 0.6 });
      io.observe(svg);
    });
  });

  // Tarro de pastillas: la animación vuelve a empezar cuando la sección se ve
  safe('reanima', function () {
    if (menosMov || !('IntersectionObserver' in window)) return;
    $$('[data-reanima]').forEach(function (img) {
      var base = img.getAttribute('src');
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { img.src = base + '?r=' + Date.now(); io.disconnect(); }
      }, { threshold: 0.6 });
      io.observe(img);
    });
  });

  /* ---------- Firma del inicio: telón ciruela → óvalo crema → portada; los alimentos se posan desde los bordes ---------- */
  safe('firma', function () {
    var raiz = document.documentElement;
    var portada = $('[data-firma]');
    function soltar() { raiz.classList.remove('con-telon'); }
    if (!portada || menosMov || !window.gsap) { soltar(); return; }
    var g = window.gsap;
    var ilus = $$('[data-posa]', portada);
    var titulo = $('.portada__titulo', portada);
    var resto = $$('[data-sigue]', portada);
    var conTelon = raiz.classList.contains('con-telon');

    // 1) Portada: el logo y el titular suben, los alimentos se posan desde fuera
    var tl = g.timeline({ defaults: { ease: 'power3.out' }, paused: conTelon });
    if (resto[0]) tl.from(resto[0], { y: 18, opacity: 0, duration: 0.8 }, 0);
    if (window.SplitText && titulo) {
      var split = new window.SplitText(titulo, { type: 'lines', mask: 'lines', linesClass: 'linea' });
      tl.from(split.lines, { yPercent: 105, duration: 0.95, stagger: 0.1 }, 0.1);
    } else if (titulo) tl.from(titulo, { y: 24, opacity: 0, duration: 0.9 }, 0.1);
    if (resto[1]) tl.from(resto[1], { y: 14, opacity: 0, duration: 0.7 }, 0.5);
    if (ilus.length) {
      tl.from(ilus, {
        opacity: 0, duration: 1.1, ease: 'back.out(1.4)', stagger: 0.08,
        x: function (i) { return [-60, -30, 60, 40][i] || 0; },
        y: function (i) { return [-40, 50, -40, 50][i] || 0; },
        rotation: function (i) { return i % 2 ? 10 : -10; }
      }, 0.25);
    }

    // 2) Telón de entrada (wireframes 1 y 2): el logo se escribe sobre ciruela → óvalo crema con el titular → se abre a la portada.
    //    Solo la primera vez por sesión (la clase con-telon la pone el script del <head> de index.html).
    var telonTl = null, telon = null;
    var logoPortada = $('.portada__logo', portada), logoCab = $('.cab [data-escrito]');
    // Copia del logo animado de la portada con ids propios (no puede haber dos ids iguales en la página)
    function copiaLogo(pref, clase) {
      if (!logoPortada) return '<svg class="' + clase + '" viewBox="0 0 443 209"><use href="#lg-vitali"/><use href="#lg-veg"/></svg>';
      return logoPortada.outerHTML.replace(/(id="|#)vit-/g, '$1' + pref + '-')
        .replace(/class="[^"]*"/, 'class="' + clase + '"').replace(/ data-(sigue|escrito)/g, '');
    }
    if (conTelon) {
      try { sessionStorage.setItem('vv-intro', '1'); } catch (e) {}
      telon = document.createElement('div');
      telon.className = 'telon'; telon.setAttribute('aria-hidden', 'true');
      telon.innerHTML =
        copiaLogo('vitt', 'telon__logo') +
        '<div class="telon__ovalo"><div>' + copiaLogo('vito', 'telon__mini') +
        '<span class="ante telon__lema">Vitalidad vegetal</span></div></div>' +
        '<button class="telon__saltar" type="button" tabindex="-1">Saltar</button>';
      document.body.appendChild(telon);
      soltar();
      var logo = $('.telon__logo', telon), ovalo = $('.telon__ovalo', telon), dentro = $('.telon__ovalo > div', telon);
      escribir(logo);                                  // se escribe en ~4,2 s
      congelar($('.telon__mini', telon), 10);          // el del óvalo ya aparece escrito
      if (logoPortada) congelar(logoPortada, 10);      // la portada lo muestra completo: ya se escribió en el telón
      if (logoCab) congelar(logoCab, 0);               // el del encabezado espera a que se abra el telón
      var w = window.innerWidth, h = window.innerHeight;
      var rxPx = Math.min(w * 0.44, 445), ryPx = Math.min(h * 0.30, 245); // radios del óvalo
      var abierto = Math.ceil(Math.hypot(w, h));
      var ov = { rx: 0, ry: 0 };
      var pintaOvalo = function () { ovalo.style.clipPath = 'ellipse(' + ov.rx + 'px ' + ov.ry + 'px at 50% 50%)'; };
      telonTl = g.timeline({ defaults: { ease: 'power3.out' }, onComplete: terminarTelon });
      telonTl
        .from(logo, { opacity: 0, scale: 0.96, duration: 0.5 }, 0)
        .to(logo, { opacity: 0, scale: 0.92, duration: 0.45, ease: 'power2.in' }, 4.55)
        .to(ov, { rx: rxPx, ry: ryPx, duration: 0.9, onUpdate: pintaOvalo }, 4.75)
        .from(dentro, { opacity: 0, y: 14, duration: 0.6 }, 5.05)
        .to(dentro, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 6.45)
        .to(ov, { rx: abierto, ry: abierto, duration: 0.85, ease: 'power2.inOut', onUpdate: pintaOvalo }, 6.5);
    }
    function terminarTelon() {
      if (telon && telon.parentNode) telon.parentNode.removeChild(telon);
      telon = null;
      if (logoCab) escribir(logoCab);
      tl.play();
    }

    // Un toque o una tecla salta todo al instante
    function quitar() { window.removeEventListener('pointerdown', saltar); window.removeEventListener('keydown', saltar); }
    function saltar() {
      if (telonTl) { telonTl.kill(); telonTl = null; terminarTelon(); }
      tl.progress(1); quitar();
    }
    window.addEventListener('pointerdown', saltar, { once: true });
    window.addEventListener('keydown', saltar, { once: true });

    // Al terminar: flotación muy suave de los alimentos, solo en escritorio con mouse
    var flotar = window.matchMedia('(pointer: fine)').matches;
    tl.eventCallback('onComplete', function () {
      quitar();
      if (flotar) ilus.forEach(function (el, i) { g.to(el, { y: '+=' + (i % 2 ? 8 : -8), duration: 3.2 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }); });
    });
  });

  /* ---------- "Saber reemplazar", "Para quién es" y las fichas de nutrientes: los alimentos flotan igual que en la portada ---------- */
  safe('flotar-reemplazar', function () {
    if (menosMov || !window.gsap || !window.matchMedia('(pointer: fine)').matches) return;
    $$('.enfoque__ilu, .quien__ilus img, .nf__pieza').forEach(function (el, i) {
      window.gsap.to(el, { y: '+=' + (i % 2 ? 8 : -8), duration: 3.2 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    });
    // "Saber reemplazar": al pasar el mouse, el alimento gira lento; al salir vuelve a su inclinación original
    $$('.enfoque__ilu, .nf__pieza').forEach(function (el, i) {
      var g = window.gsap, base = g.getProperty(el, 'rotation'), giro = null, regreso = null, sentido = i % 2 ? -1 : 1;
      el.addEventListener('mouseenter', function () {
        if (regreso) { regreso.kill(); regreso = null; }
        if (giro) giro.kill();
        var desde = g.getProperty(el, 'rotation');
        giro = g.fromTo(el, { rotation: desde }, { rotation: desde + sentido * 360, duration: 6, ease: 'none', repeat: -1, immediateRender: false });
      });
      el.addEventListener('mouseleave', function () {
        if (giro) { giro.kill(); giro = null; }
        var r = g.getProperty(el, 'rotation'), vuelta = base + Math.round((r - base) / 360) * 360; // vuelve por el camino corto
        regreso = g.to(el, { rotation: vuelta, duration: 0.9, ease: 'power2.out', onComplete: function () { g.set(el, { rotation: base }); regreso = null; } });
      });
    });
  });

  /* ---------- Nutrientes: índice que sigue el scroll ---------- */
  safe('indice', function () {
    var indice = $('[data-indice]');
    if (!indice) return;
    var barra = $('.indice__barra', indice);
    var actual = $('.indice__actual', indice);
    var enlaces = $$('.indice__lista a[href^="#"]', indice);
    var secciones = enlaces.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var contenido = $('[data-guia-contenido]');

    function abrirIndice(abre) {
      indice.classList.toggle('abierto', abre);
      if (barra) barra.setAttribute('aria-expanded', String(abre));
    }
    // Con mouse, la lista se despliega al pasar por encima y se cierra al salir (con una pequeña pausa)
    var conMouse = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    var cierre = null;
    if (conMouse) {
      indice.addEventListener('mouseenter', function () { clearTimeout(cierre); if (indice.classList.contains('en-guia')) abrirIndice(true); });
      indice.addEventListener('mouseleave', function () { clearTimeout(cierre); cierre = setTimeout(function () { abrirIndice(false); }, 250); });
    }
    if (barra) barra.addEventListener('click', function () {
      abrirIndice(conMouse ? true : !indice.classList.contains('abierto'));
    });
    enlaces.forEach(function (a) {
      a.addEventListener('click', function () {
        indice.classList.remove('abierto'); if (barra) barra.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') indice.classList.remove('abierto'); });
    // un toque fuera cierra la lista
    document.addEventListener('click', function (e) { if (!indice.contains(e.target)) { indice.classList.remove('abierto'); if (barra) barra.setAttribute('aria-expanded', 'false'); } });

    function marcar(id) {
      enlaces.forEach(function (a) {
        var si = a.getAttribute('href') === '#' + id;
        a.classList.toggle('activo', si);
        if (si) {
          a.setAttribute('aria-current', 'location');
          var t = a.textContent.trim();
          if (actual && actual.textContent !== t) { actual.textContent = t; actual.classList.remove('cambia'); void actual.offsetWidth; actual.classList.add('cambia'); }
        } else a.removeAttribute('aria-current');
      });
    }

    function alScroll() {
      var linea = window.innerHeight * 0.3;
      var activa = secciones[0];
      for (var i = 0; i < secciones.length; i++) {
        if (secciones[i].getBoundingClientRect().top - linea <= 0) activa = secciones[i];
      }
      if (activa) marcar(activa.id);
      // la pastilla aparece solo mientras se recorre la guía
      var c = (contenido || indice.parentNode).getBoundingClientRect();
      var glos = document.getElementById('glosario');   // la pastilla aparece desde el glosario
      var arriba = glos ? Math.min(c.top, glos.getBoundingClientRect().top) : c.top;
      var enGuia = arriba < window.innerHeight * 0.4 && c.bottom > window.innerHeight * 0.3;
      indice.classList.toggle('en-guia', enGuia);
      if (!enGuia) { indice.classList.remove('abierto'); if (barra) barra.setAttribute('aria-expanded', 'false'); }
      if (contenido) {
        var r = contenido.getBoundingClientRect();
        var total = r.height - window.innerHeight;
        var av = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
        indice.style.setProperty('--avance', av.toFixed(3));
      }
    }
    var pendiente = false;
    window.addEventListener('scroll', function () {
      if (pendiente) return; pendiente = true;
      requestAnimationFrame(function () { pendiente = false; alScroll(); });
    }, { passive: true });
    window.addEventListener('resize', alScroll);
    // al abrir un desplegable cambia la altura de la página
    $$('details').forEach(function (d) { d.addEventListener('toggle', alScroll); });
    alScroll();
  });

  /* ---------- Inicio: plato interactivo. Cursor (o toque, o foco con teclado) sobre una porción → aparecen sus alimentos ---------- */
  safe('plato', function () {
    var plato = $('[data-plato]');
    if (!plato) return;
    var porciones = $$('[data-porcion]', plato);
    var fija = null; // porción elegida con un toque (en celular no hay cursor)
    function mostrar(nombre) {
      porciones.forEach(function (el) { el.classList.toggle('activa', el.getAttribute('data-porcion') === nombre); });
      $$('[data-burbuja]', plato).forEach(function (b) { b.classList.toggle('activa', b.getAttribute('data-burbuja') === nombre); });
    }
    porciones.forEach(function (el) {
      var nombre = el.getAttribute('data-porcion');
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') mostrar(nombre); });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') mostrar(fija); });
      el.addEventListener('focus', function () { mostrar(nombre); });
      el.addEventListener('blur', function () { mostrar(fija); });
      el.addEventListener('click', function () { fija = fija === nombre ? null : nombre; mostrar(fija); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
    });
    document.addEventListener('click', function (e) { if (fija && !plato.contains(e.target)) { fija = null; mostrar(null); } });
  });

  /* ---------- Inicio: checklist de hábitos diarios (se guarda solo por hoy, en este navegador) ---------- */
  safe('checklist', function () {
    var caja = $('[data-checklist]');
    if (!caja) return;
    var CLAVE = 'vv-checklist', hoy = new Date().toDateString(), guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) {}
    var marcados = guardado.fecha === hoy ? (guardado.marcados || []) : [];
    var cajas = $$('input[type="checkbox"]', caja);
    cajas.forEach(function (c) {
      c.checked = marcados.indexOf(c.value) > -1;
      c.addEventListener('change', function () {
        var lista = cajas.filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
        try { localStorage.setItem(CLAVE, JSON.stringify({ fecha: hoy, marcados: lista })); } catch (e) {}
      });
    });
  });

  /* ---------- Nutrientes: "Abrir todo / Cerrar todo" sobre cada grupo de desplegables ---------- */
  safe('abrir-todo', function () {
    $$('[data-guia-contenido] .acord').forEach(function (grupo) {
      var items = $$(':scope > details', grupo);
      if (items.length < 2) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'abrir-todo';
      function texto() { var todos = items.every(function (d) { return d.open; }); b.textContent = todos ? 'Cerrar todo −' : 'Abrir todo +'; b.setAttribute('aria-expanded', String(todos)); }
      b.addEventListener('click', function () { var abrirlos = !items.every(function (d) { return d.open; }); items.forEach(function (d) { d.open = abrirlos; }); texto(); });
      items.forEach(function (d) { d.addEventListener('toggle', texto); });
      texto();
      grupo.parentNode.insertBefore(b, grupo);
    });
  });

  /* ---------- Nutrientes: barras "% de la meta" calculadas con los valores de cada tabla ---------- */
  safe('barras', function () {
    $$('table[data-meta]').forEach(function (t) {
      var meta = parseFloat(t.getAttribute('data-meta'));
      if (!meta) return;
      $$('tr[data-v]', t).forEach(function (tr) {
        var v = parseFloat(tr.getAttribute('data-v'));
        var celda = $('td.n', tr);
        if (!celda || !v) return;
        var p = Math.min(100, Math.round(v / meta * 100));
        var s = document.createElement('span');
        s.className = 'barra'; s.setAttribute('aria-hidden', 'true'); s.title = '≈ ' + p + '% de la meta diaria';
        s.innerHTML = '<i style="--p:' + p + '%"></i>';
        celda.appendChild(s);
      });
    });
  });

  /* ---------- Abrir el desplegable cuando un enlace apunta a algo dentro de él ---------- */
  safe('hash', function () {
    function abreHash() {
      if (!location.hash) return;
      var el = document.getElementById(location.hash.slice(1));
      if (el && el.tagName === 'DETAILS') el.open = true;
    }
    window.addEventListener('hashchange', abreHash); abreHash();
  });
})();
