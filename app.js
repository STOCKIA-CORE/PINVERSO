
// ======================================
// BONIPUFF - CATÁLOGO PÚBLICO
// ======================================

const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";

const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
console.log("BONIPUFF: JavaScript está funcionando");
const contenedor = document.getElementById("productos");
const buscador = document.getElementById("buscador-productos");
const filtros = document.getElementById("filtros-catalogo");
const contenedorDestacados = document.getElementById("productos-destacados");
const WHATSAPP = "56988018038";

let productos = [];
let categoriaActual = "todos";
let colecciones = [];
let coleccionActual = "todas";

const contenedorColecciones =
  document.getElementById("colecciones-publicas");

// ======================================
// CARRITO DE COMPRAS BONIPUFF
// ======================================

let carrito = [];

try {
  carrito = JSON.parse(
    localStorage.getItem("bonipuff_carrito") || "[]"
  );

  if (!Array.isArray(carrito)) carrito = [];
} catch (error) {
  carrito = [];
}

const botonAbrirCarrito =
  document.getElementById("abrir-carrito");

const botonCerrarCarrito =
  document.getElementById("cerrar-carrito");

const overlayCarrito =
  document.getElementById("carrito-overlay");

const panelCarrito =
  document.getElementById("panel-carrito");

const listaCarrito =
  document.getElementById("lista-carrito");

const contadorCarrito =
  document.getElementById("contador-carrito");

const subtotalCarrito =
  document.getElementById("subtotal-carrito");

const costoDespacho =
  document.getElementById("costo-despacho");

const totalCarrito =
  document.getElementById("total-carrito");

const botonContinuar =
  document.getElementById("continuar-compra");

// FORMATO DE PRECIOS

function formatoPrecio(valor) {
  return "$" +
    Number(valor || 0).toLocaleString("es-CL") +
    " CLP";
}

// ======================================
// PROMOCIÓN AUTOMÁTICA DE PINES
// ======================================

function esPin(producto) {
  return normalizar(producto.categoria) === "pines" ||
         normalizar(producto.categoria) === "pin";
}

function calcularPromocionPines(cantidad, subtotalPines) {
  const grupos = Math.floor(cantidad / 3);
  const restantes = cantidad % 3;

  const precioPromocional =
    (grupos * 5000) + (restantes * 2000);

  const descuento = Math.max(
    0,
    subtotalPines - precioPromocional
  );

  return {
    grupos,
    restantes,
    descuento,
    total: subtotalPines - descuento
  };
}

// GUARDAR CARRITO

function guardarCarrito() {
  localStorage.setItem(
    "bonipuff_carrito",
    JSON.stringify(carrito)
  );
}

// ABRIR Y CERRAR CARRITO

function abrirCarrito() {
  if (!panelCarrito || !overlayCarrito) return;

  panelCarrito.hidden = false;
  overlayCarrito.hidden = false;

  panelCarrito.setAttribute("aria-hidden", "false");
}

function cerrarCarrito() {
  if (!panelCarrito || !overlayCarrito) return;

  panelCarrito.hidden = true;
  overlayCarrito.hidden = true;

  panelCarrito.setAttribute("aria-hidden", "true");
}

if (botonAbrirCarrito) {
  botonAbrirCarrito.addEventListener(
    "click",
    abrirCarrito
  );
}

if (botonCerrarCarrito) {
  botonCerrarCarrito.addEventListener(
    "click",
    cerrarCarrito
  );
}

if (overlayCarrito) {
  overlayCarrito.addEventListener(
    "click",
    cerrarCarrito
  );
}

// AGREGAR PRODUCTOS

function agregarAlCarrito(producto) {
  const id = String(producto.id);

  const existente = carrito.find(
    item => String(item.producto.id) === id
  );

  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({
      producto: producto,
      cantidad: 1
    });
  }

  guardarCarrito();
  actualizarCarrito();

  abrirCarrito();
}

// CAMBIAR CANTIDADES

function cambiarCantidad(id, cambio) {
  const item = carrito.find(
    elemento => String(elemento.producto.id) === String(id)
  );

  if (!item) return;

  item.cantidad += cambio;

  if (item.cantidad <= 0) {
    eliminarDelCarrito(id);
    return;
  }

  guardarCarrito();
  actualizarCarrito();
}

// ELIMINAR PRODUCTOS

function eliminarDelCarrito(id) {
  carrito = carrito.filter(
    item => String(item.producto.id) !== String(id)
  );

  guardarCarrito();
  actualizarCarrito();
}


// ======================================
// ACTUALIZAR CARRITO
// ======================================

