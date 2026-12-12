
// ======================================
// BONIPUFF - ADMINISTRACIÓN
// COLECCIONES Y VARIANTES
// ======================================

const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";
const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const ADMIN_UID = "de8fb451-9ac5-4f99-95f5-b914585a222a";
const BUCKET = "Fotos-pines";

const loginPanel = document.getElementById("login-panel");
const adminPanel = document.getElementById("admin-panel");
const loginMessage = document.getElementById("login-message");
const productMessage = document.getElementById("product-message");
const collectionMessage = document.getElementById("collection-message");

const listaProductos = document.getElementById("admin-products");
const listaColecciones = document.getElementById("admin-collections");

const formularioProducto = document.getElementById("product-form");
const formularioColeccion = document.getElementById("collection-form");

const selectorColeccion = document.getElementById("product-collection");

let colecciones = [];
let productosAdmin = [];

// ======================================
// MENSAJES
// ======================================

function mensaje(elemento, texto) {
  if (elemento) elemento.textContent = texto;
}

// ======================================
// FOTOGRAFÍAS
// ======================================

function crearNombreArchivo(archivo) {
  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  }[archivo.type];

  return crypto.randomUUID() + "." + extension;
}

async function subirFotografia(archivo) {
  if (!archivo) return "";

  const tiposPermitidos = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (
    !tiposPermitidos.includes(archivo.type) ||
    archivo.size > 5 * 1024 * 1024
  ) {
    throw new Error("Usa JPG, PNG o WEBP de máximo 5 MB.");
  }

  const nombreArchivo = crearNombreArchivo(archivo);

  const { error } = await db.storage
    .from(BUCKET)
    .upload(nombreArchivo, archivo, {
      contentType: archivo.type,
      upsert: false
    });

  if (error) throw error;

  const { data } = db.storage
    .from(BUCKET)
    .getPublicUrl(nombreArchivo);

  return data.publicUrl;
}

// ======================================
// AUTORIZACIÓN
// ======================================

async function verificarSesion() {
  const {
    data: { user },
    error: authError
  } = await db.auth.getUser();

  if (authError || !user || user.id !== ADMIN_UID) {
    return false;
  }

  const { data, error } = await db
    .from("administradores")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return !error && !!data;
}

async function verificarAdministrador() {
  const autorizado = await verificarSesion();

  if (!autorizado) {
    loginPanel.hidden = false;
    adminPanel.hidden = true;
    return false;
  }

  loginPanel.hidden = true;
  adminPanel.hidden = false;

  await cargarTodo();

  return true;
}

// ======================================
// INICIAR SESIÓN
// ======================================

document.getElementById("login-form")
.addEventListener("submit", async (event) => {
  event.preventDefault();

  mensaje(loginMessage, "Verificando acceso...");

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const { error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    mensaje(loginMessage, "No se pudo iniciar sesión. Revisa tus datos.");
    return;
  }

  const autorizado = await verificarAdministrador();

  mensaje(
    loginMessage,
    autorizado ? "" : "Acceso no autorizado."
  );
});

// ======================================
// CERRAR SESIÓN
// ======================================

document.getElementById("logout-button")
.addEventListener("click", async () => {
  await db.auth.signOut();

  loginPanel.hidden = false;
  adminPanel.hidden = true;

  mensaje(loginMessage, "Sesión cerrada.");
});

// ======================================
// CARGAR TODO
// ======================================

async function cargarTodo() {
  await cargarColecciones();
  await cargarProductos();
}

// ======================================
// COLECCIONES
// ======================================

async function cargarColecciones() {
  const { data, error } = await db
    .from("colecciones")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error colecciones:", error);

    if (listaColecciones) {
      listaColecciones.textContent =
        "No se pudieron cargar las colecciones.";
    }

    return;
  }

  colecciones = data || [];

  actualizarSelectorColecciones();
  mostrarColecciones();
}

// ======================================
// SELECTOR DE COLECCIONES
// ======================================

