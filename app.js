
/* =========================================
   BONIPUFF - APLICACIÓN PÚBLICA
   Catálogo + Colecciones + Favoritos + Carrito
========================================= */

"use strict";

// =========================================
// CONEXIÓN SUPABASE
// =========================================

const SUPABASE_URL =
  "https://watcryqombkuwwssurnj.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("BONIPUFF: JavaScript funcionando 💗");

// =========================================
// ELEMENTOS HTML
// =========================================

const contenedor = document.getElementById("productos");
const buscador = document.getElementById("buscador-productos");
const filtros = document.getElementById("filtros-catalogo");

const contenedorDestacados =
  document.getElementById("productos-destacados");

const contenedorColecciones =
  document.getElementById("colecciones-publicas");

const WHATSAPP = "56988018038";

// =========================================
// VARIABLES GENERALES
// =========================================

let productos = [];
let colecciones = [];
let categoriaActual = "todos";

// =========================================
// CARRITO
// =========================================

let carrito = [];

try {
  const guardado = JSON.parse(
    localStorage.getItem("bonipuff_carrito") || "[]"
  );

  carrito = Array.isArray(guardado)
    ? guardado.filter(item =>
        item &&
        item.producto &&
        item.producto.id !== undefined &&
        Number(item.cantidad) > 0
      )
    : [];

} catch (error) {
  console.error("Error leyendo carrito:", error);
  carrito = [];
}

// =========================================
// ELEMENTOS DEL CARRITO
// =========================================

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

// =========================================
// FORMATO DE PRECIOS
// =========================================

function formatoPrecio(valor) {
  return "$" +
    Number(valor || 0).toLocaleString("es-CL") +
    " CLP";
}

// =========================================
// NORMALIZAR TEXTO
// =========================================

function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// =========================================
// CATEGORÍAS
// =========================================

const categorias = [
  { id: "todos", nombre: "Todos", emoji: "🌸" },
  { id: "peluches", nombre: "Peluches", emoji: "🧸" },
  { id: "amigurumis", nombre: "Amigurumis", emoji: "🧶" },
  { id: "pines", nombre: "Pines", emoji: "🎀" },
  { id: "accesorios", nombre: "Accesorios", emoji: "🌷" },
  { id: "otros", nombre: "Otros", emoji: "✨" }
];

// =========================================
// IDENTIFICAR PINES
// =========================================

function esPin(producto) {
  const categoria = normalizar(producto.categoria);

  return categoria === "pin" ||
         categoria === "pines";
}

// =========================================
// PROMOCIÓN DE PINES
// =========================================

function calcularPromocionPines(
  cantidad,
  subtotalPines
) {
  const grupos = Math.floor(cantidad / 3);
  const restantes = cantidad % 3;

  const precioPromocional =
    grupos * 5000 +
    restantes * 2000;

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

// =========================================
// GUARDAR CARRITO
// =========================================

function guardarCarrito() {
  try {
    localStorage.setItem(
      "bonipuff_carrito",
      JSON.stringify(carrito)
    );
  } catch (error) {
    console.error("No se pudo guardar el carrito:", error);
    alert("No se pudo guardar tu carrito en este dispositivo.");
  }
}

// =========================================
// ABRIR CARRITO
// =========================================

function abrirCarrito() {
  if (!panelCarrito || !overlayCarrito) return;

  panelCarrito.hidden = false;
  overlayCarrito.hidden = false;

  panelCarrito.setAttribute("aria-hidden", "false");
}

// =========================================
// CERRAR CARRITO
// =========================================

function cerrarCarrito() {
  if (!panelCarrito || !overlayCarrito) return;

  panelCarrito.hidden = true;
  overlayCarrito.hidden = true;

  panelCarrito.setAttribute("aria-hidden", "true");
}

// =========================================
// EVENTOS DEL CARRITO
// =========================================

botonAbrirCarrito?.addEventListener(
  "click",
  abrirCarrito
);

botonCerrarCarrito?.addEventListener(
  "click",
  cerrarCarrito
);

overlayCarrito?.addEventListener(
  "click",
  cerrarCarrito
);

// =========================================
// AGREGAR PRODUCTO
// =========================================

function agregarAlCarrito(producto) {
  const id = String(producto.id);

  const existente = carrito.find(
    item => String(item.producto.id) === id
  );

  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({
      producto,
      cantidad: 1
    });
  }

  guardarCarrito();
  actualizarCarrito();
  abrirCarrito();
}

// =========================================
// CAMBIAR CANTIDAD
// =========================================