function actualizarCarrito() {
  if (!listaCarrito) return;

  listaCarrito.replaceChildren();

  let cantidadTotal = 0;
  let subtotal = 0;
  let cantidadPines = 0;
  let subtotalPines = 0;

  carrito.forEach(item => {
    const producto = item.producto;
    const cantidad = Number(item.cantidad);
    const precio = Number(producto.precio) || 0;

    cantidadTotal += cantidad;
    subtotal += precio * cantidad;

    if (esPin(producto)) {
      cantidadPines += cantidad;
      subtotalPines += precio * cantidad;
    }

    const tarjeta = document.createElement("article");
    tarjeta.className = "item-carrito";

    const imagen = document.createElement("img");

    imagen.src = producto.imagen_url ||
      "https://placehold.co/100x100/f8d8e8/8054a8?text=BONIPUFF";

    imagen.alt = producto.nombre;
    imagen.loading = "lazy";

    const informacion = document.createElement("div");
    informacion.className = "item-carrito-info";

    const nombre = document.createElement("h4");
    nombre.textContent = producto.nombre;

    const precioUnitario = document.createElement("p");
    precioUnitario.textContent =
      formatoPrecio(precio) + " c/u";

    const cantidadControles = document.createElement("div");
    cantidadControles.className = "cantidad-controles";

    const menos = document.createElement("button");
    menos.type = "button";
    menos.textContent = "−";
    menos.setAttribute("aria-label", "Disminuir cantidad");

    menos.addEventListener("click", () => {
      cambiarCantidad(producto.id, -1);
    });

    const numero = document.createElement("span");
    numero.textContent = cantidad;

    const mas = document.createElement("button");
    mas.type = "button";
    mas.textContent = "+";
    mas.setAttribute("aria-label", "Aumentar cantidad");

    mas.addEventListener("click", () => {
      cambiarCantidad(producto.id, 1);
    });

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.textContent = "🗑️ Eliminar";
    eliminar.className = "eliminar-producto";

    eliminar.addEventListener("click", () => {
      eliminarDelCarrito(producto.id);
    });

    const totalProducto = document.createElement("strong");
    totalProducto.textContent =
      formatoPrecio(precio * cantidad);

    cantidadControles.append(
      menos,
      numero,
      mas
    );

    informacion.append(
      nombre,
      precioUnitario,
      cantidadControles,
      totalProducto,
      eliminar
    );

    tarjeta.append(imagen, informacion);

    listaCarrito.appendChild(tarjeta);
    window.dispatchEvent(
  new Event("bonipuff:carrito-actualizado")
);
  });

  // CALCULAR PROMOCIÓN AUTOMÁTICA

  const promocion = calcularPromocionPines(
    cantidadPines,
    subtotalPines
  );

  const totalFinal = subtotal - promocion.descuento;

  // MENSAJE DE PROMOCIÓN

  if (cantidadPines > 0) {
    const mensajePromo = document.createElement("div");

    mensajePromo.className = "mensaje-promocion-pines";

    if (promocion.grupos > 0) {
      mensajePromo.textContent =
        "🎀 ¡Promoción activada! " +
        promocion.grupos +
        " grupo(s) de 3 pines por $5.000. " +
        "Ahorras " +
        formatoPrecio(promocion.descuento) +
        " 💗";
    } else {
      mensajePromo.textContent =
        "🎀 Agrega " +
        (3 - cantidadPines) +
        " pin(es) más y obtén 3 por $5.000. 💗";
    }

    listaCarrito.appendChild(mensajePromo);
  }

  // CARRITO VACÍO

  if (carrito.length === 0) {
    const mensaje = document.createElement("p");

    mensaje.textContent =
      "Tu carrito está esperando cositas bonitas. 💗";

    listaCarrito.appendChild(mensaje);
  }

  // CONTADOR

  if (contadorCarrito) {
    contadorCarrito.textContent = cantidadTotal;
  }

  // SUBTOTAL CON PROMOCIÓN

  if (subtotalCarrito) {
    subtotalCarrito.textContent =
      formatoPrecio(totalFinal);
  }

  // DESPACHO

  if (costoDespacho) {
    costoDespacho.textContent =
      subtotal > 0 ? "Por coordinar" : "$0 CLP";
  }

  // TOTAL FINAL

  if (totalCarrito) {
    totalCarrito.textContent =
      formatoPrecio(totalFinal);
  }

  // CONTINUAR COMPRA

  if (botonContinuar) {
    botonContinuar.disabled = carrito.length === 0;
  }
}

// CONTINUAR COMPRA

if (botonContinuar) {
  botonContinuar.addEventListener("click", () => {
    if (!carrito.length) return;

    const checkout =
      document.getElementById("seccion-checkout");

    if (checkout) {
      cerrarCarrito();
      checkout.hidden = false;

      checkout.scrollIntoView({
        behavior: "smooth"
        window.dispatchEvent(
  new Event("bonipuff:carrito-actualizado")
);
      });
    }
  });
}

