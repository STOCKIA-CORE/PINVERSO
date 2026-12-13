

// ======================================
// BONIPUFF - CHECKOUT Y FINALIZACIÓN
// Versión actualizada
// ======================================

// ======================================
// ELEMENTOS DEL CHECKOUT
// ======================================

const formularioCompra =
  document.getElementById("formulario-compra");

const tipoEntrega =
  document.getElementById("tipo-entrega");

const metodoPago =
  document.getElementById("metodo-pago");

const opcionesDespacho =
  document.getElementById("opciones-despacho");

const opcionesPunto =
  document.getElementById("opciones-punto");

const opcionesCoordinar =
  document.getElementById("opciones-coordinar");

const botonVolverCarrito =
  document.getElementById("volver-carrito");

const botonContinuarCheckout =
  document.getElementById("continuar-compra");

// ======================================
// IDENTIFICAR PINES
// ======================================

function esPinCheckout(producto) {

  if (typeof esPin === "function") {
    return esPin(producto);
  }

  const categoria = String(
    producto.categoria || ""
  ).toLowerCase();

  return categoria.includes("pin");
}

// ======================================
// CALCULAR PROMOCIÓN
// ======================================

function obtenerPromocionCheckout(
  cantidadPines,
  subtotalPines
) {

  if (typeof calcularPromocionPines === "function") {

    return calcularPromocionPines(
      cantidadPines,
      subtotalPines
    );
  }

  const grupos = Math.floor(cantidadPines / 3);

  const descuento = Math.min(
    subtotalPines,
    grupos * 1000
  );

  return {
    grupos,
    descuento
  };
}

// ======================================
// MOSTRAR OPCIONES DE ENTREGA
// ======================================

function actualizarOpcionesEntrega() {

  if (!tipoEntrega) return;

  const entrega = tipoEntrega.value;

  if (opcionesDespacho) {
    opcionesDespacho.hidden =
      entrega !== "despacho";
  }

  if (opcionesPunto) {
    opcionesPunto.hidden =
      entrega !== "punto";
  }

  if (opcionesCoordinar) {
    opcionesCoordinar.hidden =
      entrega !== "coordinar";
  }

  const direccion =
    document.getElementById("direccion-despacho");

  const comuna =
    document.getElementById("comuna-despacho");

  const lugar =
    document.getElementById("lugar-encuentro");

  if (direccion) {
    direccion.required =
      entrega === "despacho";
  }

  if (comuna) {
    comuna.required =
      entrega === "despacho";
  }

  if (lugar) {
    lugar.required =
      entrega === "punto";
  }
}

if (tipoEntrega) {

  tipoEntrega.addEventListener(
    "change",
    actualizarOpcionesEntrega
  );
}

// ======================================
// CALCULAR TOTALES
// ======================================

function calcularTotalesCheckout() {

  let subtotal = 0;
  let cantidadPines = 0;
  let subtotalPines = 0;

  carrito.forEach(item => {

    const producto = item.producto;

    const cantidad =
      Number(item.cantidad) || 0;

    const precio =
      Number(producto.precio) || 0;

    const totalProducto =
      precio * cantidad;

    subtotal += totalProducto;

    if (esPinCheckout(producto)) {

      cantidadPines += cantidad;

      subtotalPines += totalProducto;
    }
  });

  const promocion = obtenerPromocionCheckout(
    cantidadPines,
    subtotalPines
  );

  const descuento = Math.max(
    0,
    Math.min(
      subtotal,
      Number(promocion.descuento) || 0
    )
  );

  const total = subtotal - descuento;

  return {
    subtotal,
    cantidadPines,
    subtotalPines,
    descuento,
    grupos: Number(promocion.grupos) || 0,
    total
  };
}

// ======================================
// RESUMEN DE COMPRA
// ======================================

