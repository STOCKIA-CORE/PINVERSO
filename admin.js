
// ======================================
// BONIPUFF - ADMINISTRACIÓN
// PRODUCTOS, COLECCIONES Y PEDIDOS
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
const listaPedidos = document.getElementById("admin-orders");
const mensajePedidos = document.getElementById("orders-message");
const botonActualizarPedidos = document.getElementById("refresh-orders");

const formularioProducto = document.getElementById("product-form");
const formularioColeccion = document.getElementById("collection-form");
const formularioLogin = document.getElementById("login-form");

const selectorColeccion = document.getElementById("product-collection");

let colecciones = [];
let productosAdmin = [];

const ESTADOS_PEDIDO = [
  "pendiente",
  "confirmado",
  "preparado",
  "enviado",
  "entregado",
  "cancelado"
];

// ======================================
// MENSAJES
// ======================================

function mensaje(elemento, texto) {
  if (elemento) elemento.textContent = texto;
}

function formatoPrecioPedido(valor) {
  return "$" + Number(valor || 0).toLocaleString("es-CL") + " CLP";
}

function fechaPedido(fecha) {
  if (!fecha) return "Fecha no disponible";

  return new Date(fecha).toLocaleString("es-CL", {
    dateStyle: "medium",
    timeStyle: "short"
  });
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

  if (!extension) {
    throw new Error("Formato de imagen no permitido.");
  }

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

if (formularioLogin) {
  formularioLogin.addEventListener("submit", async (event) => {
    event.preventDefault();

    const boton = event.currentTarget.querySelector(
      'button[type="submit"]'
    );

    if (boton) boton.disabled = true;

    try {
      mensaje(loginMessage, "Verificando credenciales...");

      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;

      const { data, error } = await db.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      const user = data.user;

      if (!user || user.id !== ADMIN_UID) {
        throw new Error("El UID del usuario no coincide.");
      }

      const { data: admin, error: adminError } = await db
        .from("administradores")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) throw adminError;
      if (!admin) throw new Error("Administrador no encontrado.");

      loginPanel.hidden = true;
      adminPanel.hidden = false;

      mensaje(loginMessage, "");

      try {
        await cargarTodo();
      } catch (errorCarga) {
        console.error("Error cargando panel:", errorCarga);
        alert("Error cargando datos: " + errorCarga.message);
      }

    } catch (error) {
      console.error("Error de acceso:", error);

      loginPanel.hidden = false;
      adminPanel.hidden = true;

      mensaje(loginMessage, "Error: " + error.message);

    } finally {
      if (boton) boton.disabled = false;
    }
  });
}

// ======================================
// CERRAR SESIÓN
// ======================================

const botonCerrarSesion = document.getElementById("logout-button");

if (botonCerrarSesion) {
  botonCerrarSesion.addEventListener("click", async () => {
    await db.auth.signOut();

    loginPanel.hidden = false;
    adminPanel.hidden = true;

    mensaje(loginMessage, "Sesión cerrada.");
  });
}

// ======================================
// CARGAR TODO
// ======================================

async function cargarTodo() {
  await cargarColecciones();
  await cargarProductos();
  await cargarPedidos();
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

function actualizarSelectorColecciones() {
  if (!selectorColeccion) return;

  selectorColeccion.replaceChildren();

  const individual = document.createElement("option");
  individual.value = "";
  individual.textContent = "Producto individual / Sin colección";

  selectorColeccion.appendChild(individual);

  colecciones
    .filter(c => c.activo)
    .forEach(c => {
      const opcion = document.createElement("option");
      opcion.value = c.id;
      opcion.textContent = c.nombre;
      selectorColeccion.appendChild(opcion);
    });
}

// ======================================
// CREAR COLECCIÓN
// ======================================

if (formularioColeccion) {
  formularioColeccion.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!(await verificarSesion())) {
      mensaje(collectionMessage, "Sesión no autorizada.");
      return;
    }

    mensaje(collectionMessage, "Guardando colección...");

    const nombre = document.getElementById("collection-name").value.trim();
    const descripcion = document.getElementById("collection-description").value.trim();
    const archivo = document.getElementById("collection-image").files[0];
    const activo = document.getElementById("collection-active").checked;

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
}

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
      p => String(p.coleccion_id) === String(coleccion.id)
    ).length;

    const variantes = document.createElement("p");
    variantes.textContent = "Diseños registrados: " + cantidad;

    const estado = document.createElement("p");
    estado.textContent = coleccion.activo ? "Visible" : "Oculta";

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "button";
    editar.textContent = "Editar colección";
    editar.addEventListener("click", () => editarColeccion(coleccion));

    const visibilidad = document.createElement("button");
    visibilidad.type = "button";
    visibilidad.className = "button";
    visibilidad.textContent = coleccion.activo
      ? "Ocultar colección"
      : "Mostrar colección";

    visibilidad.addEventListener("click", () => cambiarEstadoColeccion(coleccion));

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "button";
    eliminar.textContent = "Eliminar colección";
    eliminar.addEventListener("click", () => eliminarColeccion(coleccion));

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
// CAMBIAR ESTADO DE COLECCIÓN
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

  alert("Colección eliminada.");
  await cargarTodo();
}

