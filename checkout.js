
/* =========================================
   BONIPUFF - CHECKOUT
   Supabase + Datos + Entrega + WhatsApp
========================================= */

(() => {
  "use strict";

  // =======================================
  // CONFIGURACIÓN
  // =======================================

  const WHATSAPP = "56988018038";

  let enviandoPedido = false;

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

  const botonEnviar =
    formulario?.querySelector('[type="submit"]');

  // =======================================
  // DATOS DEL CLIENTE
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
    return typeof carrito !== "undefined" &&
      Array.isArray(carrito)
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
      const producto = item.producto || {};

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

    if (compra.descuento > 0) {
      const descuento = document.createElement("p");

      descuento.textContent =
        "🎀 Descuento promoción de pines: -" +
        formatoPrecio(compra.descuento);

      resumenFinal.appendChild(descuento);
    }

    if (subtotalFinal) {
      subtotalFinal.textContent =
        formatoPrecio(compra.subtotal);
    }

    if (despachoFinal) {
      despachoFinal.textContent =
        tipoEntrega?.value === "despacho"
          ? "Por pagar"
          : "Por coordinar";
    }

    if (totalFinal) {
      totalFinal.textContent =
        formatoPrecio(compra.total);
    }
  }

  // =======================================
  // OPCIONES DE ENTREGA
  // =======================================

  function actualizarOpcionesEntrega() {
    if (!tipoEntrega) return;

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

    if (opcionesRetiro) {
      opcionesRetiro.hidden = true;
    }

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

  tipoEntrega?.addEventListener("change", () => {
    actualizarOpcionesEntrega();
    actualizarResumen();
  });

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
    if (!formulario || !formulario.reportValidity()) {
      return false;
    }

    if (!obtenerCarrito().length) {
      alert(
        "Tu carrito está vacío. Agrega productos antes de continuar. 💗"
      );

      return false;
    }

    if (!tipoEntrega?.value) {
      alert("Selecciona una modalidad de entrega.");
      tipoEntrega?.focus();

      return false;
    }

    if (!metodoPago?.value) {
      alert("Selecciona una forma de pago.");
      metodoPago?.focus();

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
  // GENERAR CÓDIGO DE PEDIDO
  // =======================================

  function generarCodigoPedido() {
    const fecha = new Date();

    const marcaTiempo =
      fecha.getTime().toString(36).toUpperCase();

    const aleatorio =
      Math.random().toString(36)
        .substring(2, 7).toUpperCase();

    return "BP-" + marcaTiempo + "-" + aleatorio;
  }

  // =======================================
  // PREPARAR PRODUCTOS PARA SUPABASE
  // =======================================

  function prepararProductos() {
    return obtenerCarrito().map(item => {
      const producto = item.producto || {};

      const cantidad =
        Number(item.cantidad) || 0;

      const precio =
        Number(producto.precio) || 0;

      return {
        producto_id: producto.id ?? null,
        nombre: String(producto.nombre || ""),
        categoria: String(producto.categoria || ""),
        precio_unitario: precio,
        cantidad: cantidad,
        subtotal: precio * cantidad
      };
    });
  }

  // =======================================
  // PREPARAR DATOS DE ENTREGA
  // =======================================

  function prepararDatosEntrega() {
    const datos = {
      direccion: "",
      comuna: "",
      referencias: "",
      modalidad_despacho: "",
      lugar_encuentro: "",
      horario_encuentro: ""
    };

    if (tipoEntrega.value === "despacho") {
      datos.direccion = direccion?.value.trim() || "";
      datos.comuna = comuna?.value.trim() || "";

      datos.referencias =
        referencias?.value.trim() || "";

      datos.modalidad_despacho =
        modalidadDespacho?.selectedOptions?.[0]?.text || "";
    }

    if (tipoEntrega.value === "punto") {
      datos.lugar_encuentro =
        lugarEncuentro?.value.trim() || "";

      datos.horario_encuentro =
        horarioEncuentro?.value.trim() || "";
    }

    return datos;
  }

  // =======================================
  // CONSTRUIR PEDIDO PARA SUPABASE
  // =======================================

  function construirPedido() {
    const compra = calcularCompra();

    return {
      codigo_pedido: generarCodigoPedido(),

      cliente_nombre:
        campoNombre.value.trim(),

      cliente_telefono:
        campoTelefono.value.trim(),

      cliente_email:
        campoEmail.value.trim() || null,

      productos:
        prepararProductos(),

      subtotal:
        compra.subtotal,

      descuento:
        compra.descuento,

      total:
        compra.total,

      modalidad_entrega:
        tipoEntrega.value,

      datos_entrega:
        prepararDatosEntrega(),

      metodo_pago:
        metodoPago.value,

      notas:
        notas?.value.trim() || null,

      estado:
        "pendiente"
    };
  }

  // =======================================
  // GUARDAR PEDIDO EN SUPABASE
  // =======================================

  async function guardarPedido(pedido) {
    if (typeof db === "undefined" || !db) {
      throw new Error(
        "No se encontró la conexión con Supabase. Revisa app.js."
      );
    }

    const { error } = await db
      .from("pedidos")
      .insert(pedido);

    if (error) {
      console.error(
        "BONIPUFF - Error al guardar pedido:",
        error
      );

      throw error;
    }

    return true;
  }

  // =======================================
  // GENERAR MENSAJE DE WHATSAPP
  // =======================================

  function generarMensajePedido(codigoPedido) {
    const items = obtenerCarrito();
    const compra = calcularCompra();

    const lineas = [];

    lineas.push("🌸 *NUEVO PEDIDO BONIPUFF*");
    lineas.push("");
    lineas.push("🎫 Código: " + codigoPedido);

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

    if (compra.descuento > 0) {
      lineas.push("");

      lineas.push(
        "🎀 Descuento promoción de pines: -" +
        formatoPrecio(compra.descuento)
      );
    }

    lineas.push("");

    lineas.push(
      "Subtotal: " +
      formatoPrecio(compra.subtotal)
    );

    lineas.push(
      "Total con descuentos: " +
      formatoPrecio(compra.total)
    );

    lineas.push("");
    lineas.push("🚚 *MODALIDAD DE ENTREGA*");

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

    if (tipoEntrega.value === "coordinar") {
      lineas.push("Modalidad: Entrega a convenir");

      lineas.push(
        "Pendiente de coordinación con el cliente."
      );
    }

    lineas.push("");
    lineas.push("💳 *FORMA DE PAGO*");

    lineas.push(
      "Coordinar pago por WhatsApp"
    );

    if (notas.value.trim()) {
      lineas.push("");
      lineas.push("💌 *INFORMACIÓN ADICIONAL*");

      lineas.push(notas.value.trim());
    }

    lineas.push("");
    lineas.push(
      "¡Hola BONIPUFF! Quiero confirmar este pedido. 💗"
    );

    return lineas.join("\n");
  }

  // =======================================
  // FINALIZAR COMPRA
  // =======================================

  formulario?.addEventListener("submit", async event => {
    event.preventDefault();

    if (enviandoPedido) return;

    if (!validarDatos()) return;

    enviandoPedido = true;

    const textoOriginal =
      botonEnviar?.textContent;

    if (botonEnviar) {
      botonEnviar.disabled = true;
      botonEnviar.textContent =
        "Guardando pedido... 💗";
    }

    try {
      // 1. CONSTRUIR PEDIDO

      const pedido = construirPedido();

      // 2. GUARDAR EN SUPABASE

      await guardarPedido(pedido);

      console.log(
        "BONIPUFF: Pedido registrado correctamente:",
        pedido.codigo_pedido
      );

      // 3. GENERAR MENSAJE

      const mensaje = generarMensajePedido(
        pedido.codigo_pedido
      );

      const enlace =
        "https://wa.me/" +
        WHATSAPP +
        "?text=" +
        encodeURIComponent(mensaje);

      // 4. ABRIR WHATSAPP SOLO SI SE GUARDÓ

      window.location.assign(enlace);

    } catch (error) {
      console.error(
        "BONIPUFF - No se pudo finalizar el pedido:",
        error
      );

      alert(
        "No pudimos registrar tu pedido en este momento. 💗\n\n" +
        "Tus productos siguen en el carrito. Inténtalo nuevamente o contáctanos por WhatsApp."
      );

      enviandoPedido = false;

      if (botonEnviar) {
        botonEnviar.disabled = false;
        botonEnviar.textContent =
          textoOriginal || "Finalizar pedido";
      }
    }
  });

  // =======================================
  // PAGO ONLINE NO DISPONIBLE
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
    "BONIPUFF: Checkout conectado y preparado 💗"
  );

})();