function actualizarResumenCheckout() {

  const resumen =
    document.getElementById("resumen-final");

  if (!resumen) return;

  resumen.replaceChildren();

  const totales = calcularTotalesCheckout();

  // PRODUCTOS

  carrito.forEach(item => {

    const producto = item.producto;

    const cantidad =
      Number(item.cantidad) || 0;

    const precio =
      Number(producto.precio) || 0;

    const linea = document.createElement("p");

    linea.textContent =
      producto.nombre +
      " × " + cantidad +
      " — " +
      formatoPrecio(precio * cantidad);

    resumen.appendChild(linea);
  });

  // SUBTOTAL

  const subtotalLinea =
    document.createElement("p");

  subtotalLinea.textContent =
    "Subtotal productos: " +
    formatoPrecio(totales.subtotal);

  resumen.appendChild(subtotalLinea);

  // DESCUENTO

  if (totales.descuento > 0) {

    const descuentoLinea =
      document.createElement("p");

    descuentoLinea.className =
      "descuento-checkout";

    descuentoLinea.textContent =
      "🎀 Descuento promoción de pines: -" +
      formatoPrecio(totales.descuento);

    resumen.appendChild(descuentoLinea);
  }

  // MENSAJE PROMOCIÓN

  if (totales.grupos > 0) {

    const mensaje =
      document.createElement("p");

    mensaje.textContent =
      "💗 " + totales.grupos +
      " promoción(es) de 3 pines por $5.000 aplicada(s).";

    resumen.appendChild(mensaje);
  }

  // TOTAL PRODUCTOS

  const totalLinea =
    document.createElement("p");

  totalLinea.className =
    "total-checkout-resumen";

  totalLinea.textContent =
    "Total productos: " +
    formatoPrecio(totales.total);

  resumen.appendChild(totalLinea);

  // VALORES DEL CHECKOUT

  const subtotalElemento =
    document.getElementById("checkout-subtotal");

  const descuentoElemento =
    document.getElementById("checkout-descuento");

  const despachoElemento =
    document.getElementById("checkout-despacho");

  const totalElemento =
    document.getElementById("checkout-total");

  if (subtotalElemento) {
    subtotalElemento.textContent =
      formatoPrecio(totales.subtotal);
  }

  if (descuentoElemento) {
    descuentoElemento.textContent =
      "-" + formatoPrecio(totales.descuento);
  }

  if (despachoElemento) {
    despachoElemento.textContent =
      carrito.length > 0
        ? "Por coordinar"
        : "$0 CLP";
  }

  if (totalElemento) {
    totalElemento.textContent =
      formatoPrecio(totales.total);
  }

  return totales;
}

// ======================================
// CONTINUAR AL CHECKOUT
// ======================================

if (botonContinuarCheckout) {

  botonContinuarCheckout.addEventListener(
    "click",
    () => {

      if (!carrito || carrito.length === 0) {

        alert("Tu carrito está vacío. 💗");

        return;
      }

      actualizarResumenCheckout();

      actualizarOpcionesEntrega();
    }
  );
}

// ======================================
// ACTUALIZAR RESUMEN
// ======================================

if (formularioCompra) {

  formularioCompra.addEventListener(
    "input",
    actualizarResumenCheckout
  );
}

// ======================================
// VOLVER AL CARRITO
// ======================================

if (botonVolverCarrito) {

  botonVolverCarrito.addEventListener(
    "click",
    () => {

      const checkout =
        document.getElementById("seccion-checkout");

      if (checkout) {
        checkout.hidden = true;
      }

      abrirCarrito();
    }
  );
}

// ======================================
// PREPARAR PEDIDO PARA WHATSAPP
// ======================================

