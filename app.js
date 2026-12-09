
// ======================================
// BONIPUFF - CATÁLOGO PÚBLICO
// ======================================

const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";

const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const contenedor = document.getElementById("productos");
const buscador = document.getElementById("buscador-productos");
const filtros = document.getElementById("filtros-catalogo");
const contenedorDestacados = document.getElementById("productos-destacados");
const WHATSAPP = "56988018038";

let productos = [];
let categoriaActual = "todos";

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