function cambiarCantidad(id, cambio) {
  const item = carrito.find(
    elemento =>
      String(elemento.producto.id) === String(id)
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

// =========================================
// ELIMINAR PRODUCTO
// =========================================

function eliminarDelCarrito(id) {
  carrito = carrito.filter(
    item =>
      String(item.producto.id) !== String(id)
  );

  guardarCarrito();
  actualizarCarrito();
}

// =========================================
// ACTUALIZAR CARRITO
// =========================================

function actualizarCarrito() {
  if (!listaCarrito) return;

  listaCarrito.replaceChildren();

  let cantidadTotal = 0;
  let subtotal = 0;
  let cantidadPines = 0;
  let subtotalPines = 0;

  carrito.forEach(item => {
    const producto = item.producto;
    const cantidad = Number(item.cantidad) || 0;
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

    imagen.alt = producto.nombre || "Producto BONIPUFF";
    imagen.loading = "lazy";

    const informacion = document.createElement("div");
    informacion.className = "item-carrito-info";

    const nombre = document.createElement("h4");
    nombre.textContent = producto.nombre || "Producto";

    const precioUnitario = document.createElement("p");

    precioUnitario.textContent =
      formatoPrecio(precio) + " c/u";

    const controles = document.createElement("div");
    controles.className = "cantidad-controles";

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

    controles.append(menos, numero, mas);

    informacion.append(
      nombre,
      precioUnitario,
      controles,
      totalProducto,
      eliminar
    );

    tarjeta.append(imagen, informacion);

    listaCarrito.appendChild(tarjeta);
  });

  // PROMOCIÓN

  const promocion = calcularPromocionPines(
    cantidadPines,
    subtotalPines
  );

  const totalFinal = subtotal - promocion.descuento;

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

  // SUBTOTAL CON DESCUENTO

  if (subtotalCarrito) {
    subtotalCarrito.textContent =
      formatoPrecio(totalFinal);
  }

  // DESPACHO

  if (costoDespacho) {
    costoDespacho.textContent =
      subtotal > 0 ? "Por coordinar" : "$0 CLP";
  }

  // TOTAL

  if (totalCarrito) {
    totalCarrito.textContent =
      formatoPrecio(totalFinal);
  }

  // BOTÓN CONTINUAR

  if (botonContinuar) {
    botonContinuar.disabled = carrito.length === 0;
  }

  // AVISAR AL CHECKOUT

  window.dispatchEvent(
    new Event("bonipuff:carrito-actualizado")
  );
}

// =========================================
// CONTINUAR COMPRA
// =========================================

botonContinuar?.addEventListener("click", () => {
  if (!carrito.length) return;

  const checkout =
    document.getElementById("seccion-checkout");

  if (!checkout) return;

  cerrarCarrito();

  checkout.hidden = false;

  window.dispatchEvent(
    new Event("bonipuff:carrito-actualizado")
  );

  checkout.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

// =========================================
// INICIALIZAR CARRITO
// =========================================

actualizarCarrito();

// =========================================
// COINCIDENCIA DE CATEGORÍAS
// =========================================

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

  if (categoria === "otros") {
    return ![
      "peluches",
      "amigurumis",
      "pines",
      "accesorios"
    ].some(cat => coincideCategoria(producto, cat));
  }

  return palabras.some(palabra =>
    valor.includes(palabra)
  );
}

// =========================================
// CREAR FILTROS
// =========================================

function crearFiltros() {
  if (!filtros) return;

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

// =========================================
// ACTUALIZAR FILTROS
// =========================================

function actualizarFiltros() {
  if (!filtros) return;

  filtros.querySelectorAll("button").forEach(boton => {
    const activo =
      boton.dataset.categoria === categoriaActual;

    boton.classList.toggle("activo", activo);

    boton.setAttribute(
      "aria-pressed",
      String(activo)
    );
  });
}

// =========================================
// BUSCADOR
// =========================================

buscador?.addEventListener(
  "input",
  mostrarProductos
);

// =========================================
// WHATSAPP POR PRODUCTO
// =========================================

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

// =========================================
// CREAR TARJETA DE PRODUCTO
// =========================================

function crearTarjeta(producto) {
  const tarjeta = document.createElement("article");

  tarjeta.className = "producto";

  // IMAGEN

  const imagen = document.createElement("img");

  imagen.src = producto.imagen_url ||
    "https://placehold.co/400x400/f8d8e8/8054a8?text=BONIPUFF";

  imagen.alt = producto.nombre || "Producto BONIPUFF";
  imagen.loading = "lazy";

  imagen.onerror = () => {
    imagen.onerror = null;

    imagen.src =
      "https://placehold.co/400x400/f8d8e8/8054a8?text=BONIPUFF";
  };

  // DESTACADO

  if (producto.destacado === true) {
    const etiqueta = document.createElement("span");

    etiqueta.className = "etiqueta-destacado";
    etiqueta.textContent = "⭐ DESTACADO";

    tarjeta.appendChild(etiqueta);
  }

  // NOMBRE

  const nombre = document.createElement("h3");

  nombre.textContent = producto.nombre || "Producto";

  // DESCRIPCIÓN

  const descripcion = document.createElement("p");

  descripcion.textContent = producto.descripcion || "";

  // PRECIO

  const precio = document.createElement("strong");

  precio.textContent =
    formatoPrecio(producto.precio);

  // CATEGORÍA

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

  // TAMAÑO

  if (producto.tamano) {
    const tamano = document.createElement("p");

    tamano.textContent =
      "📏 Tamaño: " + producto.tamano;

    tarjeta.appendChild(tamano);
  }

  // MATERIALES

  if (producto.materiales) {
    const materiales = document.createElement("p");

    materiales.textContent =
      "🧶 Materiales: " + producto.materiales;

    tarjeta.appendChild(materiales);
  }

  // DISPONIBILIDAD

  if (producto.disponibilidad) {
    const disponibilidad = document.createElement("p");

    disponibilidad.textContent =
      "Disponibilidad: " + producto.disponibilidad;

    tarjeta.appendChild(disponibilidad);
  }

  // PERSONALIZACIÓN

  if (producto.personalizacion) {
    const personalizacion = document.createElement("p");

    personalizacion.textContent =
      "Personalizable: " + producto.personalizacion;

    tarjeta.appendChild(personalizacion);
  }

  // AGREGAR AL CARRITO

  const botonCarrito = document.createElement("button");

  botonCarrito.type = "button";
  botonCarrito.className = "button boton-agregar-carrito";
  botonCarrito.textContent = "🛒 Agregar al carrito";

  botonCarrito.addEventListener("click", () => {
    agregarAlCarrito(producto);
  });

  tarjeta.appendChild(botonCarrito);

  // WHATSAPP

  const botonWhatsApp = document.createElement("a");

  botonWhatsApp.className = "button";
  botonWhatsApp.textContent = "Consultar por WhatsApp";

  botonWhatsApp.href =
    crearEnlaceWhatsApp(producto);

  botonWhatsApp.target = "_blank";
  botonWhatsApp.rel = "noopener noreferrer";

  tarjeta.appendChild(botonWhatsApp);

  return tarjeta;
}

// =========================================
// MOSTRAR PRODUCTOS
// =========================================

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
    contenedor.appendChild(
      crearTarjeta(producto)
    );
  });
}

// =========================================
// TARJETAS DE CATEGORÍAS DE PORTADA
// =========================================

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

    categoriaActual =
      equivalencias[titulo] || "todos";

    if (buscador) {
      buscador.value = "";
    }

    actualizarFiltros();
    mostrarProductos();
  });
});