// ======================================
// AGREGAR PRODUCTO
// ======================================

if (formularioProducto) {
  formularioProducto.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!(await verificarSesion())) {
      mensaje(productMessage, "Sesión no autorizada.");
      return;
    }

    mensaje(productMessage, "Guardando producto...");

    const nombre = document.getElementById("product-name").value.trim();
    const descripcion = document.getElementById("product-description").value.trim();
    const precio = Number(document.getElementById("product-price").value);
    const categoria = document.getElementById("product-category").value;
    const stock = Number(document.getElementById("product-stock").value);
    const tamano = document.getElementById("product-size").value.trim();
    const materiales = document.getElementById("product-material").value.trim();
    const colores = document.getElementById("product-color").value.trim();
    const disponibilidad = document.getElementById("product-availability").value;
    const personalizacion = document.getElementById("product-custom").value;
    const destacado = document.getElementById("product-featured").checked;
    const coleccion_id = selectorColeccion?.value || null;
    const archivo = document.getElementById("product-image").files[0];

    if (
      !nombre ||
      !Number.isInteger(precio) ||
      precio < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      mensaje(productMessage, "Revisa nombre, precio y stock.");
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
}

// ======================================
// CAMBIAR FOTOGRAFÍA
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
    if (listaProductos) {
      listaProductos.textContent =
        "No se pudieron cargar los productos.";
    }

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
  if (!listaProductos) return;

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
      formatoPrecioPedido(producto.precio);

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

      const { error } = await db
        .from("productos")
        .update({ coleccion_id: selector.value || null })
        .eq("id", producto.id);

      if (error) {
        alert("Error: " + error.message);
        return;
      }

      alert("Colección actualizada. 💗");
      await cargarTodo();
    });

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "button";
    editar.textContent = "Editar";
    editar.addEventListener("click", () => editarProducto(producto));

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

    const ocultar = document.createElement("button");
    ocultar.type = "button";
    ocultar.className = "button";
    ocultar.textContent = producto.activo ? "Ocultar" : "Mostrar";
    ocultar.addEventListener("click", () => cambiarVisibilidad(producto));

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

  const descripcion = prompt("Descripción:", producto.descripcion || "");
  if (descripcion === null) return;

  const categoria = prompt("Categoría:", producto.categoria || "Otros");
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
    alert("Revisa nombre, precio y stock.");
    return;
  }

  const destacado = respuesta === "si" || respuesta === "sí";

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
// PEDIDOS - CONFIGURACIÓN
// ======================================

function obtenerNombreItem(item) {
  return item.nombre || item.name || item.producto || "Producto";
}

function obtenerCantidadItem(item) {
  return Number(item.cantidad ?? item.quantity ?? item.qty ?? 1);
}

function obtenerPrecioItem(item) {
  return Number(
    item.precio ?? item.price ?? item.precio_unitario ?? 0
  );
}

function establecerCantidadItem(item, cantidad) {
  if ("cantidad" in item) item.cantidad = cantidad;
  else if ("quantity" in item) item.quantity = cantidad;
  else if ("qty" in item) item.qty = cantidad;
  else item.cantidad = cantidad;
}