// INICIALIZAR CARRITO

actualizarCarrito();

// ======================================
// NORMALIZAR TEXTO
// ======================================

function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// ======================================
// CATEGORÍAS
// ======================================

const categorias = [
  { id: "todos", nombre: "Todos", emoji: "🌸" },
  { id: "peluches", nombre: "Peluches", emoji: "🧸" },
  { id: "amigurumis", nombre: "Amigurumis", emoji: "🧶" },
  { id: "pines", nombre: "Pines", emoji: "🎀" },
  { id: "accesorios", nombre: "Accesorios", emoji: "🌷" },
  { id: "otros", nombre: "Otros", emoji: "✨" }
];

// ======================================
// BONIPUFF - CATÁLOGO PÚBLICO
// ======================================

const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";

const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
console.log("BONIPUFF: JavaScript está funcionando");
const contenedor = document.getElementById("productos");
const buscador = document.getElementById("buscador-productos");
const filtros = document.getElementById("filtros-catalogo");
const contenedorDestacados = document.getElementById("productos-destacados");
const WHATSAPP = "56988018038";

let productos = [];
let categoriaActual = "todos";

// ======================================
// CARRITO DE COMPRAS BONIPUFF
// ======================================

let carrito = [];

try {
  carrito = JSON.parse(
    localStorage.getItem("bonipuff_carrito") || "[]"
  );

  if (!Array.isArray(carrito)) carrito = [];
} catch (error) {
  carrito = [];
}

const botonAbrirCarrito =
  document.getElementById("abrir-carrito");

const botonCerrarCarrito =
  document.getElementById("cerrar-carrito");

const overlayCarrito =
  document.getElementById("carrito-overlay");

const panelCarrito =
  document.getElementById("panel-carrito");

const listaCarrito =
  document.getElementById("lista-carrito");

const contadorCarrito =
  document.getElementById("contador-carrito");

const subtotalCarrito =
  document.getElementById("subtotal-carrito");

const costoDespacho =
  document.getElementById("costo-despacho");

const totalCarrito =
  document.getElementById("total-carrito");

const botonContinuar =
  document.getElementById("continuar-compra");

// FORMATO DE PRECIOS

function formatoPrecio(valor) {
  return "$" +
    Number(valor || 0).toLocaleString("es-CL") +
    " CLP";
}

// ======================================
// PROMOCIÓN AUTOMÁTICA DE PINES
// ======================================

function esPin(producto) {
  return normalizar(producto.categoria) === "pines" ||
         normalizar(producto.categoria) === "pin";
}

function calcularPromocionPines(cantidad, subtotalPines) {
  const grupos = Math.floor(cantidad / 3);
  const restantes = cantidad % 3;

  const precioPromocional =
    (grupos * 5000) + (restantes * 2000);

  const descuento = Math.max(
    0,
    subtotalPines - precioPromocional
  );

  return {
    grupos,
    restantes,
    descuento,
    total: subtotalPines - descuento
  };
}

// GUARDAR CARRITO

function guardarCarrito() {
  localStorage.setItem(
    "bonipuff_carrito",
    JSON.stringify(carrito)
  );
}

// ABRIR Y CERRAR CARRITO

function abrirCarrito() {
  if (!panelCarrito || !overlayCarrito) return;

  panelCarrito.hidden = false;
  overlayCarrito.hidden = false;

  panelCarrito.setAttribute("aria-hidden", "false");
}

function cerrarCarrito() {
  if (!panelCarrito || !overlayCarrito) return;

  panelCarrito.hidden = true;
  overlayCarrito.hidden = true;

  panelCarrito.setAttribute("aria-hidden", "true");
}

if (botonAbrirCarrito) {
  botonAbrirCarrito.addEventListener(
    "click",
    abrirCarrito
  );
}

if (botonCerrarCarrito) {
  botonCerrarCarrito.addEventListener(
    "click",
    cerrarCarrito
  );
}

if (overlayCarrito) {
  overlayCarrito.addEventListener(
    "click",
    cerrarCarrito
  );
}

// AGREGAR PRODUCTOS

function agregarAlCarrito(producto) {
  const id = String(producto.id);

  const existente = carrito.find(
    item => String(item.producto.id) === id
  );

  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({
      producto: producto,
      cantidad: 1
    });
  }

  guardarCarrito();
  actualizarCarrito();

  abrirCarrito();
}

// CAMBIAR CANTIDADES

function cambiarCantidad(id, cambio) {
  const item = carrito.find(
    elemento => String(elemento.producto.id) === String(id)
  );

  if (!item) return;

  item.cantidad += cambio;

  if (item.cantidad <= 0) {
    eliminarDelCarrito(id);
    return;
  }

  guardarCarrito();
  actualizarCarrito();
}