// =========================================
// FAVORITOS / DESTACADOS
// =========================================

function mostrarDestacados() {
  if (!contenedorDestacados) return;

  contenedorDestacados.replaceChildren();

  const favoritos = productos
    .filter(producto => producto.destacado === true)
    .sort((a, b) =>
      String(a.nombre || "").localeCompare(
        String(b.nombre || ""),
        "es"
      )
    );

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

// =========================================
// CARGAR COLECCIONES
// =========================================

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

// =========================================
// MOSTRAR COLECCIONES
// =========================================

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

    imagen.alt = coleccion.nombre || "Colección BONIPUFF";
    imagen.loading = "lazy";

    const nombre = document.createElement("h3");

    nombre.textContent = coleccion.nombre || "Colección";

    const descripcion = document.createElement("p");

    descripcion.textContent =
      coleccion.descripcion || "";

    tarjeta.append(imagen, nombre, descripcion);

    tarjeta.addEventListener("click", () => {
      categoriaActual = "todos";

      if (buscador) {
        buscador.value = "";
      }

      actualizarFiltros();
      mostrarProductos();

      const tituloCatalogo =
        document.getElementById("titulo-catalogo");

      if (tituloCatalogo) {
        tituloCatalogo.textContent =
          "🌸 Colección: " + coleccion.nombre;
      }

      document.getElementById("catalogo")?.scrollIntoView({
        behavior: "smooth"
      });
    });

    contenedorColecciones.appendChild(tarjeta);
  });
}

// =========================================
// CARGAR CATÁLOGO DESDE SUPABASE
// =========================================

async function cargarCatalogo() {
  if (!contenedor) return;

  contenedor.textContent =
    "Cargando catálogo... 💗";

  const { data, error } = await db
    .from("productos")
    .select("*")
    .eq("activo", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(
      "Error cargando catálogo BONIPUFF:",
      error
    );

    contenedor.textContent =
      "No fue posible cargar los productos. Intenta nuevamente.";

    return;
  }

  productos = data || [];

  mostrarDestacados();
  mostrarProductos();
}

// =========================================
// INICIAR APLICACIÓN
// =========================================

crearFiltros();

cargarCatalogo();

cargarColecciones();

console.log("BONIPUFF: Aplicación iniciada 💗");