function actualizarSelectorColecciones() {
  if (!selectorColeccion) return;

  selectorColeccion.replaceChildren();

  const individual = document.createElement("option");
  individual.value = "";
  individual.textContent = "Producto individual / Sin colección";

  selectorColeccion.appendChild(individual);

  colecciones
    .filter(coleccion => coleccion.activo)
    .forEach(coleccion => {
      const opcion = document.createElement("option");

      opcion.value = coleccion.id;
      opcion.textContent = coleccion.nombre;

      selectorColeccion.appendChild(opcion);
    });
}

// ======================================
// CREAR COLECCIÓN
// ======================================

formularioColeccion.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!(await verificarSesion())) {
    mensaje(collectionMessage, "Sesión no autorizada.");
    return;
  }

  mensaje(collectionMessage, "Guardando colección...");

  const nombre = document
    .getElementById("collection-name")
    .value.trim();

  const descripcion = document
    .getElementById("collection-description")
    .value.trim();

  const archivo = document
    .getElementById("collection-image")
    .files[0];

  const activo = document
    .getElementById("collection-active")
    .checked;

  if (!nombre) {
    mensaje(collectionMessage, "Escribe un nombre.");
    return;
  }

  try {
    let imagen_url = "";

    if (archivo) {
      imagen_url = await subirFotografia(archivo);
    }

    const { error } = await db
      .from("colecciones")
      .insert([{
        nombre,
        descripcion,
        imagen_url,
        activo
      }]);

    if (error) throw error;

    formularioColeccion.reset();

    document.getElementById("collection-active").checked = true;

    mensaje(collectionMessage, "¡Colección creada correctamente! 💗");

    await cargarColecciones();

  } catch (error) {
    console.error(error);
    mensaje(collectionMessage, "Error: " + error.message);
  }
});

// ======================================
// MOSTRAR COLECCIONES
// ======================================

function mostrarColecciones() {
  if (!listaColecciones) return;

  listaColecciones.replaceChildren();

  if (!colecciones.length) {
    listaColecciones.textContent =
      "Todavía no tienes colecciones. 🎀";
    return;
  }

  colecciones.forEach(coleccion => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "producto";

    if (coleccion.imagen_url) {
      const imagen = document.createElement("img");

      imagen.src = coleccion.imagen_url;
      imagen.alt = coleccion.nombre;
      imagen.loading = "lazy";

      tarjeta.appendChild(imagen);
    }

    const nombre = document.createElement("h3");
    nombre.textContent = "🎀 " + coleccion.nombre;

    const descripcion = document.createElement("p");
    descripcion.textContent = coleccion.descripcion || "";

    const cantidad = productosAdmin.filter(
      producto => String(producto.coleccion_id) === String(coleccion.id)
    ).length;

    const variantes = document.createElement("p");
    variantes.textContent =
      "Diseños registrados: " + cantidad;

    const estado = document.createElement("p");
    estado.textContent = coleccion.activo ? "Visible" : "Oculta";

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "button";
    editar.textContent = "Editar colección";

    editar.addEventListener("click", () => {
      editarColeccion(coleccion);
    });

    const visibilidad = document.createElement("button");
    visibilidad.type = "button";
    visibilidad.className = "button";
    visibilidad.textContent =
      coleccion.activo ? "Ocultar colección" : "Mostrar colección";

    visibilidad.addEventListener("click", () => {
      cambiarEstadoColeccion(coleccion);
    });

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "button";
    eliminar.textContent = "Eliminar colección";

    eliminar.addEventListener("click", () => {
      eliminarColeccion(coleccion);
    });

    tarjeta.append(
      nombre,
      descripcion,
      variantes,
      estado,
      editar,
      visibilidad,
      eliminar
    );

    listaColecciones.appendChild(tarjeta);
  });
}

// ======================================
// EDITAR COLECCIÓN
// ======================================

async function editarColeccion(coleccion) {
  if (!(await verificarSesion())) return;

  const nombre = prompt("Nombre:", coleccion.nombre);
  if (nombre === null) return;

  const descripcion = prompt(
    "Descripción:",
    coleccion.descripcion || ""
  );

  if (descripcion === null) return;

  if (!nombre.trim()) {
    alert("El nombre no puede estar vacío.");
    return;
  }

  const { error } = await db
    .from("colecciones")
    .update({
      nombre: nombre.trim(),
      descripcion: descripcion.trim()
    })
    .eq("id", coleccion.id);

  if (error) {
    alert("Error: " + error.message);
    return;
  }

  alert("¡Colección actualizada! 💗");
  await cargarColecciones();
}