if (formularioCompra) {

  formularioCompra.addEventListener(
    "submit",
    event => {

      event.preventDefault();

      // VALIDAR CARRITO

      if (!carrito || carrito.length === 0) {

        alert("Tu carrito está vacío. 💗");

        return;
      }

      // VALIDAR FORMULARIO

      if (!formularioCompra.reportValidity()) {
        return;
      }

      // VALIDAR PAGO

      const pago = metodoPago?.value;

      if (pago === "online") {

        alert(
          "El pago online todavía no está disponible. " +
          "Selecciona coordinar pago por WhatsApp. 💗"
        );

        return;
      }

      if (pago !== "whatsapp") {

        alert("Selecciona un método de pago.");

        return;
      }

      // VALIDAR ENTREGA

      const entrega = tipoEntrega?.value;

      if (
        !["despacho", "punto", "coordinar"].includes(entrega)
      ) {

        alert("Selecciona una modalidad de entrega.");

        return;
      }

      // DATOS CLIENTE

      const nombre =
        document.getElementById("cliente-nombre")
          ?.value.trim() || "";

      const telefono =
        document.getElementById("cliente-telefono")
          ?.value.trim() || "";

      const email =
        document.getElementById("cliente-email")
          ?.value.trim() || "";

      const notas =
        document.getElementById("notas-pedido")
          ?.value.trim() || "";

      // TOTALES

      const totales = calcularTotalesCheckout();

      // INICIO MENSAJE

      let mensaje =
        "🌸 *NUEVO PEDIDO BONIPUFF* 🌸\n\n";

      // DATOS CLIENTE

      mensaje += "👤 *DATOS DEL CLIENTE*\n";

      mensaje += "Nombre: " + nombre + "\n";

      mensaje += "Teléfono: " + telefono + "\n";

      if (email) {
        mensaje += "Correo: " + email + "\n";
      }

      // PRODUCTOS

      mensaje += "\n🛍️ *PRODUCTOS*\n";

      carrito.forEach(item => {

        const producto = item.producto;

        const cantidad =
          Number(item.cantidad) || 0;

        const precio =
          Number(producto.precio) || 0;

        mensaje +=
          "• " + producto.nombre +
          " × " + cantidad +
          " = " +
          formatoPrecio(precio * cantidad) +
          "\n";
      });

      // SUBTOTAL Y DESCUENTO

      mensaje +=
        "\nSubtotal productos: " +
        formatoPrecio(totales.subtotal) +
        "\n";

      if (totales.descuento > 0) {

        mensaje +=
          "🎀 Descuento promoción pines: -" +
          formatoPrecio(totales.descuento) +
          "\n";
      }

      if (totales.grupos > 0) {

        mensaje +=
          "Promociones aplicadas: " +
          totales.grupos +
          " grupo(s) de 3 pines por $5.000\n";
      }

      mensaje +=
        "Total productos: " +
        formatoPrecio(totales.total) +
        "\n";

      mensaje +=
        "Despacho: Por coordinar (no incluido)\n";

      mensaje +=
        "💗 *TOTAL A PAGAR: " +
        formatoPrecio(totales.total) +
        "*\n";
      <div class="checkout-total-line">

  <span>Subtotal productos</span>

  <strong id="checkout-subtotal">$0 CLP</strong>

</div>

<div class="checkout-total-line">

  <span>Descuento</span>

  <strong id="checkout-descuento">$0 CLP</strong>

</div>

<div class="checkout-total-line">

  <span>Despacho</span>

  <strong id="checkout-despacho">Por coordinar</strong>

</div>

<div class="checkout-total-line total-final">

  <span>Total</span>

  <strong id="checkout-total">$0 CLP</strong>

</div>

      // DATOS ENTREGA

      mensaje += "\n🚚 *ENTREGA*\n";

      if (entrega === "despacho") {

        mensaje +=
          "Modalidad: Despacho por pagar\n";

        mensaje +=
          "Dirección: " +
          document.getElementById("direccion-despacho")
            .value.trim() +
          "\n";

        mensaje +=
          "Comuna: " +
          document.getElementById("comuna-despacho")
            .value.trim() +
          "\n";

        mensaje +=
          "Referencias: " +
          (
            document.getElementById("referencia-despacho")
              ?.value.trim() || "Sin referencias"
          ) +
          "\n";
      }

      if (entrega === "punto") {

        mensaje +=
          "Modalidad: Punto de encuentro\n";

        mensaje +=
          "Lugar: " +
          document.getElementById("lugar-encuentro")
            .value.trim() +
          "\n";

        mensaje +=
          "Horario: " +
          (
            document.getElementById("horario-encuentro")
              ?.value.trim() || "Por coordinar"
          ) +
          "\n";
      }

      if (entrega === "coordinar") {

        mensaje +=
          "Modalidad: Entrega a convenir\n";
      }

      // PAGO

      mensaje += "\n💳 *PAGO*\n";

      mensaje +=
        "Coordinar pago por WhatsApp\n";

      // NOTAS

      if (notas) {

        mensaje +=
          "\n💌 *NOTAS DEL PEDIDO*\n";

        mensaje += notas + "\n";
      }

      // FINAL

      mensaje +=
        "\n¡Gracias por elegir BONIPUFF! 🐱💗";

      // ABRIR WHATSAPP

      const numeroWhatsApp = "56988018038";

      const url =
        "https://wa.me/" +
        numeroWhatsApp +
        "?text=" +
        encodeURIComponent(mensaje);

      window.open(url, "_blank");
    }
  );
}

