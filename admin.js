
// ======================================
// BONIPUFF - PANEL DE ADMINISTRACIÓN
// ======================================

const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";
const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const ADMIN_UID = "de8fb451-9ac5-4f99-95f5-b914585a222a";

// Conservamos el almacenamiento existente de fotografías.
const BUCKET = "Fotos-pines";

const loginPanel = document.getElementById("login-panel");
const adminPanel = document.getElementById("admin-panel");
const loginMessage = document.getElementById("login-message");
const productMessage = document.getElementById("product-message");

function mensaje(elemento, texto) {
  elemento.textContent = texto;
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
  const { data: { user }, error: authError } =
    await db.auth.getUser();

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
    await db.auth.signOut();
    loginPanel.hidden = false;
    adminPanel.hidden = true;
    return false;
  }

  loginPanel.hidden = true;
  adminPanel.hidden = false;

  await cargarProductos();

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

  if (autorizado) {
    mensaje(loginMessage, "");
  } else {
    mensaje(loginMessage, "Acceso no autorizado.");
  }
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
// AGREGAR PRODUCTO
// ======================================

document.getElementById("product-form")
.addEventListener("submit", async (event) => {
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
        activo: true,
        destacado: destacado
      }]);

    if (error) throw error;

    document.getElementById("product-form").reset();

    document.getElementById("product-stock").value = "0";

    mensaje(productMessage, "¡Producto guardado correctamente! 💗");

    await cargarProductos();

  } catch (error) {
    mensaje(productMessage, "Error: " + error.message);
  }
});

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

    alert("¡Fotografía actualizada correctamente! 💗");

    await cargarProductos();

  } catch (error) {
    alert("Error al cambiar fotografía: " + error.message);
  }
}

// ======================================
// MOSTRAR PRODUCTOS
// ======================================

async function cargarProductos() {
  const lista = document.getElementById("admin-products");

  lista.textContent = "Cargando productos...";

  const { data, error } = await db
    .from("productos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    lista.textContent = "No se pudieron cargar los productos.";
    console.error(error);
    return;
  }

  lista.replaceChildren();

  if (!data.length) {
    lista.textContent = "Todavía no tienes productos registrados.";
    return;
  }

  data.forEach(producto => {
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

    const tamano = document.createElement("p");
    tamano.textContent = "Tamaño: " + (producto.tamano || "No especificado");

    const materiales = document.createElement("p");
    materiales.textContent = "Materiales: " + (producto.materiales || "No especificados");

    const colores = document.createElement("p");
    colores.textContent = "Colores: " + (producto.colores || "No especificados");

    const disponibilidad = document.createElement("p");
    disponibilidad.textContent = "Disponibilidad: " + (producto.disponibilidad || "Disponible");

    const personalizacion = document.createElement("p");
    personalizacion.textContent = "Personalizable: " + (producto.personalizacion || "No");

    const stock = document.createElement("p");
    stock.textContent = "Stock: " + producto.stock;

    const estado = document.createElement("p");
    estado.textContent = producto.activo ? "Visible" : "Oculto";

    // BOTÓN EDITAR
    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "button";
    editar.textContent = "Editar";
    editar.addEventListener("click", () => editarProducto(producto));

    // BOTÓN CAMBIAR FOTOGRAFÍA
    const cambiarFoto = document.createElement("button");
    cambiarFoto.type = "button";
    cambiarFoto.className = "button";
    cambiarFoto.textContent = "Cambiar fotografía";

    const selectorFoto = document.createElement("input");
    selectorFoto.type = "file";
    selectorFoto.accept = "image/jpeg,image/png,image/webp";
    selectorFoto.hidden = true;

    cambiarFoto.addEventListener("click", () => {
      selectorFoto.click();
    });

    selectorFoto.addEventListener("change", async () => {
      const archivo = selectorFoto.files[0];

      if (archivo) {
        await cambiarFotografia(producto, archivo);
      }

      selectorFoto.value = "";
    });

    // BOTÓN OCULTAR
    const ocultar = document.createElement("button");
    ocultar.type = "button";
    ocultar.className = "button";
    ocultar.textContent = producto.activo ? "Ocultar" : "Mostrar";
    ocultar.addEventListener("click", () => cambiarVisibilidad(producto));

    // BOTÓN ELIMINAR
    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "button";
    eliminar.textContent = "Eliminar";
    eliminar.style.background = "#c04c91";
    eliminar.addEventListener("click", () => eliminarProducto(producto));

    tarjeta.append(
      nombre,
      precio,
      categoria,
      tamano,
      materiales,
      colores,
      disponibilidad,
      personalizacion,
      stock,
      estado,
      editar,
      cambiarFoto,
      selectorFoto,
      ocultar,
      eliminar
    );

    lista.appendChild(tarjeta);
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

  const stockTexto = prompt("Stock:", producto.stock);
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

  const tamano = prompt(
    "Tamaño aproximado:",
    producto.tamano || ""
  );
  if (tamano === null) return;

  const materiales = prompt(
    "Materiales:",
    producto.materiales || ""
  );
  if (materiales === null) return;

  const colores = prompt(
    "Colores:",
    producto.colores || ""
  );
  if (colores === null) return;

  const disponibilidad = prompt(
    "Disponibilidad (Disponible, Por encargo, Agotado):",
    producto.disponibilidad || "Disponible"
  );
  if (disponibilidad === null) return;

  const personalizacion = prompt(
    "Personalización (Sí, No o Consultar):",
    producto.personalizacion || "No"
  );
  if (personalizacion === null) return;

  const destacadoRespuesta = prompt(
  "¿Quieres destacar este producto? Escribe sí o no:",
  producto.destacado ? "sí" : "no"
);

if (destacadoRespuesta === null) return;

const respuestaDestacado = destacadoRespuesta
  .toLowerCase()
  .trim();

if (!["si", "sí", "no"].includes(respuestaDestacado)) {
  alert("Escribe sí o no para el destacado.");
  return;
}

const destacado =
  respuestaDestacado === "si" ||
  respuestaDestacado === "sí";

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

  let imagen_url = producto.imagen_url || "";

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
destacado: destacado,
imagen_url
    })
    .eq("id", producto.id);

  if (error) {
    alert("No se pudo actualizar: " + error.message);
    return;
  }

  alert("¡Producto actualizado correctamente! 💗");

  await cargarProductos();
}

// ======================================
// MOSTRAR / OCULTAR PRODUCTOS
// ======================================

async function cambiarVisibilidad(producto) {
  if (!(await verificarSesion())) return;

  const nuevoEstado = !producto.activo;

  const { error } = await db
    .from("productos")
    .update({ activo: nuevoEstado })
    .eq("id", producto.id);

  if (error) {
    alert("No se pudo cambiar la visibilidad: " + error.message);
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

  mensaje(productMessage, "Eliminando producto...");

  const { data, error } = await db
    .from("productos")
    .delete()
    .eq("id", producto.id)
    .select("id");

  if (error) {
    mensaje(productMessage, "Error: " + error.message);
    return;
  }

  if (!data || data.length === 0) {
    mensaje(productMessage, "No se pudo eliminar. Revisa los permisos.");
    return;
  }

  mensaje(productMessage, "Producto eliminado correctamente.");

  await cargarProductos();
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

// COMPROBAR SESIÓN AL ABRIR

verificarAdministrador();