// ELIMINAR PRODUCTOS

function eliminarDelCarrito(id) {
  carrito = carrito.filter(
    item => String(item.producto.id) !== String(id)
  );

  guardarCarrito();
  actualizarCarrito();
}


// ======================================
// ACTUALIZAR CARRITO
// ======================================

function actualizarCarrito() {
  if (!listaCarrito) return;

  listaCarrito.replaceChildren();

  let cantidadTotal = 0;
  let subtotal = 0;
  let cantidadPines = 0;
  let subtotalPines = 0;

  carrito.forEach(item => {
    const producto = item.producto;
    const cantidad = Number(item.cantidad);
    const precio = Number(producto.precio) || 0;

    cantidadTotal += cantidad;
    subtotal += precio * cantidad;

    if (esPin(producto)) {
      cantidadPines += cantidad;
      subtotalPines += precio * cantidad;
    }

    const tarjeta = document.createElement("article");
    tarjeta.className = "item-carrito";

    const imagen = document.createElement("img");

    imagen.src = producto.imagen_url ||
      "https://placehold.co/100x100/f8d8e8/8054a8?text=BONIPUFF";

    imagen.alt = producto.nombre;
    imagen.loading = "lazy";

    const informacion = document.createElement("div");
    informacion.className = "item-carrito-info";

    const nombre = document.createElement("h4");
    nombre.textContent = producto.nombre;

    const precioUnitario = document.createElement("p");
    precioUnitario.textContent =
      formatoPrecio(precio) + " c/u";

    const cantidadControles = document.createElement("div");
    cantidadControles.className = "cantidad-controles";

    const menos = document.createElement("button");
    menos.type = "button";
    menos.textContent = "−";
    menos.setAttribute("aria-label", "Disminuir cantidad");

    menos.addEventListener("click", () => {
      cambiarCantidad(producto.id, -1);
    });

    const numero = document.createElement("span");
    numero.textContent = cantidad;

    const mas = document.createElement("button");
    mas.type = "button";
    mas.textContent = "+";
    mas.setAttribute("aria-label", "Aumentar cantidad");

    mas.addEventListener("click", () => {
      cambiarCantidad(producto.id, 1);
    });

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.textContent = "🗑️ Eliminar";
    eliminar.className = "eliminar-producto";

    eliminar.addEventListener("click", () => {
      eliminarDelCarrito(producto.id);
    });

    const totalProducto = document.createElement("strong");
    totalProducto.textContent =
      formatoPrecio(precio * cantidad);

    cantidadControles.append(
      menos,
      numero,
      mas
    );

    informacion.append(
      nombre,
      precioUnitario,
      cantidadControles,
      totalProducto,
      eliminar
    );

    tarjeta.append(imagen, informacion);

    listaCarrito.appendChild(tarjeta);
  });

  // CALCULAR PROMOCIÓN AUTOMÁTICA

  const promocion = calcularPromocionPines(
    cantidadPines,
    subtotalPines
  );

  const totalFinal = subtotal - promocion.descuento;

  // MENSAJE DE PROMOCIÓN

  if (cantidadPines > 0) {
    const mensajePromo = document.createElement("div");

    mensajePromo.className = "mensaje-promocion-pines";

    if (promocion.grupos > 0) {
      mensajePromo.textContent =
        "🎀 ¡Promoción activada! " +
        promocion.grupos +
        " grupo(s) de 3 pines por $5.000. " +
        "Ahorras " +
        formatoPrecio(promocion.descuento) +
        " 💗";
    } else {
      mensajePromo.textContent =
        "🎀 Agrega " +
        (3 - cantidadPines) +
        " pin(es) más y obtén 3 por $5.000. 💗";
    }

    listaCarrito.appendChild(mensajePromo);
  }

  // CARRITO VACÍO

  if (carrito.length === 0) {
    const mensaje = document.createElement("p");

    mensaje.textContent =
      "Tu carrito está esperando cositas bonitas. 💗";

    listaCarrito.appendChild(mensaje);
  }

  // CONTADOR

  if (contadorCarrito) {
    contadorCarrito.textContent = cantidadTotal;
  }

  // SUBTOTAL CON PROMOCIÓN

  if (subtotalCarrito) {
    subtotalCarrito.textContent =
      formatoPrecio(totalFinal);
  }

  // DESPACHO

  if (costoDespacho) {
    costoDespacho.textContent =
      subtotal > 0 ? "Por coordinar" : "$0 CLP";
  }

  // TOTAL FINAL

  if (totalCarrito) {
    totalCarrito.textContent =
      formatoPrecio(totalFinal);
  }

  // CONTINUAR COMPRA

  if (botonContinuar) {
    botonContinuar.disabled = carrito.length === 0;
  }
}

