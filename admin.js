
const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";
const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const ADMIN_UID = "de8fb451-9ac5-4f99-95f5-b914585a222a";

const loginPanel = document.getElementById("login-panel");
const adminPanel = document.getElementById("admin-panel");
const loginMessage = document.getElementById("login-message");
const productMessage = document.getElementById("product-message");

function mensaje(elemento, texto) {
  elemento.textContent = texto;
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

document.getElementById("logout-button")
.addEventListener("click", async () => {
  await db.auth.signOut();
  loginPanel.hidden = false;
  adminPanel.hidden = true;
  mensaje(loginMessage, "Sesión cerrada.");
});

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

  if (archivo) {
    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!tiposPermitidos.includes(archivo.type) ||
        archivo.size > 5 * 1024 * 1024) {
      mensaje(productMessage, "Imagen no válida. Usa JPG, PNG o WEBP de máximo 5 MB.");
      return;
    }

    const extension = archivo.name.split(".").pop().toLowerCase();
    const nombreArchivo = crypto.randomUUID() + "." + extension;

    const { error: uploadError } = await db.storage
      .from("product-images")
      .upload(nombreArchivo, archivo, {
        contentType: archivo.type,
        upsert: false
      });

    if (uploadError) {
      mensaje(productMessage, "Error al subir la fotografía: " + uploadError.message);
      return;
    }

    const { data: urlData } = db.storage
      .from("fotos-pines")
      .getPublicUrl(nombreArchivo);

    imagen_url = urlData.publicUrl;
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

  if (error) {
    mensaje(productMessage, "Error al guardar: " + error.message);
    return;
  }

  document.getElementById("product-form").reset();
  document.getElementById("product-category").value = "General";
  document.getElementById("product-stock").value = "0";

  mensaje(productMessage, "¡Producto guardado correctamente!");
  await cargarProductos();
});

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
    precio.textContent = "$" + Number(producto.precio).toLocaleString("es-CL");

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

    tarjeta.append(nombre, precio, stock, estado, editar, ocultar);
    lista.appendChild(tarjeta);
  });
}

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

  const precio = Number(precioTexto);
  const stock = Number(stockTexto);

  if (!nombre.trim() || !Number.isInteger(precio) || precio < 0 ||
      !Number.isInteger(stock) || stock < 0) {
    alert("Revisa el nombre, precio y stock.");
    return;
  }

  const { error } = await db
    .from("productos")
    .update({
      nombre: nombre.trim(),
      precio,
      stock,
      descripcion
    })
    .eq("id", producto.id);

  if (error) {
    alert("No se pudo actualizar el producto: " + error.message);
    return;
  }

  alert("Producto actualizado.");
  await cargarProductos();
}

async function cambiarVisibilidad(producto) {
  if (!(await verificarSesion())) return;

  const nuevoEstado = !producto.activo;

  const { error } = await db
    .from("productos")
    .update({ activo: nuevoEstado })
    .eq("id", producto.id);

  if (error) {
    alert("No se pudo cambiar la visibilidad.");
    return;
  }

  await cargarProductos();
}

db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    loginPanel.hidden = false;
    adminPanel.hidden = true;
  }
});

verificarAdministrador();
