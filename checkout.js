
// ======================================
// BONIPUFF - CHECKOUT Y FINALIZACIÓN
// ======================================

(() => {
  "use strict";

  const WHATSAPP_CHECKOUT = "56988018038";

  // ELEMENTOS DEL CHECKOUT

  const formulario = document.getElementById("formulario-compra");

  const seccionCheckout =
    document.getElementById("seccion-checkout");

  const tipoEntrega = document.getElementById("tipo-entrega");

  const opcionesDespacho =
    document.getElementById("opciones-despacho");

  const opcionesRetiro =
    document.getElementById("opciones-retiro");

  const opcionesPunto =
    document.getElementById("opciones-punto");

  const opcionesCoordinar =
    document.getElementById("opciones-coordinar");

  const metodoPago = document.getElementById("metodo-pago");

  const resumenFinal = document.getElementById("resumen-final");

  const checkoutSubtotal =
    document.getElementById("checkout-subtotal");

  const checkoutDespacho =
    document.getElementById("checkout-despacho");

  const checkoutTotal =
    document.getElementById("checkout-total");

  const botonVolver =
    document.getElementById("volver-carrito");

  const botonOnline =
    document.getElementById("finalizar-online");

  // FORMATO DE PRECIOS

  function precioCheckout(valor) {
    return "$" +
      Number(valor || 0).toLocaleString("es-CL") +
      " CLP";
  }

  // OBTENER CARRITO

  function obtenerCarrito() {
    return Array.isArray(window.carrito)
      ? window.carrito
      : [];
  }

  // CALCULAR TOTALES

  function calcularTotales() {
    const items = obtenerCarrito();

    let subtotal = 0;
    let subtotalPines = 0;
    let cantidadPines = 0;

    items.forEach(item => {
      const producto = item.producto;
      const cantidad = Number(item.cantidad) || 0;
      const precio = Number(producto.precio) || 0;

      subtotal += precio * cantidad;

      const categoria = String(
        producto.categoria || ""
      ).toLowerCase().normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      if (categoria === "pin" || categoria === "pines") {
        cantidadPines += cantidad;
        subtotalPines += precio * cantidad;
      }
    });

    const grupos = Math.floor(cantidadPines / 3);
    const restantes = cantidadPines % 3;

    const precioPromocional =
      grupos * 5000 + restantes * 2000;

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

  // MOSTRAR RESUMEN

  function actualizarResumenCheckout() {
    if (!resumenFinal) return;

    const items = obtenerCarrito();
    const totales = calcularTotales();

    resumenFinal.replaceChildren();

    if (!items.length) {
      resumenFinal.textContent =
        "Tu carrito está vacío. 💗";
    } else {
      items.forEach(item => {
        const producto = item.producto;
        const cantidad = Number(item.cantidad) || 0;
        const precio = Number(producto.precio) || 0;

        const linea = document.createElement("p");

        linea.textContent =
          producto.nombre +
          " × " + cantidad +
          " — " + precioCheckout(precio * cantidad);

        resumenFinal.appendChild(linea);
      });
    }

    if (totales.descuento > 0) {
      const descuento = document.createElement("p");

      descuento.textContent =
        "🎀 Descuento promoción de pines: -" +
        precioCheckout(totales.descuento);

      resumenFinal.appendChild(descuento);
    }

    if (checkoutSubtotal) {
      checkoutSubtotal.textContent =
        precioCheckout(totales.total);
    }

    if (checkoutDespacho) {
      checkoutDespacho.textContent =
        tipoEntrega.value === "despacho"
          ? "Por pagar"
          : "Por coordinar";
    }

    if (checkoutTotal) {
      checkoutTotal.textContent =
        precioCheckout(totales.total);
    }
  }

  // MOSTRAR OPCIONES SEGÚN ENTREGA

  function actualizarOpcionesEntrega() {
    const tipo = tipoEntrega.value;

    opcionesDespacho.hidden = tipo !== "despacho";
    opcionesRetiro.hidden = false;
    opcionesPunto.hidden = tipo !== "punto";
    opcionesCoordinar.hidden = tipo !== "coordinar";

    // El retiro se coordina dentro de la opción
    // de punto acordado o entrega a convenir.
    opcionesRetiro.hidden = true;

    const direccion =
      document.getElementById("direccion-despacho");

    const comuna =
      document.getElementById("comuna-despacho");

    const lugar =
      document.getElementById("lugar-encuentro");

    direccion.required = tipo === "despacho";
    comuna.required = tipo === "despacho";
    lugar.required = tipo === "punto";
  }

  tipoEntrega.addEventListener(
    "change",
    () => {
      actualizarOpcionesEntrega();
      actualizarResumenCheckout();
    }
  );

  // ACTUALIZAR AL CAMBIAR EL CARRITO

  window.addEventListener(
    "bonipuff:carrito-actualizado",
    actualizarResumenCheckout
  );

  // ACTUALIZAR AL ABRIR CHECKOUT

  if (seccionCheckout) {
    actualizarResumenCheckout();
  }

  // VOLVER AL CARRITO

  if (botonVolver) {
    botonVolver.addEventListener("click", () => {
      seccionCheckout.hidden = true;

      const panel = document.getElementById(
        "panel-carrito"
      );

      const overlay = document.getElementById(
        "carrito-overlay"
      );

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
  }

  // GENERAR PEDIDO PARA WHATSAPP

  function generarMensajePedido() {
    const items = obtenerCarrito();
    const totales = calcularTotales();

    const nombre =
      document.getElementById("cliente-nombre").value.trim();

    const telefono =
      document.getElementById("cliente-telefono").value.trim();

    const email =
      document.getElementById("cliente-email").value.trim();

    const entrega = tipoEntrega.value;
    const pago = metodoPago.value;

    const lineas = [];

    lineas.push("🌸 *NUEVO PEDIDO BONIPUFF*");
    lineas.push("");
    lineas.push("👤 *DATOS DEL CLIENTE*");
    lineas.push("Nombre: " + nombre);
    lineas.push("Teléfono: " + telefono);

    if (email) {
      lineas.push("Correo: " + email);
    }

    lineas.push("");
    lineas.push("🛍️ *PRODUCTOS*");

    items.forEach(item => {
      const producto = item.producto;

      lineas.push(
        "• " + producto.nombre +
        " x" + item.cantidad +
        " = " +
        precioCheckout(
          Number(producto.precio) *
          Number(item.cantidad)
        )
      );
    });

    if (totales.descuento > 0) {
      lineas.push("");
      lineas.push(
        "🎀 Descuento de pines: -" +
        precioCheckout(totales.descuento)
      );
    }

    lineas.push("");
    lineas.push(
      "Subtotal productos: " +
      precioCheckout(totales.total)
    );

    lineas.push(
      "Total sin despacho: " +
      precioCheckout(totales.total)
    );

    lineas.push("");
    lineas.push("🚚 *ENTREGA*");

    if (entrega === "despacho") {
      lineas.push("Modalidad: Despacho por pagar");

      lineas.push(
        "Dirección: " +
        document.getElementById("direccion-despacho").value
      );

      lineas.push(
        "Comuna: " +
        document.getElementById("comuna-despacho").value
      );

      lineas.push(
        "Referencias: " +
        document.getElementById("referencia-despacho").value.trim()
      );

      lineas.push(
        "Cotización: " +
        document.getElementById("modalidad-despacho").selectedOptions[0].text
      );

    } else if (entrega === "punto") {
      lineas.push("Modalidad: Punto de encuentro");

      lineas.push(
        "Lugar: " +
        document.getElementById("lugar-encuentro").value
      );

      lineas.push(
        "Horario: " +
        document.getElementById("horario-encuentro").value
      );

    } else {
      lineas.push("Modalidad: Entrega a convenir");
    }

    lineas.push("");
    lineas.push("💳 *PAGO*");

    lineas.push(
      pago === "whatsapp"
        ? "Coordinar pago por WhatsApp"
        : "Consulta de pago online"
    );

    const notas =
      document.getElementById("notas-pedido").value.trim();

    if (notas) {
      lineas.push("");
      lineas.push("💌 *NOTAS*");
      lineas.push(notas);
    }

    lineas.push("");
    lineas.push(
      "¡Hola BONIPUFF! Quiero confirmar este pedido. 💗"
    );

    return lineas.join("\n");
  }

  // FINALIZAR PEDIDO

  formulario.addEventListener("submit", event => {
    event.preventDefault();

    const items = obtenerCarrito();

    if (!items.length) {
      alert("Tu carrito está vacío. 💗");
      return;
    }

    if (!formulario.reportValidity()) return;

    const mensaje = generarMensajePedido();

    const url =
      "https://wa.me/" +
      WHATSAPP_CHECKOUT +
      "?text=" +
      encodeURIComponent(mensaje);

    window.location.href = url;
  });

  // PAGO ONLINE DESHABILITADO

  if (botonOnline) {
    botonOnline.disabled = true;
    botonOnline.textContent =
      "💳 Pago online (próximamente)";
  }

  // INICIALIZAR

  actualizarOpcionesEntrega();
  actualizarResumenCheckout();

  console.log("BONIPUFF: Checkout funcionando 💗");

})();