// CONTINUAR COMPRA

if (botonContinuar) {
  botonContinuar.addEventListener("click", () => {
    if (!carrito.length) return;

    const checkout =
      document.getElementById("seccion-checkout");

    if (checkout) {
      cerrarCarrito();
      checkout.hidden = false;

      checkout.scrollIntoView({
        behavior: "smooth"
      });
    }
  });
}

// INICIALIZAR CARRITO

actualizarCarrito();

// ======================================
// NORMALIZAR TEXTO
// ======================================

function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// ======================================
// CATEGORÍAS
// ======================================

const categorias = [
  { id: "todos", nombre: "Todos", emoji: "🌸" },
  { id: "peluches", nombre: "Peluches", emoji: "🧸" },
  { id: "amigurumis", nombre: "Amigurumis", emoji: "🧶" },
  { id: "pines", nombre: "Pines", emoji: "🎀" },
  { id: "accesorios", nombre: "Accesorios", emoji: "🌷" },
  { id: "otros", nombre: "Otros", emoji: "✨" }
];

function coincideCategoria(producto, categoria) {
  if (categoria === "todos") return true;

  const valor = normalizar(producto.categoria);

  const equivalencias = {
    peluches: ["peluche", "peluches"],
    amigurumis: ["amigurumi", "amigurumis"],
    pines: ["pin", "pines"],
    accesorios: [
      "accesorio",
      "accesorios",
      "llavero",
      "llaveros",
      "papeleria",
      "sticker",
      "stickers",
      "squishy",
      "squishies"
    ]
  };

  const palabras = equivalencias[categoria] || [];

  return palabras.some(palabra => valor.includes(palabra));
}

// ======================================
// CREAR FILTROS
// ======================================

function crearFiltros() {
  filtros.replaceChildren();

  categorias.forEach(categoria => {
    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "filtro-categoria";
    boton.textContent =
      categoria.emoji + " " + categoria.nombre;

    boton.dataset.categoria = categoria.id;

    boton.addEventListener("click", () => {
      categoriaActual = categoria.id;
      actualizarFiltros();
      mostrarProductos();
    });

    filtros.appendChild(boton);
  });

  actualizarFiltros();
}

function actualizarFiltros() {
  filtros.querySelectorAll("button").forEach(boton => {
    const activo =
      boton.dataset.categoria === categoriaActual;

    boton.classList.toggle("activo", activo);
    boton.setAttribute("aria-pressed", String(activo));
  });
}

// ======================================
// BUSCADOR
// ======================================

if (buscador) {
  buscador.addEventListener("input", mostrarProductos);
}

// ======================================
// WHATSAPP
// ======================================

function crearEnlaceWhatsApp(producto) {
  const mensaje =
    "Hola BONIPUFF 💗 Quiero consultar por: " +
    producto.nombre +
    ". ¿Me pueden dar más información?";

  return "https://wa.me/" +
    WHATSAPP +
    "?text=" +
    encodeURIComponent(mensaje);
}

// ======================================
// TARJETA DE PRODUCTO
// ======================================

function crearTarjeta(producto) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "producto";

  const imagen = document.createElement("img");

  imagen.src = producto.imagen_url ||
    "https://placehold.co/400x400/f8d8e8/8054a8?text=BONIPUFF";

  imagen.alt = producto.nombre;
  imagen.loading = "lazy";

  imagen.onerror = () => {
    imagen.onerror = null;
    imagen.src =
      "https://placehold.co/400x400/f8d8e8/8054a8?text=BONIPUFF";
  };

  // NOMBRE DEL PRODUCTO
const nombre = document.createElement("h3");
nombre.textContent = producto.nombre;