function establecerPrecioItem(item, precio) {
  if ("precio" in item) item.precio = precio;
  else if ("price" in item) item.price = precio;
  else if ("precio_unitario" in item) item.precio_unitario = precio;
  else item.precio = precio;
}

// ======================================
// CARGAR PEDIDOS
// ======================================

async function cargarPedidos() {
  if (!listaPedidos) return;

  listaPedidos.textContent = "Cargando pedidos...";

  const { data, error } = await db
    .from("pedidos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error al cargar pedidos:", error);

    listaPedidos.textContent =
      "No se pudieron cargar los pedidos. Revisa los permisos de Supabase.";

    mensaje(mensajePedidos, error.message);
    return;
  }

  listaPedidos.replaceChildren();

  if (!data || data.length === 0) {
    listaPedidos.textContent =
      "Todavía no has recibido pedidos. 💗";

    mensaje(mensajePedidos, "No hay pedidos registrados.");
    return;
  }

  mensaje(mensajePedidos, "Pedidos registrados: " + data.length);

  data.forEach(pedido => mostrarPedido(pedido));
}

// ======================================
// MOSTRAR UN PEDIDO
// ======================================

function mostrarPedido(pedido) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "producto";

  const titulo = document.createElement("h3");
  titulo.textContent =
    "🛍️ Pedido " + (pedido.codigo_pedido || pedido.id);

  const fecha = document.createElement("p");
  fecha.textContent = "Fecha: " + fechaPedido(pedido.created_at);

  const cliente = document.createElement("h4");
  cliente.textContent = "👤 Datos del cliente";

  const nombre = document.createElement("p");
  nombre.textContent =
    "Nombre: " + (pedido.cliente_nombre || "No informado");

  const telefono = document.createElement("p");
  telefono.textContent =
    "Teléfono: " + (pedido.cliente_telefono || "No informado");

  const email = document.createElement("p");
  email.textContent =
    "Correo: " + (pedido.cliente_email || "No informado");

  const productosTitulo = document.createElement("h4");
  productosTitulo.textContent = "🛍️ Productos";

  const productos = document.createElement("div");

  if (Array.isArray(pedido.productos)) {
    pedido.productos.forEach(item => {
      const linea = document.createElement("p");

      linea.textContent =
        obtenerNombreItem(item) +
        " × " + obtenerCantidadItem(item) +
        " — " + formatoPrecioPedido(
          item.subtotal ??
          (obtenerPrecioItem(item) * obtenerCantidadItem(item))
        );

      productos.appendChild(linea);
    });
  } else {
    productos.textContent = "No hay detalle de productos disponible.";
  }

  const subtotal = document.createElement("p");
  subtotal.textContent = "Subtotal: " + formatoPrecioPedido(pedido.subtotal);

  const descuento = document.createElement("p");
  descuento.textContent = "Descuento: " + formatoPrecioPedido(pedido.descuento);

  const total = document.createElement("h3");
  total.textContent = "Total: " + formatoPrecioPedido(pedido.total);

  const entregaTitulo = document.createElement("h4");
  entregaTitulo.textContent = "🚚 Entrega";

  const modalidad = document.createElement("p");
  modalidad.textContent =
    "Modalidad: " + (pedido.modalidad_entrega || "No informada");

  const datosEntrega = document.createElement("pre");
  datosEntrega.style.whiteSpace = "pre-wrap";
  datosEntrega.textContent =
    JSON.stringify(pedido.datos_entrega || {}, null, 2);

  const pago = document.createElement("p");
  pago.textContent =
    "Método de pago: " + (pedido.metodo_pago || "No informado");

  const notas = document.createElement("p");
  notas.textContent = "Notas: " + (pedido.notas || "Sin notas");

  const estadoTitulo = document.createElement("h4");
  estadoTitulo.textContent = "📦 Estado del pedido";

  const selectorEstado = document.createElement("select");

  ESTADOS_PEDIDO.forEach(estado => {
    const opcion = document.createElement("option");
    opcion.value = estado;
    opcion.textContent =
      estado.charAt(0).toUpperCase() + estado.slice(1);
    selectorEstado.appendChild(opcion);
  });

  selectorEstado.value = ESTADOS_PEDIDO.includes(pedido.estado)
    ? pedido.estado
    : "pendiente";

  const guardarEstado = document.createElement("button");
  guardarEstado.type = "button";
  guardarEstado.className = "button";
  guardarEstado.textContent = "Guardar estado";

  guardarEstado.addEventListener("click", async () => {
    await actualizarEstadoPedido(
      pedido,
      selectorEstado.value,
      guardarEstado
    );
  });

  // BOTÓN EDITAR PEDIDO
  // Declarado una sola vez y agregado a la tarjeta.

  const botonEditar = document.createElement("button");
  botonEditar.type = "button";
  botonEditar.className = "button";
  botonEditar.textContent = "✏️ Editar pedido";

  botonEditar.addEventListener("click", () => {
    editarPedido(pedido);
  });

  tarjeta.append(
    titulo,
    fecha,
    cliente,
    nombre,
    telefono,
    email,
    productosTitulo,
    productos,
    subtotal,
    descuento,
    total,
    entregaTitulo,
    modalidad,
    datosEntrega,
    pago,
    notas,
    estadoTitulo,
    selectorEstado,
    guardarEstado,
    botonEditar
  );

  listaPedidos.appendChild(tarjeta);
}