// ======================================
// INICIALIZAR CHECKOUT
// ======================================

actualizarOpcionesEntrega();

actualizarResumenCheckout();

console.log(
  "BONIPUFF: Checkout actualizado correctamente 💗"
);

// ======================================
// MOSTRAR OPCIONES DE ENTREGA
// ======================================

function actualizarOpcionesEntrega() {
  const entrega = tipoEntrega.value;

  opcionesDespacho.hidden = entrega !== "despacho";
  opcionesPunto.hidden = entrega !== "punto";
  opcionesCoordinar.hidden = entrega !== "coordinar";

  const direccion =
    document.getElementById("direccion-despacho");

  const comuna =
    document.getElementById("comuna-despacho");

  const lugar =
    document.getElementById("lugar-encuentro");

  if (direccion) {
    direccion.required = entrega === "despacho";
  }

  if (comuna) {
    comuna.required = entrega === "despacho";
  }

  if (lugar) {
    lugar.required = entrega === "punto";
  }
}

tipoEntrega.addEventListener(
  "change",
  actualizarOpcionesEntrega
);

// ======================================
// RESUMEN DE COMPRA
// ======================================

function actualizarResumenCheckout() {
  const resumen =
    document.getElementById("resumen-final");

  if (!resumen) return;

  resumen.replaceChildren();

  let subtotal = 0;
  let cantidadPines = 0;
  let subtotalPines = 0;

  carrito.forEach(item => {
    const producto = item.producto;
    const cantidad = Number(item.cantidad);
    const precio = Number(producto.precio) || 0;

    subtotal += precio * cantidad;

    if (esPin(producto)) {
      cantidadPines += cantidad;
      subtotalPines += precio * cantidad;
    }

    const linea = document.createElement("p");

    linea.textContent =
      producto.nombre +
      " × " + cantidad +
      " — " + formatoPrecio(precio * cantidad);

    resumen.appendChild(linea);
  });

  const promocion = calcularPromocionPines(
    cantidadPines,
    subtotalPines
  );

  const totalFinal = subtotal - promocion.descuento;

  // MOSTRAR DESCUENTO

  if (promocion.descuento > 0) {
    const descuento = document.createElement("p");

    descuento.className = "descuento-checkout";

    descuento.textContent =
      "🎀 Descuento promoción de pines: -" +
      formatoPrecio(promocion.descuento);

    resumen.appendChild(descuento);
  }

  // MOSTRAR MENSAJE DE PROMOCIÓN

  if (cantidadPines > 0 && promocion.grupos > 0) {
    const mensaje = document.createElement("p");

    mensaje.textContent =
      "💗 " + promocion.grupos +
      " promoción(es) de 3 pines por $5.000 aplicada(s).";

    resumen.appendChild(mensaje);
  }

  // ACTUALIZAR VALORES

  document.getElementById("checkout-subtotal").textContent =
    formatoPrecio(totalFinal);

  document.getElementById("checkout-despacho").textContent =
    carrito.length > 0 ? "Por coordinar" : "$0 CLP";

  document.getElementById("checkout-total").textContent =
    formatoPrecio(totalFinal);
}

// ======================================
// ABRIR CHECKOUT Y ACTUALIZAR RESUMEN
// ======================================

const botonContinuarCheckout =
  document.getElementById("continuar-compra");

if (botonContinuarCheckout) {
  botonContinuarCheckout.addEventListener("click", () => {
    actualizarResumenCheckout();
    actualizarOpcionesEntrega();
  });
}

// ======================================
// ACTUALIZAR RESUMEN AL CAMBIAR DATOS
// ======================================

if (formularioCompra) {
  formularioCompra.addEventListener("input", () => {
    actualizarResumenCheckout();
  });
}

// ======================================
// VOLVER AL CARRITO
// ======================================

if (botonVolverCarrito) {
  botonVolverCarrito.addEventListener("click", () => {
    const checkout =
      document.getElementById("seccion-checkout");

    checkout.hidden = true;

    abrirCarrito();
  });
}

// ======================================
// PREPARAR PEDIDO PARA WHATSAPP
// ======================================