// ETIQUETA DE PRODUCTO DESTACADO
if (producto.destacado === true) {
  const etiqueta = document.createElement("span");

  etiqueta.className = "etiqueta-destacado";
  etiqueta.textContent = "⭐ DESTACADO";

  tarjeta.appendChild(etiqueta);
}

  const descripcion = document.createElement("p");
  descripcion.textContent = producto.descripcion || "";

  const precio = document.createElement("strong");

  precio.textContent =
    "$" +
    Number(producto.precio).toLocaleString("es-CL") +
    " CLP";

  const categoria = document.createElement("p");
  categoria.textContent =
    "Categoría: " + (producto.categoria || "Otros");

  tarjeta.append(
    imagen,
    nombre,
    descripcion,
    precio,
    categoria
  );

  if (producto.tamano) {
    const tamano = document.createElement("p");
    tamano.textContent = "📏 Tamaño: " + producto.tamano;
    tarjeta.appendChild(tamano);
  }

  if (producto.materiales) {
    const materiales = document.createElement("p");
    materiales.textContent =
      "🧶 Materiales: " + producto.materiales;
    tarjeta.appendChild(materiales);
  }

  if (producto.disponibilidad) {
    const disponibilidad = document.createElement("p");
    disponibilidad.textContent =
      "Disponibilidad: " + producto.disponibilidad;
    tarjeta.appendChild(disponibilidad);
  }

  if (producto.personalizacion) {
    const personalizacion = document.createElement("p");
    personalizacion.textContent =
      "Personalizable: " + producto.personalizacion;
    tarjeta.appendChild(personalizacion);
  }

  
  // BOTÓN AGREGAR AL CARRITO

  const botonCarrito = document.createElement("button");

  botonCarrito.type = "button";
  botonCarrito.className = "button boton-agregar-carrito";
  botonCarrito.textContent = "🛒 Agregar al carrito";

  botonCarrito.addEventListener("click", () => {
    agregarAlCarrito(producto);
  });

  tarjeta.appendChild(botonCarrito);

  // BOTÓN CONSULTAR POR WHATSAPP

  const botonWhatsApp = document.createElement("a");

  botonWhatsApp.className = "button";
  botonWhatsApp.textContent = "Consultar por WhatsApp";
  botonWhatsApp.href = crearEnlaceWhatsApp(producto);
  botonWhatsApp.target = "_blank";
  botonWhatsApp.rel = "noopener noreferrer";

  tarjeta.appendChild(botonWhatsApp);

  return tarjeta;
}

// ======================================
// MOSTRAR PRODUCTOS
// ======================================

function mostrarProductos() {
  if (!contenedor) return;

  contenedor.replaceChildren();

  const busqueda = normalizar(
    buscador ? buscador.value : ""
  );

  const filtrados = productos
    .filter(producto => {
      const texto = normalizar([
        producto.nombre,
        producto.descripcion,
        producto.categoria,
        producto.tamano,
        producto.materiales,
        producto.colores
      ].join(" "));

      return (
        texto.includes(busqueda) &&
        coincideCategoria(producto, categoriaActual)
      );
    })
    .sort((a, b) => {
      return Number(b.destacado === true) -
             Number(a.destacado === true);
    });

  if (!filtrados.length) {
    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-catalogo";

    mensaje.textContent =
      "No encontramos productos con esos criterios. 💗";

    contenedor.appendChild(mensaje);
    return;
  }

  filtrados.forEach(producto => {
    contenedor.appendChild(crearTarjeta(producto));
  });
}
// ======================================
// CONECTAR TARJETAS DE CATEGORÍAS
// ======================================

document.querySelectorAll(".category-card").forEach(tarjeta => {
  tarjeta.addEventListener("click", () => {
    const titulo = normalizar(
      tarjeta.querySelector("h3")?.textContent
    );

    const equivalencias = {
      peluches: "peluches",
      amigurumis: "amigurumis",
      pines: "pines",
      accesorios: "accesorios"
    };

    categoriaActual = equivalencias[titulo] || "todos";

    if (buscador) buscador.value = "";

    actualizarFiltros();
    mostrarProductos();
  });
});

// ======================================
// FAVORITOS BONIPUFF
// ======================================

function mostrarDestacados() {
  if (!contenedorDestacados) return;

  contenedorDestacados.replaceChildren();

  const favoritos = productos
    .filter(producto => producto.destacado === true)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  if (!favoritos.length) {
    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-catalogo";
    mensaje.textContent =
      "Pronto tendremos nuevos favoritos BONIPUFF. 💗";

    contenedorDestacados.appendChild(mensaje);
    return;
  }

  favoritos.forEach(producto => {
    contenedorDestacados.appendChild(
      crearTarjeta(producto)
    );
  });
}

// ======================================
// COLECCIONES PÚBLICAS BONIPUFF
// ======================================

async function cargarColecciones() {

  if (!contenedorColecciones) return;

  contenedorColecciones.textContent =
    "Cargando colecciones...";

  const { data, error } = await db
    .from("colecciones")
    .select("*")
    .eq("activo", true)
    .order("created_at", { ascending: false });

  if (error) {

    console.error(
      "Error cargando colecciones:",
      error
    );

    contenedorColecciones.textContent =
      "No fue posible cargar las colecciones.";

    return;
  }

  colecciones = data || [];

  mostrarColecciones();
}

// ======================================
// MOSTRAR COLECCIONES
// ======================================