// ======================================
// MOSTRAR / OCULTAR COLECCIÓN
// ======================================

async function cambiarEstadoColeccion(coleccion) {
  if (!(await verificarSesion())) return;

  const { error } = await db
    .from("colecciones")
    .update({ activo: !coleccion.activo })
    .eq("id", coleccion.id);

  if (error) {
    alert("Error: " + error.message);
    return;
  }

  await cargarColecciones();
}

// ======================================
// ELIMINAR COLECCIÓN
// ======================================

async function eliminarColeccion(coleccion) {
  if (!(await verificarSesion())) return;

  const confirmar = confirm(
    '¿Eliminar la colección "' + coleccion.nombre +
    '"? Los productos asociados se conservarán como individuales.'
  );

  if (!confirmar) return;

  const { error } = await db
    .from("colecciones")
    .delete()
    .eq("id", coleccion.id);

  if (error) {
    alert("No se pudo eliminar: " + error.message);
    return;
  }

  alert("Colección eliminada. Los productos se conservaron.");
  await cargarTodo();
}

// ======================================
// AGREGAR PRODUCTO O VARIANTE
// ======================================

formularioProducto.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!(await verificarSesion())) {
    mensaje(productMessage, "Sesión no autorizada.");
    return;
  }

  mensaje(productMessage, "Guardando producto...");

  const nombre = document.getElementById("product-name").value.trim();

  const descripcion =
    document.getElementById("product-description").value.trim();

  const precio =
    Number(document.getElementById("product-price").value);

  const categoria =
    document.getElementById("product-category").value;

  const stock =
    Number(document.getElementById("product-stock").value);

  const tamano =
    document.getElementById("product-size").value.trim();

  const materiales =
    document.getElementById("product-material").value.trim();

  const colores =
    document.getElementById("product-color").value.trim();

  const disponibilidad =
    document.getElementById("product-availability").value;

  const personalizacion =
    document.getElementById("product-custom").value;

  const destacado =
    document.getElementById("product-featured").checked;

  const coleccion_id =
    selectorColeccion.value || null;

  const archivo =
    document.getElementById("product-image").files[0];

  if (
    !nombre ||
    !Number.isInteger(precio) ||
    precio < 0 ||
    !Number.isInteger(stock) ||
    stock < 0
  ) {
    mensaje(productMessage, "Revisa el nombre, precio y stock.");
    return;
  }

  try {
    let imagen_url = "";

    if (archivo) {
      imagen_url = await subirFotografia(archivo);
    }

    const { error } = await db
      .from("productos")
      .insert([{
        nombre,
        descripcion,
        precio,
        categoria,
        stock,
        tamano,
        materiales,
        colores,
        disponibilidad,
        personalizacion,
        imagen_url,
        coleccion_id,
        activo: true,
        destacado
      }]);

    if (error) throw error;

    formularioProducto.reset();

    document.getElementById("product-stock").value = "0";

    mensaje(productMessage, "¡Producto guardado correctamente! 💗");

    await cargarTodo();

  } catch (error) {
    console.error(error);
    mensaje(productMessage, "Error: " + error.message);
  }
});

// ======================================
// CAMBIAR FOTOGRAFÍA DE PRODUCTO
// ======================================

async function cambiarFotografia(producto, archivo) {
  if (!archivo) return;

  try {
    if (!(await verificarSesion())) {
      alert("Sesión no autorizada.");
      return;
    }

    const nuevaImagen = await subirFotografia(archivo);

    const { error } = await db
      .from("productos")
      .update({ imagen_url: nuevaImagen })
      .eq("id", producto.id);

    if (error) throw error;

    alert("¡Fotografía actualizada! 💗");

    await cargarProductos();

  } catch (error) {
    alert("Error: " + error.message);
  }
}

// ======================================
// CARGAR PRODUCTOS
// ======================================