// ======================================
// EDITOR VISUAL DE PEDIDOS BONIPUFF
// ======================================

let pedidoEnEdicion = null;
let productosEditables = [];

// Crear elemento de forma segura
function crearCampoPedido(label, valor, tipo = "text") {
  const contenedor = document.createElement("label");
  contenedor.style.display = "block";
  contenedor.style.marginBottom = "12px";

  const titulo = document.createElement("span");
  titulo.textContent = label;
  titulo.style.display = "block";
  titulo.style.fontWeight = "600";
  titulo.style.marginBottom = "5px";

  const campo = document.createElement("input");
  campo.type = tipo;
  campo.value = valor ?? "";
  campo.style.width = "100%";
  campo.style.boxSizing = "border-box";
  campo.style.padding = "12px";
  campo.style.border = "1px solid #e5c8d8";
  campo.style.borderRadius = "10px";
  campo.style.fontSize = "16px";

  contenedor.append(titulo, campo);
  contenedor.campo = campo;

  return contenedor;
}

// Crear botón del editor
function botonEditor(texto, accion, color = "#9874bd") {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = texto;
  boton.style.background = color;
  boton.style.color = "#fff";
  boton.style.border = "none";
  boton.style.padding = "11px 14px";
  boton.style.borderRadius = "10px";
  boton.style.fontSize = "14px";
  boton.style.cursor = "pointer";
  boton.addEventListener("click", accion);

  return boton;
}

// Crear campo de texto multilínea
function crearAreaPedido(label, valor) {
  const contenedor = document.createElement("label");
  contenedor.style.display = "block";
  contenedor.style.marginBottom = "12px";

  const titulo = document.createElement("span");
  titulo.textContent = label;
  titulo.style.display = "block";
  titulo.style.fontWeight = "600";
  titulo.style.marginBottom = "5px";

  const campo = document.createElement("textarea");
  campo.value = valor ?? "";
  campo.rows = 3;
  campo.style.width = "100%";
  campo.style.boxSizing = "border-box";
  campo.style.padding = "12px";
  campo.style.border = "1px solid #e5c8d8";
  campo.style.borderRadius = "10px";
  campo.style.fontSize = "15px";

  contenedor.append(titulo, campo);
  contenedor.campo = campo;

  return contenedor;
}