function mostrarColecciones() {

  if (!contenedorColecciones) return;

  contenedorColecciones.replaceChildren();

  if (!colecciones.length) {

    const mensaje = document.createElement("p");

    mensaje.textContent =
      "Pronto tendremos nuevas colecciones. 💗";

    contenedorColecciones.appendChild(mensaje);

    return;
  }

  colecciones.forEach(coleccion => {

    const tarjeta = document.createElement("button");

    tarjeta.type = "button";
    tarjeta.className = "coleccion-card";

    const imagen = document.createElement("img");

    imagen.src = coleccion.imagen_url ||
      "https://placehold.co/400x300/f8d8e8/8054a8?text=BONIPUFF";

    imagen.alt = coleccion.nombre;
    imagen.loading = "lazy";

    const nombre = document.createElement("h3");

    nombre.textContent = coleccion.nombre;

    const descripcion = document.createElement("p");

    descripcion.textContent =
      coleccion.descripcion || "";

    tarjeta.append(
      imagen,
      nombre,
      descripcion
    );

    tarjeta.addEventListener("click", () => {

      coleccionActual = String(coleccion.id);

      categoriaActual = "todos";

      if (buscador) buscador.value = "";

      actualizarFiltros();

      mostrarProductos();

      const tituloCatalogo =
        document.getElementById("titulo-catalogo");

      if (tituloCatalogo) {
        tituloCatalogo.textContent =
          "🌸 Colección: " + coleccion.nombre;
      }

      const catalogo =
        document.getElementById("catalogo");

      if (catalogo) {
        catalogo.scrollIntoView({
          behavior: "smooth"
        });
      }

    });

    contenedorColecciones.appendChild(tarjeta);

  });
}

// ======================================
// CARGAR PRODUCTOS DESDE SUPABASE
// ======================================

async function cargarCatalogo() {
  if (!contenedor) return;

  contenedor.textContent = "Cargando catálogo...";

  const { data, error } = await db
    .from("productos")
    .select("*")
    .eq("activo", true)
    .order("created_at", { ascending: false });

  if (error) {
    contenedor.textContent =
      "No fue posible cargar los productos. Intenta nuevamente.";

    console.error("Error BONIPUFF:", error);
    return;
  }

  productos = data || [];

  mostrarDestacados();
  mostrarProductos();
}
// ======================================
// INICIAR CATÁLOGO
// ======================================

crearFiltros();
cargarCatalogo();

// ======================================
// CREAR FILTROS
// ======================================

function crearFiltros() {
  filtros.replaceChildren();

  categorias.forEach(categoria => {
    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "filtro-categoria";
    boton.textContent =
      categoria.emoji + " " + categoria.nombre;

    boton.dataset.categoria = categoria.id;

    boton.addEventListener("click", () => {
      categoriaActual = categoria.id;
      actualizarFiltros();
      mostrarProductos();
    });

    filtros.appendChild(boton);
  });

  actualizarFiltros();
}

function actualizarFiltros() {
  filtros.querySelectorAll("button").forEach(boton => {
    const activo =
      boton.dataset.categoria === categoriaActual;

    boton.classList.toggle("activo", activo);
    boton.setAttribute("aria-pressed", String(activo));
  });
}

// ======================================
// BUSCADOR
// ======================================

if (buscador) {
  buscador.addEventListener("input", mostrarProductos);
}

// ======================================
// WHATSAPP
// ======================================

function crearEnlaceWhatsApp(producto) {
  const mensaje =
    "Hola BONIPUFF 💗 Quiero consultar por: " +
    producto.nombre +
    ". ¿Me pueden dar más información?";

  return "https://wa.me/" +
    WHATSAPP +
    "?text=" +
    encodeURIComponent(mensaje);
}

// ======================================
// TARJETA DE PRODUCTO
// ======================================

function crearTarjeta(producto) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "producto";

  const imagen = document.createElement("img");

  imagen.src = producto.imagen_url ||
    "https://placehold.co/400x400/f8d8e8/8054a8?text=BONIPUFF";

  imagen.alt = producto.nombre;
  imagen.loading = "lazy";

  imagen.onerror = () => {
    imagen.onerror = null;
    imagen.src =
      "https://placehold.co/400x400/f8d8e8/8054a8?text=BONIPUFF";
  };

  // NOMBRE DEL PRODUCTO
const nombre = document.createElement("h3");
nombre.textContent = producto.nombre;

