
// ======================================
// BONIPUFF - CHECKOUT Y FINALIZACIÓN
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
