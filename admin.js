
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

function mensaje(elemento, texto) {
  elemento.textContent = texto;
}

function crearNombreArchivo(archivo) {
  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  }[archivo.type];

  const id = crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2);

  return id + "." + extension;
}

async function subirFotografia(archivo) {
  const tiposPermitidos = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!tiposPermitidos.includes(archivo.type) ||
      archivo.size > 5 * 1024 * 1024) {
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

async function verificarSesion() {
  const { data: { user } } = await db.auth.getUser();

  if (!user || user.id !== ADMIN_UID) {
    mensaje(productMessage, "Tu sesión no está autorizada.");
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
  const { data: { user } } = await db.auth.getUser();

  if (!user || user.id !== ADMIN_UID) {
    await db.auth.signOut();
    loginPanel.hidden = false;
    adminPanel.hidden = true;
    return false;
  }

  const { data, error } = await db
    .from("administradores")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    await db.auth.signOut();
    loginPanel.hidden = false;
    adminPanel.hidden = true;
    mensaje(loginMessage, "No tienes permisos de administración.");
    return false;
  }

  loginPanel.hidden = true;
  adminPanel.hidden = false;

  await cargarProductos();
  return true;
}

// INICIAR SESIÓN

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

  if (!autorizado) {
    mensaje(loginMessage, "Acceso no autorizado.");
  }
});

// CERRAR SESIÓN

document.getElementById("logout-button")
.addEventListener("click", async () => {
  await db.auth.signOut();
  loginPanel.hidden = false;
  adminPanel.hidden = true;
  mensaje(loginMessage, "Sesión cerrada.");
});

// AGREGAR PRODUCTO Y FOTOGRAFÍA

document.getElementById("product-form")
.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!(await verificarSesion())) return;

  mensaje(productMessage, "Guardando producto...");

  const nombre = document.getElementById("product-name").value.trim();
  const descripcion = document.getElementById("product-description").value.trim();
  const precio = Number(document.getElementById("product-price").value);
  const categoria = document.getElementById("product-category").value.trim() || "General";
  const stock = Number(document.getElementById("product-stock").value);
  const archivo = document.getElementById("product-image").files[0];

  if (!nombre || !Number.isInteger(precio) || precio < 0 ||
      !Number.isInteger(stock) || stock < 0) {
    mensaje(productMessage, "Revisa el nombre, precio y stock.");
    return;
  }

  let imagen_url = "";

  try {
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
        imagen_url,
        activo: true
      }]);

    if (error) throw error;

    document.getElementById("product-form").reset();
    document.getElementById("product-category").value = "General";
    document.getElementById("product-stock").value = "0";

    mensaje(productMessage, "¡Producto guardado correctamente!");

    await cargarProductos();

  } catch (error) {
    mensaje(productMessage, "Error: " + error.message);
  }
});

// MOSTRAR PRODUCTOS

async function cargarProductos() {
  const lista = document.getElementById("admin-products");
  lista.textContent = "Cargando...";

  const { data, error } = await db
    .from("productos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    lista.textContent = "No se pudieron cargar los productos.";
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
      tarjeta.appendChild(imagen);
    }

    const nombre = document.createElement("h3");
    nombre.textContent = producto.nombre;

    const precio = document.createElement("p");
    precio.textContent = "$" +
      Number(producto.precio).toLocaleString("es-CL");

    const stock = document.createElement("p");
    stock.textContent = "Stock: " + producto.stock;

    const estado = document.createElement("p");
    estado.textContent = producto.activo ? "Visible" : "Oculto";

    const editar = document.createElement("button");
    editar.className = "button";
    editar.textContent = "Editar";
    editar.addEventListener("click", () => editarProducto(producto));

    
const ocultar = document.createElement("button");
ocultar.className = "button";
ocultar.textContent = producto.activo ? "Ocultar" : "Mostrar";
ocultar.addEventListener("click", () => cambiarVisibilidad(producto));

const eliminar = document.createElement("button");
eliminar.className = "button";
eliminar.textContent = "Eliminar";
eliminar.style.background = "#c04c91";
eliminar.addEventListener("click", () => eliminarProducto(producto));

tarjeta.append(nombre, precio, stock, estado, editar, ocultar, eliminar);
lista.appendChild(tarjeta);

  });
}

