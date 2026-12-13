
/* =========================================
   BONIPUFF - CHECKOUT
   Datos + Entrega + Resumen + WhatsApp
========================================= */

(() => {
  "use strict";

  // =======================================
  // CONFIGURACIÓN
  // =======================================

  const WHATSAPP = "56988018038";

  // =======================================
  // ELEMENTOS DEL FORMULARIO
  // =======================================

  const formulario =
    document.getElementById("formulario-compra");

  const checkout =
    document.getElementById("seccion-checkout");

  const tipoEntrega =
    document.getElementById("tipo-entrega");

  const metodoPago =
    document.getElementById("metodo-pago");

  const opcionesDespacho =
    document.getElementById("opciones-despacho");

  const opcionesRetiro =
    document.getElementById("opciones-retiro");

  const opcionesPunto =
    document.getElementById("opciones-punto");

  const opcionesCoordinar =
    document.getElementById("opciones-coordinar");

  const resumenFinal =
    document.getElementById("resumen-final");

  const subtotalFinal =
    document.getElementById("checkout-subtotal");

  const despachoFinal =
    document.getElementById("checkout-despacho");

  const totalFinal =
    document.getElementById("checkout-total");

  const botonVolver =
    document.getElementById("volver-carrito");

  const botonOnline =
    document.getElementById("finalizar-online");

  // =======================================
  // ELEMENTOS DE DATOS
  // =======================================

  const campoNombre =
    document.getElementById("cliente-nombre");

  const campoTelefono =
    document.getElementById("cliente-telefono");

  const campoEmail =
    document.getElementById("cliente-email");

  const direccion =
    document.getElementById("direccion-despacho");

  const comuna =
    document.getElementById("comuna-despacho");

  const referencias =
    document.getElementById("referencia-despacho");

  const modalidadDespacho =
    document.getElementById("modalidad-despacho");

  const lugarEncuentro =
    document.getElementById("lugar-encuentro");

  const horarioEncuentro =
    document.getElementById("horario-encuentro");

  const notas =
    document.getElementById("notas-pedido");

  // =======================================
  // FORMATO DE PRECIOS
  // =======================================

  function formatoPrecio(valor) {
    return "$" +
      Number(valor || 0).toLocaleString("es-CL") +
      " CLP";
  }

  // =======================================
  // OBTENER CARRITO
  // =======================================

  function obtenerCarrito() {
    return Array.isArray(carrito)
      ? carrito
      : [];
  }

  // =======================================
  // CALCULAR COMPRA
  // =======================================

  function calcularCompra() {
    const items = obtenerCarrito();

    let subtotal = 0;
    let subtotalPines = 0;
    let cantidadPines = 0;

    items.forEach(item => {
      const producto = item.producto;

      const cantidad =
        Number(item.cantidad) || 0;

      const precio =
        Number(producto.precio) || 0;

      subtotal += precio * cantidad;

      const categoria = String(
        producto.categoria || ""
      ).toLowerCase().normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      if (
        categoria === "pin" ||
        categoria === "pines"
      ) {
        cantidadPines += cantidad;
        subtotalPines += precio * cantidad;
      }
    });

    const grupos = Math.floor(cantidadPines / 3);
    const restantes = cantidadPines % 3;

    const precioPromocional =
      grupos * 5000 +
      restantes * 2000;

    const descuento = Math.max(
      0,
      subtotalPines - precioPromocional
    );

    return {
      subtotal,
      descuento,
      total: subtotal - descuento,
      cantidadPines
    };
  }

  // =======================================
  // ACTUALIZAR RESUMEN
  // =======================================

  function actualizarResumen() {
    if (!resumenFinal) return;

    const items = obtenerCarrito();
    const compra = calcularCompra();

    resumenFinal.replaceChildren();

    if (!items.length) {
      const mensaje = document.createElement("p");

      mensaje.textContent =
        "Tu carrito está vacío. 💗";

      resumenFinal.appendChild(mensaje);

    } else {
      items.forEach(item => {
        const linea = document.createElement("p");

        const precio =
          Number(item.producto.precio) || 0;

        const cantidad =
          Number(item.cantidad) || 0;

        linea.textContent =
          item.producto.nombre +
          " × " +
          cantidad +
          " = " +
          formatoPrecio(precio * cantidad);

        resumenFinal.appendChild(linea);
      });
    }

    // DESCUENTO

    if (compra.descuento > 0) {
      const descuento = document.createElement("p");

      descuento.textContent =
        "🎀 Descuento promoción de pines: -" +
        formatoPrecio(compra.descuento);

      resumenFinal.appendChild(descuento);
    }

    // SUBTOTAL ORIGINAL

    if (subtotalFinal) {
      subtotalFinal.textContent =
        formatoPrecio(compra.subtotal);
    }

    // DESPACHO

    if (despachoFinal) {
      despachoFinal.textContent =
        tipoEntrega?.value === "despacho"
          ? "Por pagar"
          : "Por coordinar";
    }

    // TOTAL CON DESCUENTO

    if (totalFinal) {
      totalFinal.textContent =
        formatoPrecio(compra.total);
    }
  }

  // =======================================
  // MOSTRAR OPCIONES DE ENTREGA
  // =======================================

  function actualizarOpcionesEntrega() {
    const tipo = tipoEntrega.value;

    if (opcionesDespacho) {
      opcionesDespacho.hidden =
        tipo !== "despacho";
    }

    if (opcionesPunto) {
      opcionesPunto.hidden =
        tipo !== "punto";
    }

    if (opcionesCoordinar) {
      opcionesCoordinar.hidden =
        tipo !== "coordinar";
    }

    // Esta opción no se utiliza en las
    // modalidades actuales del formulario.

    if (opcionesRetiro) {
      opcionesRetiro.hidden = true;
    }

    // CAMPOS OBLIGATORIOS

    if (direccion) {
      direccion.required =
        tipo === "despacho";
    }

    if (comuna) {
      comuna.required =
        tipo === "despacho";
    }

    if (lugarEncuentro) {
      lugarEncuentro.required =
        tipo === "punto";
    }
  }

  // =======================================
  // CAMBIAR ENTREGA
  // =======================================

  tipoEntrega?.addEventListener("change", () => {
    actualizarOpcionesEntrega();
    actualizarResumen();
  });

  // =======================================
  // ACTUALIZAR RESUMEN AUTOMÁTICAMENTE
  // =======================================

  window.addEventListener(
    "bonipuff:carrito-actualizado",
    actualizarResumen
  );

  // =======================================
  // VOLVER AL CARRITO
  // =======================================

  botonVolver?.addEventListener("click", () => {
    if (checkout) {
      checkout.hidden = true;
    }

    const panel =
      document.getElementById("panel-carrito");

    const overlay =
      document.getElementById("carrito-overlay");

    if (panel && overlay) {
      panel.hidden = false;
      overlay.hidden = false;

      panel.setAttribute("aria-hidden", "false");
    }

    panel?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });

  // =======================================
  // VALIDAR DATOS
  // =======================================

  function validarDatos() {
    if (!formulario.reportValidity()) {
      return false;
    }

    if (!obtenerCarrito().length) {
      alert(
        "Tu carrito está vacío. Agrega productos antes de continuar. 💗"
      );

      return false;
    }

    if (!tipoEntrega.value) {
      alert("Selecciona una modalidad de entrega.");
      tipoEntrega.focus();

      return false;
    }

    if (!metodoPago.value) {
      alert("Selecciona una forma de pago.");
      metodoPago.focus();

      return false;
    }

    if (metodoPago.value === "online") {
      alert(
        "El pago online todavía no está disponible. Selecciona coordinar pago por WhatsApp. 💗"
      );

      metodoPago.focus();

      return false;
    }

    return true;
  }

  // =======================================
  // GENERAR MENSAJE DE PEDIDO
  // =======================================

  function generarMensajePedido() {
    const items = obtenerCarrito();
    const compra = calcularCompra();

    const lineas = [];

    // ENCABEZADO

    lineas.push("🌸 *NUEVO PEDIDO BONIPUFF*");
    lineas.push("");
    lineas.push("👤 *DATOS DEL CLIENTE*");

    lineas.push(
      "Nombre: " + campoNombre.value.trim()
    );

    lineas.push(
      "Teléfono: " + campoTelefono.value.trim()
    );

    if (campoEmail.value.trim()) {
      lineas.push(
        "Correo: " + campoEmail.value.trim()
      );
    }

    // PRODUCTOS

    lineas.push("");
    lineas.push("🛍️ *PRODUCTOS DEL PEDIDO*");

    items.forEach(item => {
      const producto = item.producto;

      const cantidad =
        Number(item.cantidad) || 0;

      const precio =
        Number(producto.precio) || 0;

      lineas.push(
        "• " +
        producto.nombre +
        " × " +
        cantidad +
        " = " +
        formatoPrecio(precio * cantidad)
      );
    });

    // DESCUENTO

    if (compra.descuento > 0) {
      lineas.push("");

      lineas.push(
        "🎀 Descuento promoción de pines: -" +
        formatoPrecio(compra.descuento)
      );
    }

    // TOTALES

    lineas.push("");

    lineas.push(
      "Subtotal: " +
      formatoPrecio(compra.subtotal)
    );

    lineas.push(
      "Total con descuentos: " +
      formatoPrecio(compra.total)
    );

    lineas.push(
      "Despacho: Por coordinar / pagar según corresponda"
    );

    lineas.push("");
    lineas.push("🚚 *MODALIDAD DE ENTREGA*");

    // DESPACHO

    if (tipoEntrega.value === "despacho") {
      lineas.push("Modalidad: Despacho por pagar");

      lineas.push(
        "Dirección: " + direccion.value.trim()
      );

      lineas.push(
        "Comuna: " + comuna.value.trim()
      );

      if (referencias.value.trim()) {
        lineas.push(
          "Referencias: " + referencias.value.trim()
        );
      }

      lineas.push(
        "Costo: " +
        modalidadDespacho.selectedOptions[0].text
      );
    }

    // PUNTO DE ENCUENTRO

    if (tipoEntrega.value === "punto") {
      lineas.push("Modalidad: Punto de encuentro");

      lineas.push(
        "Lugar propuesto: " +
        lugarEncuentro.value.trim()
      );

      if (horarioEncuentro.value.trim()) {
        lineas.push(
          "Horario preferido: " +
          horarioEncuentro.value.trim()
        );
      }
    }

    // ENTREGA A CONVENIR

    if (tipoEntrega.value === "coordinar") {
      lineas.push("Modalidad: Entrega a convenir");

      lineas.push(
        "Pendiente de coordinación con el cliente."
      );
    }

    // PAGO

    lineas.push("");
    lineas.push("💳 *FORMA DE PAGO*");

    lineas.push(
      "Coordinar pago por WhatsApp"
    );

    // NOTAS

    if (notas.value.trim()) {
      lineas.push("");
      lineas.push("💌 *INFORMACIÓN ADICIONAL*");

      lineas.push(notas.value.trim());
    }

    // CIERRE

    lineas.push("");
    lineas.push(
      "¡Hola BONIPUFF! Quiero confirmar este pedido. 💗"
    );

    return lineas.join("\n");
  }

  // =======================================
  // FINALIZAR PEDIDO
  // =======================================

  formulario?.addEventListener("submit", event => {
    event.preventDefault();

    if (!validarDatos()) return;

    const mensaje = generarMensajePedido();

    const enlace =
      "https://wa.me/" +
      WHATSAPP +
      "?text=" +
      encodeURIComponent(mensaje);

    // ABRIR WHATSAPP

    window.location.href = enlace;
  });

  // =======================================
  // PAGO ONLINE TODAVÍA NO DISPONIBLE
  // =======================================

  if (botonOnline) {
    botonOnline.disabled = true;

    botonOnline.textContent =
      "💳 Pago online (próximamente)";
  }

  // =======================================
  // INICIALIZACIÓN
  // =======================================

  actualizarOpcionesEntrega();
  actualizarResumen();

  console.log(
    "BONIPUFF: Checkout iniciado correctamente 💗"
  );

})();