// Crear editor
async function editarPedido(pedido) {
  if (!(await verificarSesion())) {
    alert("Sesión no autorizada.");
    return;
  }

  pedidoEnEdicion = pedido;

  productosEditables = Array.isArray(pedido.productos)
    ? pedido.productos.map(item => ({ ...item }))
    : [];

  const fondo = document.createElement("div");
  fondo.id = "bonipuff-editor-pedido";

  Object.assign(fondo.style, {
    position: "fixed",
    inset: "0",
    zIndex: "99999",
    background: "rgba(30,15,25,.65)",
    overflowY: "auto",
    padding: "12px",
    boxSizing: "border-box"
  });

  const panel = document.createElement("div");

  Object.assign(panel.style, {
    background: "#fff7fb",
    color: "#493444",
    maxWidth: "650px",
    width: "100%",
    margin: "15px auto",
    padding: "18px",
    borderRadius: "18px",
    boxSizing: "border-box",
    boxShadow: "0 8px 35px rgba(0,0,0,.2)"
  });

  fondo.appendChild(panel);

  function cerrarEditor() {
    fondo.remove();
    pedidoEnEdicion = null;
    productosEditables = [];
  }

  const encabezado = document.createElement("h2");
  encabezado.textContent =
    "✏️ Editar pedido " +
    (pedido.codigo_pedido || pedido.id);

  encabezado.style.marginTop = "0";

  const cerrar = botonEditor("✕ Cerrar", cerrarEditor, "#777");

  const encabezadoFila = document.createElement("div");
  encabezadoFila.style.display = "flex";
  encabezadoFila.style.justifyContent = "space-between";
  encabezadoFila.style.alignItems = "center";
  encabezadoFila.style.gap = "10px";

  encabezadoFila.append(encabezado, cerrar);
  panel.appendChild(encabezadoFila);

  // ----------------------------------
  // DATOS DEL CLIENTE
  // ----------------------------------

  const tituloCliente = document.createElement("h3");
  tituloCliente.textContent = "👤 Datos del cliente";
  panel.appendChild(tituloCliente);

  const campoNombre = crearCampoPedido(
    "Nombre",
    pedido.cliente_nombre
  );

  const campoTelefono = crearCampoPedido(
    "Teléfono",
    pedido.cliente_telefono
  );

  const campoEmail = crearCampoPedido(
    "Correo electrónico",
    pedido.cliente_email
  );

  panel.append(
    campoNombre,
    campoTelefono,
    campoEmail
  );

  // ----------------------------------
  // AGREGAR PRODUCTOS DEL CATÁLOGO
  // ----------------------------------

  const tituloCatalogo = document.createElement("h3");
  tituloCatalogo.textContent = "🛍️ Agregar desde el catálogo";
  panel.appendChild(tituloCatalogo);

  const selectorProducto = document.createElement("select");

  Object.assign(selectorProducto.style, {
    width: "100%",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid #e5c8d8",
    fontSize: "16px",
    marginBottom: "10px"
  });

  const opcionInicial = document.createElement("option");
  opcionInicial.value = "";
  opcionInicial.textContent = "Selecciona un producto...";
  selectorProducto.appendChild(opcionInicial);

  productosAdmin
    .filter(producto => producto.activo)
    .forEach(producto => {
      const opcion = document.createElement("option");
      opcion.value = String(producto.id);
      opcion.textContent =
        producto.nombre + " — " +
        formatoPrecioPedido(producto.precio);

      selectorProducto.appendChild(opcion);
    });

  const botonAgregarCatalogo = botonEditor(
    "＋ Agregar producto del catálogo",
    () => {
      const producto = productosAdmin.find(
        p => String(p.id) === selectorProducto.value
      );

      if (!producto) {
        alert("Selecciona un producto.");
        return;
      }

      productosEditables.push({
        nombre: producto.nombre,
        cantidad: 1,
        precio: Number(producto.precio),
        subtotal: Number(producto.precio),
        producto_id: producto.id
      });

      selectorProducto.value = "";
      mostrarLineasProductos();
    }
  );

  panel.append(selectorProducto, botonAgregarCatalogo);

  // ----------------------------------
  // AGREGAR PRODUCTO MANUAL
  // ----------------------------------

  const tituloManual = document.createElement("h3");
  tituloManual.textContent = "✍️ Agregar producto manual";
  panel.appendChild(tituloManual);

  const manualNombre = crearCampoPedido(
    "Nombre del producto",
    ""
  );

  const manualPrecio = crearCampoPedido(
    "Precio unitario (CLP)",
    "0",
    "number"
  );

  const manualCantidad = crearCampoPedido(
    "Cantidad",
    "1",
    "number"
  );

  const botonAgregarManual = botonEditor(
    "＋ Agregar producto manual",
    () => {
      const nombre = manualNombre.campo.value.trim();
      const precio = Number(manualPrecio.campo.value);
      const cantidad = Number(manualCantidad.campo.value);

      if (
        !nombre ||
        !Number.isSafeInteger(precio) ||
        precio < 0 ||
        !Number.isSafeInteger(cantidad) ||
        cantidad < 1
      ) {
        alert("Revisa el nombre, precio y cantidad.");
        return;
      }

      productosEditables.push({
        nombre,
        cantidad,
        precio,
        subtotal: precio * cantidad,
        tipo: "manual"
      });

      manualNombre.campo.value = "";
      manualPrecio.campo.value = "0";
      manualCantidad.campo.value = "1";

      mostrarLineasProductos();
    }
  );

  panel.append(
    manualNombre,
    manualPrecio,
    manualCantidad,
    botonAgregarManual
  );

  // ----------------------------------
  // LISTA DE PRODUCTOS
  // ----------------------------------

  const tituloDetalle = document.createElement("h3");
  tituloDetalle.textContent = "📦 Detalle del pedido";
  panel.appendChild(tituloDetalle);

  const lista = document.createElement("div");
  panel.appendChild(lista);

  // ----------------------------------
  // TOTALES
  // ----------------------------------

  const campoDescuento = crearCampoPedido(
    "Descuento en CLP",
    Number(pedido.descuento || 0),
    "number"
  );

  const resumen = document.createElement("div");

  Object.assign(resumen.style, {
    background: "#fff",
    padding: "14px",
    borderRadius: "12px",
    marginTop: "15px",
    border: "1px solid #f0d5e2"
  });

  const subtotalTexto = document.createElement("p");
  const descuentoTexto = document.createElement("p");
  const totalTexto = document.createElement("h2");

  resumen.append(
    subtotalTexto,
    descuentoTexto,
    totalTexto
  );

  panel.append(campoDescuento, resumen);

  function calcularSubtotal() {
    return productosEditables.reduce(
      (suma, item) =>
        suma +
        obtenerPrecioItem(item) *
        obtenerCantidadItem(item),
      0
    );
  }

  function actualizarResumen() {
    const subtotal = calcularSubtotal();
    const descuento = Number(campoDescuento.campo.value || 0);

    subtotalTexto.textContent =
      "Subtotal: " + formatoPrecioPedido(subtotal);

    descuentoTexto.textContent =
      "Descuento: " + formatoPrecioPedido(descuento);

    totalTexto.textContent =
      "TOTAL: " +
      formatoPrecioPedido(subtotal - descuento);

    totalTexto.style.color = "#9874bd";
  }

  campoDescuento.campo.addEventListener(
    "input",
    actualizarResumen
  );

  // ----------------------------------
  // MOSTRAR Y EDITAR PRODUCTOS
  // ----------------------------------

  function mostrarLineasProductos() {
    lista.replaceChildren();

    if (!productosEditables.length) {
      const vacio = document.createElement("p");
      vacio.textContent =
        "Todavía no hay productos en este pedido.";

      lista.appendChild(vacio);
    }

    productosEditables.forEach((item, indice) => {
      const tarjeta = document.createElement("div");

      Object.assign(tarjeta.style, {
        background: "#fff",
        border: "1px solid #eed5e1",
        borderRadius: "12px",
        padding: "12px",
        marginBottom: "12px"
      });

      const nombre = crearCampoPedido(
        "Nombre",
        obtenerNombreItem(item)
      );

      nombre.campo.addEventListener("input", () => {
        const valor = nombre.campo.value;

        if ("nombre" in item) item.nombre = valor;
        else if ("name" in item) item.name = valor;
        else if ("producto" in item) item.producto = valor;
        else item.nombre = valor;

        actualizarResumen();
      });

      const precio = crearCampoPedido(
        "Precio unitario",
        obtenerPrecioItem(item),
        "number"
      );

      precio.campo.addEventListener("input", () => {
        establecerPrecioItem(
          item,
          Number(precio.campo.value)
        );

        actualizarResumen();
        actualizarImporte();
      });

      const cantidad = document.createElement("div");

      Object.assign(cantidad.style, {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        margin: "12px 0"
      });

      const botonMenos = botonEditor("−", () => {
        const nueva = obtenerCantidadItem(item) - 1;

        if (nueva < 1) return;

        establecerCantidadItem(item, nueva);
        cantidadValor.textContent = nueva;
        actualizarImporte();
        actualizarResumen();
      });

      const cantidadValor = document.createElement("strong");
      cantidadValor.textContent = obtenerCantidadItem(item);

      const botonMas = botonEditor("＋", () => {
        const nueva = obtenerCantidadItem(item) + 1;

        if (!Number.isSafeInteger(nueva)) return;

        establecerCantidadItem(item, nueva);
        cantidadValor.textContent = nueva;
        actualizarImporte();
        actualizarResumen();
      });

      const etiquetaCantidad = document.createElement("span");
      etiquetaCantidad.textContent = "Cantidad:";

      cantidad.append(
        etiquetaCantidad,
        botonMenos,
        cantidadValor,
        botonMas
      );

      const importe = document.createElement("p");

      function actualizarImporte() {
        importe.textContent =
          "Importe: " +
          formatoPrecioPedido(
            obtenerPrecioItem(item) *
            obtenerCantidadItem(item)
          );
      }

      actualizarImporte();

      const eliminar = botonEditor(
        "🗑️ Quitar producto",
        () => {
          productosEditables.splice(indice, 1);
          mostrarLineasProductos();
        },
        "#c45b80"
      );

      tarjeta.append(
        nombre,
        precio,
        cantidad,
        importe,
        eliminar
      );

      lista.appendChild(tarjeta);
    });

    actualizarResumen();
  }

  mostrarLineasProductos();

  // ----------------------------------
  // ENTREGA Y PAGO
  // ----------------------------------

  const tituloEntrega = document.createElement("h3");
  tituloEntrega.textContent = "🚚 Entrega y pago";
  panel.appendChild(tituloEntrega);

  const campoModalidad = crearCampoPedido(
    "Modalidad de entrega",
    pedido.modalidad_entrega
  );

  const campoPago = crearCampoPedido(
    "Método de pago",
    pedido.metodo_pago
  );

  const campoDatosEntrega = crearAreaPedido(
    "Datos de entrega (JSON)",
    JSON.stringify(pedido.datos_entrega || {}, null, 2)
  );

  const campoNotas = crearAreaPedido(
    "Notas",
    pedido.notas
  );

  panel.append(
    campoModalidad,
    campoPago,
    campoDatosEntrega,
    campoNotas
  );

  // ----------------------------------
  // GUARDAR PEDIDO
  // ----------------------------------

  const botonGuardar = botonEditor(
    "💗 Guardar cambios del pedido",
    guardarCambios,
    "#9874bd"
  );

  botonGuardar.style.width = "100%";
  botonGuardar.style.padding = "15px";
  botonGuardar.style.marginTop = "15px";
  botonGuardar.style.fontSize = "16px";

  panel.appendChild(botonGuardar);

  const botonCancelar = botonEditor(
    "Cancelar",
    cerrarEditor,
    "#777"
  );

  botonCancelar.style.width = "100%";
  botonCancelar.style.marginTop = "10px";

  panel.appendChild(botonCancelar);

  document.body.appendChild(fondo);

  // ----------------------------------
  // GUARDAR EN SUPABASE
  // ----------------------------------

  async function guardarCambios() {
    if (!(await verificarSesion())) {
      alert("Sesión no autorizada.");
      return;
    }

    const cliente_nombre = campoNombre.campo.value.trim();
    const cliente_telefono = campoTelefono.campo.value.trim();
    const cliente_email = campoEmail.campo.value.trim();

    if (!cliente_nombre) {
      alert("El nombre del cliente es obligatorio.");
      return;
    }

    if (!productosEditables.length) {
      alert("El pedido debe tener al menos un producto.");
      return;
    }

    const productos = productosEditables.map(item => {
      const copia = { ...item };

      const nombre = obtenerNombreItem(copia).trim();
      const cantidad = obtenerCantidadItem(copia);
      const precio = obtenerPrecioItem(copia);

      if (!nombre) {
        throw new Error("Hay un producto sin nombre.");
      }

      if (
        !Number.isSafeInteger(cantidad) ||
        cantidad < 1 ||
        !Number.isSafeInteger(precio) ||
        precio < 0
      ) {
        throw new Error(
          "Revisa los precios y cantidades de los productos."
        );
      }

      establecerCantidadItem(copia, cantidad);
      establecerPrecioItem(copia, precio);

      copia.subtotal = cantidad * precio;

      return copia;
    });

    const subtotal = productos.reduce(
      (suma, item) => suma + item.subtotal,
      0
    );

    const descuento = Number(campoDescuento.campo.value);

    if (
      !Number.isSafeInteger(subtotal) ||
      !Number.isSafeInteger(descuento) ||
      descuento < 0 ||
      descuento > subtotal
    ) {
      alert("El descuento o subtotal no son válidos.");
      return;
    }

    const total = subtotal - descuento;

    let datos_entrega;

    try {
      datos_entrega = JSON.parse(
        campoDatosEntrega.campo.value || "{}"
      );

      if (
        !datos_entrega ||
        typeof datos_entrega !== "object" ||
        Array.isArray(datos_entrega)
      ) {
        throw new Error("Debe ser un objeto JSON.");
      }
    } catch (error) {
      alert("Revisa los datos de entrega: " + error.message);
      return;
    }

    const confirmar = confirm(
      "¿Guardar los cambios de este pedido?\n\n" +
      "Cliente: " + cliente_nombre + "\n" +
      "Productos: " + productos.length + "\n" +
      "Subtotal: " + formatoPrecioPedido(subtotal) + "\n" +
      "Descuento: " + formatoPrecioPedido(descuento) + "\n" +
      "Total: " + formatoPrecioPedido(total) + "\n\n" +
      "Se actualizará el pedido existente."
    );

    if (!confirmar) return;

    botonGuardar.disabled = true;
    botonGuardar.textContent = "Guardando...";

    try {
      const actualizacion = {
        cliente_nombre,
        cliente_telefono,
        cliente_email,
        productos,
        subtotal,
        descuento,
        total,
        modalidad_entrega: campoModalidad.campo.value.trim(),
        datos_entrega,
        metodo_pago: campoPago.campo.value.trim(),
        notas: campoNotas.campo.value.trim()
      };

      const { data, error } = await db
        .from("pedidos")
        .update(actualizacion)
        .eq("id", pedido.id)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "No se confirmó la actualización. Revisa los permisos."
        );
      }

      alert("¡Pedido actualizado correctamente! 💗");

      cerrarEditor();
      await cargarPedidos();

    } catch (error) {
      console.error("Error al guardar pedido:", error);

      alert("No se pudo guardar: " + error.message);

      botonGuardar.disabled = false;
      botonGuardar.textContent =
        "💗 Guardar cambios del pedido";
    }
  }
}