// EDITAR PRODUCTO Y CAMBIAR FOTOGRAFÍA

async function editarProducto(producto) {
  if (!(await verificarSesion())) return;

  const nombre = prompt("Nombre del producto:", producto.nombre);
  if (nombre === null) return;

  const precioTexto = prompt("Precio CLP:", producto.precio);
  if (precioTexto === null) return;

  const stockTexto = prompt("Stock disponible:", producto.stock);
  if (stockTexto === null) return;

  const descripcion = prompt("Descripción:", producto.descripcion || "");
  if (descripcion === null) return;

  const categoria = prompt("Categoría:", producto.categoria || "General");
  if (categoria === null) return;

  const precio = Number(precioTexto);
  const stock = Number(stockTexto);

  if (!nombre.trim() || !Number.isInteger(precio) || precio < 0 ||
      !Number.isInteger(stock) || stock < 0) {
    alert("Revisa el nombre, precio y stock.");
    return;
  }

  let imagen_url = producto.imagen_url || "";

  const cambiarImagen = confirm(
    "¿Quieres seleccionar una nueva fotografía para este producto?"
  );

  if (cambiarImagen) {
    const selector = document.createElement("input");
    selector.type = "file";
    selector.accept = "image/jpeg,image/png,image/webp";

    selector.click();

    const archivo = await new Promise(resolve => {
      selector.addEventListener("change", () => {
        resolve(selector.files[0] || null);
      }, { once: true });
    });

    if (archivo) {
      try {
        imagen_url = await subirFotografia(archivo);
      } catch (error) {
        alert("Error al subir la fotografía: " + error.message);
        return;
      }
    }
  }

  const { error } = await db
    .from("productos")
    .update({
      nombre: nombre.trim(),
      precio,
      stock,
      descripcion,
      categoria: categoria.trim() || "General",
      imagen_url
    })
    .eq("id", producto.id);

  if (error) {
    alert("No se pudo actualizar: " + error.message);
    return;
  }

  alert("Producto actualizado correctamente.");
  await cargarProductos();
}

// OCULTAR Y MOSTRAR PRODUCTOS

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

/* ELIMINAR PRODUCTO */


async function eliminarProducto(producto) {
  try {
    if (!(await verificarSesion())) {
      alert("Tu sesión no está autorizada.");
      return;
    }

    const confirmar = window.confirm(
      '¿Eliminar definitivamente "' +
      producto.nombre + '"?'
    );

    if (!confirmar) return;

    mensaje(productMessage, "Eliminando producto...");

    const { data, error } = await db
      .from("productos")
      .delete()
      .eq("id", producto.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      mensaje(
        productMessage,
        "No se eliminó. Revisa los permisos de Supabase."
      );
      alert("Supabase no permitió eliminar el producto.");
      return;
    }

    mensaje(productMessage, "¡Producto eliminado correctamente!");
    await cargarProductos();

  } catch (error) {
    mensaje(productMessage, "Error: " + error.message);
    alert("Error al eliminar: " + error.message);
  }
}

const eliminar = document.createElement("button");
eliminar.type = "button";
eliminar.className = "button";
eliminar.textContent = "Eliminar";


eliminar.type = "button";
eliminar.addEventListener("click", async (event) => {
  event.preventDefault();
  event.stopPropagation();
  await eliminarProducto(producto);
});

tarjeta.append(nombre, precio, stock, estado, editar, ocultar, eliminar);
lista.appendChild(tarjeta);


// CONTROL DE SESIÓN

db.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    loginPanel.hidden = false;
    adminPanel.hidden = true;
  }
});

verificarAdministrador();