if (formularioCompra) {
  formularioCompra.addEventListener("submit", event => {
    event.preventDefault();

    if (carrito.length === 0) {
      alert("Tu carrito está vacío. 💗");
      return;
    }

    if (!formularioCompra.reportValidity()) {
      return;
    }

    const pago = metodoPago.value;

    if (pago === "online") {
      alert(
        "El pago online todavía no está disponible. " +
        "Selecciona coordinar pago por WhatsApp. 💗"
      );
      return;
    }

    if (pago !== "whatsapp") {
      alert("Selecciona un método de pago.");
      return;
    }

    const nombre =
      document.getElementById("cliente-nombre").value.trim();

    const telefono =
      document.getElementById("cliente-telefono").value.trim();

    const email =
      document.getElementById("cliente-email").value.trim();

    const entrega = tipoEntrega.value;

    const notas =
      document.getElementById("notas-pedido").value.trim();

    let subtotal = 0;
    let cantidadPines = 0;
    let subtotalPines = 0;

    let mensaje =
      "🌸 *NUEVO PEDIDO BONIPUFF* 🌸\n\n";

    mensaje += "👤 *DATOS DEL CLIENTE*\n";
    mensaje += "Nombre: " + nombre + "\n";
    mensaje += "Teléfono: " + telefono + "\n";

    if (email) {
      mensaje += "Correo: " + email + "\n";
    }

    mensaje += "\n🛍️ *PRODUCTOS*\n";

    carrito.forEach(item => {
      const producto = item.producto;
      const cantidad = Number(item.cantidad);
      const precio = Number(producto.precio) || 0;

      subtotal += precio * cantidad;

      if (esPin(producto)) {
        cantidadPines += cantidad;
        subtotalPines += precio * cantidad;
      }

      mensaje +=
        "• " + producto.nombre +
        " × " + cantidad +
        " = " + formatoPrecio(precio * cantidad) +
        "\n";
    });

    const promocion = calcularPromocionPines(
      cantidadPines,
      subtotalPines
    );

    const totalFinal = subtotal - promocion.descuento;

    if (promocion.descuento > 0) {
      mensaje +=
        "\n🎀 Descuento promoción pines: -" +
        formatoPrecio(promocion.descuento) + "\n";
    }

    mensaje +=
      "\nSubtotal productos: " +
      formatoPrecio(totalFinal) + "\n";

    mensaje += "Despacho: Por coordinar\n";

    mensaje +=
      "💗 *TOTAL: " +
      formatoPrecio(totalFinal) + "*\n";

    // DATOS DE ENTREGA

    mensaje += "\n🚚 *ENTREGA*\n";

    if (entrega === "despacho") {
      mensaje += "Modalidad: Despacho por pagar\n";

      mensaje +=
        "Dirección: " +
        document.getElementById("direccion-despacho").value +
        "\n";

      mensaje +=
        "Comuna: " +
        document.getElementById("comuna-despacho").value +
        "\n";

      mensaje +=
        "Referencias: " +
        (document.getElementById("referencia-despacho").value || "Sin referencias") +
        "\n";
    }

    if (entrega === "punto") {
      mensaje += "Modalidad: Punto de encuentro\n";

      mensaje +=
        "Lugar: " +
        document.getElementById("lugar-encuentro").value +
        "\n";

      mensaje +=
        "Horario: " +
        (document.getElementById("horario-encuentro").value || "Por coordinar") +
        "\n";
    }

    if (entrega === "coordinar") {
      mensaje += "Modalidad: Entrega a convenir\n";
    }

    mensaje += "\n💳 *PAGO*\n";
    mensaje += "Coordinar pago por WhatsApp\n";

    if (notas) {
      mensaje += "\n💌 *NOTAS DEL PEDIDO*\n";
      mensaje += notas + "\n";
    }

    mensaje +=
      "\n¡Gracias por elegir BONIPUFF! 🐱💗";

    const numeroWhatsApp = "56988018038";

    const url =
      "https://wa.me/" +
      numeroWhatsApp +
      "?text=" +
      encodeURIComponent(mensaje);

    window.open(url, "_blank");
  });
}

// ======================================
// INICIALIZAR CHECKOUT
// ======================================

actualizarOpcionesEntrega();
actualizarResumenCheckout();

console.log("BONIPUFF: Checkout conectado correctamente 💗");