// ======================================
// ACTUALIZAR ESTADO DEL PEDIDO
// ======================================

async function actualizarEstadoPedido(
  pedido,
  nuevoEstado,
  boton
) {
  if (!ESTADOS_PEDIDO.includes(nuevoEstado)) {
    alert("Estado de pedido no válido.");
    return;
  }

  if (!(await verificarSesion())) {
    alert("Tu sesión no está autorizada.");
    return;
  }

  boton.disabled = true;
  boton.textContent = "Guardando...";

  try {
    const { data, error } = await db
      .from("pedidos")
      .update({ estado: nuevoEstado })
      .eq("id", pedido.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("No se confirmó la actualización.");
    }

    alert("¡Estado del pedido actualizado! 💗");

    await cargarPedidos();

  } catch (error) {
    console.error("Error al actualizar pedido:", error);

    alert("No se pudo actualizar: " + error.message);

    boton.disabled = false;
    boton.textContent = "Guardar estado";
  }
}

// ======================================
// ACTUALIZAR PEDIDOS MANUALMENTE
// ======================================

if (botonActualizarPedidos) {
  botonActualizarPedidos.addEventListener("click", async () => {
    if (!(await verificarSesion())) {
      alert("Sesión no autorizada.");
      return;
    }

    botonActualizarPedidos.disabled = true;

    try {
      await cargarPedidos();
    } finally {
      botonActualizarPedidos.disabled = false;
    }
  });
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