async function cargarProductos() {
  const { data, error } = await db
    .from("productos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    listaProductos.textContent =
      "No se pudieron cargar los productos.";

    console.error(error);
    return;
  }

  productosAdmin = data || [];

  mostrarProductos();
  mostrarColecciones();
}

// ======================================
// MOSTRAR PRODUCTOS
// ======================================

function mostrarProductos() {
  listaProductos.replaceChildren();

  if (!productosAdmin.length) {
    listaProductos.textContent =
      "Todavía no tienes productos registrados.";
    return;
  }

  productosAdmin.forEach(producto => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "producto";

    if (producto.imagen_url) {
      const imagen = document.createElement("img");

      imagen.src = producto.imagen_url;
      imagen.alt = producto.nombre;
      imagen.loading = "lazy";

      tarjeta.appendChild(imagen);
    }

    const nombre = document.createElement("h3");
    nombre.textContent = producto.nombre;

    const precio = document.createElement("p");
    precio.textContent =
      "$" + Number(producto.precio).toLocaleString("es-CL");

    const categoria = document.createElement("p");
    categoria.textContent = "Categoría: " + producto.categoria;

    const stock = document.createElement("p");
    stock.textContent = "Stock individual: " + producto.stock;

    const estado = document.createElement("p");
    estado.textContent = producto.activo ? "Visible" : "Oculto";

    const coleccion = document.createElement("p");
    const coleccionEncontrada = colecciones.find(
      c => String(c.id) === String(producto.coleccion_id)
    );

    coleccion.textContent = coleccionEncontrada
      ? "Colección: " + coleccionEncontrada.nombre
      : "Producto individual / Sin colección";

    // ASIGNAR COLECCIÓN

    const selector = document.createElement("select");

    const opcionIndividual = document.createElement("option");
    opcionIndividual.value = "";
    opcionIndividual.textContent = "Sin colección";

    selector.appendChild(opcionIndividual);

    colecciones.forEach(c => {
      const opcion = document.createElement("option");

      opcion.value = c.id;
      opcion.textContent = c.nombre;

      selector.appendChild(opcion);
    });

    selector.value = producto.coleccion_id || "";

    const guardarColeccion = document.createElement("button");
    guardarColeccion.type = "button";
    guardarColeccion.className = "button";
    guardarColeccion.textContent = "Guardar colección";

    guardarColeccion.addEventListener("click", async () => {
      if (!(await verificarSesion())) return;

      const nuevoId = selector.value || null;

      const { error } = await db
        .from("productos")
        .update({ coleccion_id: nuevoId })
        .eq("id", producto.id);

      if (error) {
        alert("Error: " + error.message);
        return;
      }

      alert("Colección del producto actualizada. 💗");
      await cargarTodo();
    });

    // EDITAR

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "button";
    editar.textContent = "Editar";

    editar.addEventListener("click", () => editarProducto(producto));

    // CAMBIAR FOTOGRAFÍA

    const cambiarFoto = document.createElement("button");
    cambiarFoto.type = "button";
    cambiarFoto.className = "button";
    cambiarFoto.textContent = "Cambiar fotografía";

    const selectorFoto = document.createElement("input");
    selectorFoto.type = "file";
    selectorFoto.accept = "image/jpeg,image/png,image/webp";
    selectorFoto.hidden = true;

    cambiarFoto.addEventListener("click", () => selectorFoto.click());

    selectorFoto.addEventListener("change", async () => {
      const archivo = selectorFoto.files[0];

      if (archivo) {
        await cambiarFotografia(producto, archivo);
      }

      selectorFoto.value = "";
    });

    // OCULTAR / MOSTRAR

    const ocultar = document.createElement("button");
    ocultar.type = "button";
    ocultar.className = "button";
    ocultar.textContent = producto.activo ? "Ocultar" : "Mostrar";

    ocultar.addEventListener("click", () => cambiarVisibilidad(producto));

    // ELIMINAR

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "button";
    eliminar.textContent = "Eliminar";

    eliminar.addEventListener("click", () => eliminarProducto(producto));

    tarjeta.append(
      nombre,
      precio,
      categoria,
      stock,
      estado,
      coleccion,
      selector,
      guardarColeccion,
      editar,
      cambiarFoto,
      selectorFoto,
      ocultar,
      eliminar
    );

    listaProductos.appendChild(tarjeta);
  });
}