// ETIQUETA DE PRODUCTO DESTACADO
if (producto.destacado === true) {
  const etiqueta = document.createElement("span");

  etiqueta.className = "etiqueta-destacado";
  etiqueta.textContent = "⭐ DESTACADO";

  tarjeta.appendChild(etiqueta);
}

  const descripcion = document.createElement("p");
  descripcion.textContent = producto.descripcion || "";

  const precio = document.createElement("strong");

  precio.textContent =
    "$" +
    Number(producto.precio).toLocaleString("es-CL") +
    " CLP";

  const categoria = document.createElement("p");
  categoria.textContent =
    "Categoría: " + (producto.categoria || "Otros");

  tarjeta.append(
    imagen,
    nombre,
    descripcion,
    precio,
    categoria
  );

  if (producto.tamano) {
    const tamano = document.createElement("p");
    tamano.textContent = "📏 Tamaño: " + producto.tamano;
    tarjeta.appendChild(tamano);
  }

  if (producto.materiales) {
    const materiales = document.createElement("p");
    materiales.textContent =
      "🧶 Materiales: " + producto.materiales;
    tarjeta.appendChild(materiales);
  }

  if (producto.disponibilidad) {
    const disponibilidad = document.createElement("p");
    disponibilidad.textContent =
      "Disponibilidad: " + producto.disponibilidad;
    tarjeta.appendChild(disponibilidad);
  }

  if (producto.personalizacion) {
    const personalizacion = document.createElement("p");
    personalizacion.textContent =
      "Personalizable: " + producto.personalizacion;
    tarjeta.appendChild(personalizacion);
  }

  
  // BOTÓN AGREGAR AL CARRITO

  const botonCarrito = document.createElement("button");

  botonCarrito.type = "button";
  botonCarrito.className = "button boton-agregar-carrito";
  botonCarrito.textContent = "🛒 Agregar al carrito";

  botonCarrito.addEventListener("click", () => {
    agregarAlCarrito(producto);
  });

  tarjeta.appendChild(botonCarrito);

  // BOTÓN CONSULTAR POR WHATSAPP

  const botonWhatsApp = document.createElement("a");

  botonWhatsApp.className = "button";
  botonWhatsApp.textContent = "Consultar por WhatsApp";
  botonWhatsApp.href = crearEnlaceWhatsApp(producto);
  botonWhatsApp.target = "_blank";
  botonWhatsApp.rel = "noopener noreferrer";

  tarjeta.appendChild(botonWhatsApp);

  return tarjeta;
}

// ======================================
// MOSTRAR PRODUCTOS
// ======================================

function mostrarProductos() {
  if (!contenedor) return;

  contenedor.replaceChildren();

  const busqueda = normalizar(
    buscador ? buscador.value : ""
  );

  const filtrados = productos
    .filter(producto => {
      const texto = normalizar([
        producto.nombre,
        producto.descripcion,
        producto.categoria,
        producto.tamano,
        producto.materiales,
        producto.colores
      ].join(" "));

      return (
        texto.includes(busqueda) &&
        coincideCategoria(producto, categoriaActual)
      );
    })
    .sort((a, b) => {
      return Number(b.destacado === true) -
             Number(a.destacado === true);
    });

  if (!filtrados.length) {
    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-catalogo";

    mensaje.textContent =
      "No encontramos productos con esos criterios. 💗";

    contenedor.appendChild(mensaje);
    return;
  }

  filtrados.forEach(producto => {
    contenedor.appendChild(crearTarjeta(producto));
  });
}
// ======================================
// CONECTAR TARJETAS DE CATEGORÍAS
// ======================================

document.querySelectorAll(".category-card").forEach(tarjeta => {
  tarjeta.addEventListener("click", () => {
    const titulo = normalizar(
      tarjeta.querySelector("h3")?.textContent
    );

    const equivalencias = {
      peluches: "peluches",
      amigurumis: "amigurumis",
      pines: "pines",
      accesorios: "accesorios"
    };

    categoriaActual = equivalencias[titulo] || "todos";

    if (buscador) buscador.value = "";

    actualizarFiltros();
    mostrarProductos();
  });
});

// ======================================
// FAVORITOS BONIPUFF
// ======================================

function mostrarDestacados() {
  if (!contenedorDestacados) return;

  contenedorDestacados.replaceChildren();

  const favoritos = productos
    .filter(producto => producto.destacado === true)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  if (!favoritos.length) {
    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-catalogo";
    mensaje.textContent =
      "Pronto tendremos nuevos favoritos BONIPUFF. 💗";

    contenedorDestacados.appendChild(mensaje);
    return;
  }

  favoritos.forEach(producto => {
    contenedorDestacados.appendChild(
      crearTarjeta(producto)
    );
  });
}

// ======================================
// CARGAR PRODUCTOS DESDE SUPABASE
// ======================================

async function cargarCatalogo() {
  if (!contenedor) return;

  contenedor.textContent = "Cargando catálogo...";

  const { data, error } = await db
    .from("productos")
    .select("*")
    .eq("activo", true)
    .order("created_at", { ascending: false });

  if (error) {
    contenedor.textContent =
      "No fue posible cargar los productos. Intenta nuevamente.";

    console.error("Error BONIPUFF:", error);
    return;
  }

  productos = data || [];

  mostrarDestacados();
  mostrarProductos();
}
// ======================================
// INICIAR CATÁLOGO
// ======================================

crearFiltros();
cargarCatalogo();