// ======================================
// EDITAR PRODUCTO
// ======================================

async function editarProducto(producto) {
  if (!(await verificarSesion())) return;

  const nombre = prompt("Nombre:", producto.nombre);
  if (nombre === null) return;

  const precioTexto = prompt("Precio CLP:", producto.precio);
  if (precioTexto === null) return;

  const stockTexto = prompt("Stock individual:", producto.stock);
  if (stockTexto === null) return;

  const descripcion = prompt(
    "Descripción:",
    producto.descripcion || ""
  );

  if (descripcion === null) return;

  const categoria = prompt(
    "Categoría:",
    producto.categoria || "Otros"
  );

  if (categoria === null) return;

  const tamano = prompt("Tamaño:", producto.tamano || "");
  if (tamano === null) return;

  const materiales = prompt("Materiales:", producto.materiales || "");
  if (materiales === null) return;

  const colores = prompt("Colores:", producto.colores || "");
  if (colores === null) return;

  const disponibilidad = prompt(
    "Disponibilidad:",
    producto.disponibilidad || "Disponible"
  );

  if (disponibilidad === null) return;

  const personalizacion = prompt(
    "Personalización:",
    producto.personalizacion || "No"
  );

  if (personalizacion === null) return;

  const destacadoRespuesta = prompt(
    "¿Destacar? Escribe sí o no:",
    producto.destacado ? "sí" : "no"
  );

  if (destacadoRespuesta === null) return;

  const respuesta = destacadoRespuesta.toLowerCase().trim();

  if (!["si", "sí", "no"].includes(respuesta)) {
    alert("Escribe sí o no.");
    return;
  }

  const precio = Number(precioTexto);
  const stock = Number(stockTexto);

  if (
    !nombre.trim() ||
    !Number.isInteger(precio) ||
    precio < 0 ||
    !Number.isInteger(stock) ||
    stock < 0
  ) {
    alert("Revisa el nombre, precio y stock.");
    return;
  }

  const destacado =
    respuesta === "si" || respuesta === "sí";

  const { error } = await db
    .from("productos")
    .update({
      nombre: nombre.trim(),
      precio,
      stock,
      descripcion,
      categoria: categoria.trim() || "Otros",
      tamano: tamano.trim(),
      materiales: materiales.trim(),
      colores: colores.trim(),
      disponibilidad: disponibilidad.trim(),
      personalizacion: personalizacion.trim(),
      destacado
    })
    .eq("id", producto.id);

  if (error) {
    alert("No se pudo actualizar: " + error.message);
    return;
  }

  alert("¡Producto actualizado correctamente! 💗");
  await cargarTodo();
}

// ======================================
// VISIBILIDAD DE PRODUCTOS
// ======================================

async function cambiarVisibilidad(producto) {
  if (!(await verificarSesion())) return;

  const { error } = await db
    .from("productos")
    .update({ activo: !producto.activo })
    .eq("id", producto.id);

  if (error) {
    alert("Error: " + error.message);
    return;
  }

  await cargarProductos();
}

// ======================================
// ELIMINAR PRODUCTOS
// ======================================

async function eliminarProducto(producto) {
  if (!(await verificarSesion())) return;

  const confirmar = confirm(
    '¿Eliminar definitivamente "' + producto.nombre + '"?'
  );

  if (!confirmar) return;

  const { data, error } = await db
    .from("productos")
    .delete()
    .eq("id", producto.id)
    .select("id");

  if (error || !data || data.length === 0) {
    alert(
      "No se pudo eliminar: " +
      (error ? error.message : "Revisa los permisos.")
    );
    return;
  }

  alert("Producto eliminado correctamente.");
  await cargarTodo();
}

// ======================================
// CONTROL DE SESIÓN
// ======================================

db.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    loginPanel.hidden = false;
    adminPanel.hidden = true;
  }
});

// ======================================
// INICIAR ADMINISTRACIÓN
// ======================================

verificarAdministrador();
