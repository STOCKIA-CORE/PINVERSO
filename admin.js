
// ==============================================
// BONIPUFF - ADMINISTRACIÓN
// VERSIÓN OPTIMIZADA
// PRODUCTOS · COLECCIONES · PEDIDOS · DASHBOARD
// ==============================================

// ==============================================
// 1. CONFIGURACIÓN
// ==============================================

const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";
const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const ADMIN_UID = "de8fb451-9ac5-4f99-95f5-b914585a222a";
const BUCKET = "Fotos-pines";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ==============================================
// 2. ELEMENTOS DEL DOM
// ==============================================

const $ = id => document.getElementById(id);

const loginPanel = $("login-panel");
const adminPanel = $("admin-panel");
const loginMessage = $("login-message");

const productMessage = $("product-message");
const collectionMessage = $("collection-message");
const mensajePedidos = $("orders-message");

const listaProductos = $("admin-products");
const listaColecciones = $("admin-collections");
const listaPedidos = $("admin-orders");

const botonActualizarPedidos = $("refresh-orders");
const botonCerrarSesion = $("logout-button");

const formularioLogin = $("login-form");
const formularioProducto = $("product-form");
const formularioColeccion = $("collection-form");

const selectorColeccion = $("product-collection");

// ==============================================
// 3. ESTADO GENERAL
// ==============================================

let colecciones = [];
let productosAdmin = [];
let pedidosAdmin = [];

let cargandoPanel = false;
let pedidoEnEdicion = null;

const ESTADOS_PEDIDO = [
  "pendiente",
  "confirmado",
  "preparado",
  "enviado",
  "entregado",
  "cancelado"
];

// ==============================================
// 4. UTILIDADES
// ==============================================

function mensaje(elemento, texto) {
  if (elemento) elemento.textContent = texto || "";
}

function formatoPrecioPedido(valor) {
  return "$" +
    Number(valor || 0).toLocaleString("es-CL") +
    " CLP";
}

function fechaPedido(fecha) {
  if (!fecha) return "Fecha no disponible";

  const fechaValida = new Date(fecha);

  if (Number.isNaN(fechaValida.getTime())) {
    return "Fecha no disponible";
  }

  return fechaValida.toLocaleString("es-CL", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function crearElemento(etiqueta, texto, clase = "") {
  const elemento = document.createElement(etiqueta);

  if (texto !== undefined && texto !== null) {
    elemento.textContent = texto;
  }

  if (clase) elemento.className = clase;

  return elemento;
}

function crearBoton(texto, accion, color = "") {
  const boton = crearElemento("button", texto, "button");

  boton.type = "button";

  if (color) {
    boton.style.background = color;
  }

  boton.addEventListener("click", accion);

  return boton;
}

function validarEntero(valor, minimo = 0) {
  const numero = Number(valor);

  return Number.isSafeInteger(numero) && numero >= minimo;
}

function confirmarAccion(texto) {
  return window.confirm(texto);
}

function mostrarError(error, contexto) {
  console.error(contexto, error);

  return error?.message || "Error inesperado.";
}

// ==============================================
// 5. FOTOGRAFÍAS
// ==============================================

function crearNombreArchivo(archivo) {
  const extensiones = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensiones[archivo.type];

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
    archivo.size > MAX_IMAGE_SIZE
  ) {
    throw new Error(
      "Usa imágenes JPG, PNG o WEBP de máximo 5 MB."
    );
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

// ==============================================
// 6. AUTORIZACIÓN
// ==============================================

async function verificarSesion() {
  try {
    const {
      data: { user },
      error
    } = await db.auth.getUser();

    if (error || !user || user.id !== ADMIN_UID) {
      return false;
    }

    const { data, error: errorAdmin } = await db
      .from("administradores")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    return !errorAdmin && !!data;

  } catch (error) {
    console.error("Error verificando sesión:", error);
    return false;
  }
}

async function verificarAdministrador() {
  const autorizado = await verificarSesion();

  if (!autorizado) {
    if (loginPanel) loginPanel.hidden = false;
    if (adminPanel) adminPanel.hidden = true;
    return false;
  }

  if (loginPanel) loginPanel.hidden = true;
  if (adminPanel) adminPanel.hidden = false;

  await cargarTodo();

  return true;
}

// ==============================================
// 7. INICIAR SESIÓN
// ==============================================

if (formularioLogin) {
  formularioLogin.addEventListener("submit", async event => {
    event.preventDefault();

    const boton = formularioLogin.querySelector(
      'button[type="submit"]'
    );

    if (boton) boton.disabled = true;

    try {
      mensaje(loginMessage, "Verificando credenciales...");

      const email = $("email")?.value.trim();
      const password = $("password")?.value;

      if (!email || !password) {
        throw new Error("Completa el correo y la contraseña.");
      }

      const { data, error } = await db.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      if (!data.user || data.user.id !== ADMIN_UID) {
        await db.auth.signOut();

        throw new Error(
          "Este usuario no tiene autorización de administrador."
        );
      }

      mensaje(loginMessage, "Comprobando autorización...");

      const { data: admin, error: adminError } = await db
        .from("administradores")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (adminError) throw adminError;

      if (!admin) {
        await db.auth.signOut();

        throw new Error("Administrador no encontrado.");
      }

      loginPanel.hidden = true;
      adminPanel.hidden = false;

      mensaje(loginMessage, "");

      await cargarTodo();

    } catch (error) {
      mostrarError(error, "Error de acceso:");

      loginPanel.hidden = false;
      adminPanel.hidden = true;

      mensaje(loginMessage, "Error: " + error.message);

    } finally {
      if (boton) boton.disabled = false;
    }
  });
}

// ==============================================
// 8. CERRAR SESIÓN
// ==============================================

if (botonCerrarSesion) {
  botonCerrarSesion.addEventListener("click", async () => {
    botonCerrarSesion.disabled = true;

    try {
      const { error } = await db.auth.signOut();

      if (error) throw error;

      loginPanel.hidden = false;
      adminPanel.hidden = true;

      mensaje(loginMessage, "Sesión cerrada.");

    } catch (error) {
      alert("No se pudo cerrar sesión: " + error.message);

    } finally {
      botonCerrarSesion.disabled = false;
    }
  });
}

db.auth.onAuthStateChange(event => {
  if (event === "SIGNED_OUT") {
    if (loginPanel) loginPanel.hidden = false;
    if (adminPanel) adminPanel.hidden = true;
  }
});

// ==============================================
// 9. CARGAR INFORMACIÓN
// ==============================================

async function cargarTodo() {
  if (cargandoPanel) return;

  cargandoPanel = true;

  try {
    await Promise.all([
      cargarColecciones(),
      cargarProductos(),
      cargarPedidos()
    ]);

    actualizarDashboard();

  } catch (error) {
    mostrarError(error, "Error cargando panel:");

  } finally {
    cargandoPanel = false;
  }
}

// ==============================================
// 10. COLECCIONES
// ==============================================

async function cargarColecciones() {
  const { data, error } = await db
    .from("colecciones")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    mostrarError(error, "Error colecciones:");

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

  const opcion = crearElemento(
    "option",
    "Producto individual / Sin colección"
  );

  opcion.value = "";

  selectorColeccion.appendChild(opcion);

  colecciones
    .filter(coleccion => coleccion.activo)
    .forEach(coleccion => {
      const opcion = crearElemento(
        "option",
        coleccion.nombre
      );

      opcion.value = coleccion.id;

      selectorColeccion.appendChild(opcion);
    });
}

// ==============================================
// 11. CREAR COLECCIÓN
// ==============================================

if (formularioColeccion) {
  formularioColeccion.addEventListener("submit", async event => {
    event.preventDefault();

    if (!(await verificarSesion())) {
      mensaje(collectionMessage, "Sesión no autorizada.");
      return;
    }

    const nombre = $("collection-name")?.value.trim();
    const descripcion =
      $("collection-description")?.value.trim() || "";

    const archivo = $("collection-image")?.files[0];
    const activo = $("collection-active")?.checked ?? true;

    if (!nombre) {
      mensaje(collectionMessage, "Escribe un nombre.");
      return;
    }

    const boton = formularioColeccion.querySelector(
      'button[type="submit"]'
    );

    if (boton) boton.disabled = true;

    mensaje(collectionMessage, "Guardando colección...");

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

      if ($("collection-active")) {
        $("collection-active").checked = true;
      }

      mensaje(
        collectionMessage,
        "¡Colección creada correctamente! 💗"
      );

      await cargarColecciones();

    } catch (error) {
      mensaje(
        collectionMessage,
        "Error: " + mostrarError(error, "Colección:")
      );

    } finally {
      if (boton) boton.disabled = false;
    }
  });
}

// ==============================================
// 12. MOSTRAR COLECCIONES
// ==============================================

function mostrarColecciones() {
  if (!listaColecciones) return;

  listaColecciones.replaceChildren();

  if (!colecciones.length) {
    listaColecciones.textContent =
      "Todavía no tienes colecciones. 🎀";
    return;
  }

  colecciones.forEach(coleccion => {
    const tarjeta = crearElemento("article", undefined, "producto");

    if (coleccion.imagen_url) {
      const imagen = crearElemento("img");

      imagen.src = coleccion.imagen_url;
      imagen.alt = coleccion.nombre;
      imagen.loading = "lazy";

      tarjeta.appendChild(imagen);
    }

    const nombre = crearElemento(
      "h3",
      "🎀 " + coleccion.nombre
    );

    const descripcion = crearElemento(
      "p",
      coleccion.descripcion || ""
    );

    const cantidad = productosAdmin.filter(
      producto =>
        String(producto.coleccion_id) === String(coleccion.id)
    ).length;

    const variantes = crearElemento(
      "p",
      "Diseños registrados: " + cantidad
    );

    const estado = crearElemento(
      "p",
      coleccion.activo ? "Visible" : "Oculta"
    );

    const editar = crearBoton(
      "Editar colección",
      () => editarColeccion(coleccion)
    );

    const visibilidad = crearBoton(
      coleccion.activo
        ? "Ocultar colección"
        : "Mostrar colección",
      () => cambiarEstadoColeccion(coleccion)
    );

    const eliminar = crearBoton(
      "Eliminar colección",
      () => eliminarColeccion(coleccion)
    );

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

// ==============================================
// 13. EDITAR COLECCIÓN
// ==============================================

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

  try {
    const { error } = await db
      .from("colecciones")
      .update({
        nombre: nombre.trim(),
        descripcion: descripcion.trim()
      })
      .eq("id", coleccion.id);

    if (error) throw error;

    alert("¡Colección actualizada! 💗");

    await cargarColecciones();

  } catch (error) {
    alert("Error: " + error.message);
  }
}

// ==============================================
// 14. VISIBILIDAD DE COLECCIONES
// ==============================================

async function cambiarEstadoColeccion(coleccion) {
  if (!(await verificarSesion())) return;

  try {
    const { error } = await db
      .from("colecciones")
      .update({
        activo: !coleccion.activo
      })
      .eq("id", coleccion.id);

    if (error) throw error;

    await cargarColecciones();

  } catch (error) {
    alert("Error: " + error.message);
  }
}

// ==============================================
// 15. ELIMINAR COLECCIÓN
// ==============================================

async function eliminarColeccion(coleccion) {
  if (!(await verificarSesion())) return;

  const confirmar = confirmarAccion(
    '¿Eliminar "' + coleccion.nombre +
    '"? Los productos asociados se conservarán como individuales.'
  );

  if (!confirmar) return;

  try {
    const { error } = await db
      .from("colecciones")
      .delete()
      .eq("id", coleccion.id);

    if (error) throw error;

    alert("Colección eliminada.");

    await cargarTodo();

  } catch (error) {
    alert("No se pudo eliminar: " + error.message);
  }
}

// ==============================================
// 16. CREAR PRODUCTO
// ==============================================

if (formularioProducto) {
  formularioProducto.addEventListener("submit", async event => {
    event.preventDefault();

    if (!(await verificarSesion())) {
      mensaje(productMessage, "Sesión no autorizada.");
      return;
    }

    const nombre = $("product-name")?.value.trim();
    const descripcion =
      $("product-description")?.value.trim() || "";

    const precio = Number($("product-price")?.value);
    const categoria = $("product-category")?.value;

    const stock = Number($("product-stock")?.value);

    const tamano = $("product-size")?.value.trim() || "";
    const materiales = $("product-material")?.value.trim() || "";
    const colores = $("product-color")?.value.trim() || "";

    const disponibilidad =
      $("product-availability")?.value || "";

    const personalizacion =
      $("product-custom")?.value || "";

    const destacado = $("product-featured")?.checked || false;

    const coleccion_id = selectorColeccion?.value || null;

    const archivo = $("product-image")?.files[0];

    if (
      !nombre ||
      !categoria ||
      !validarEntero(precio) ||
      !validarEntero(stock)
    ) {
      mensaje(
        productMessage,
        "Revisa nombre, categoría, precio y stock."
      );

      return;
    }

    const boton = formularioProducto.querySelector(
      'button[type="submit"]'
    );

    if (boton) boton.disabled = true;

    mensaje(productMessage, "Guardando producto...");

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

      if ($("product-stock")) {
        $("product-stock").value = "0";
      }

      mensaje(
        productMessage,
        "¡Producto guardado correctamente! 💗"
      );

      await cargarTodo();

    } catch (error) {
      mensaje(
        productMessage,
        "Error: " + mostrarError(error, "Producto:")
      );

    } finally {
      if (boton) boton.disabled = false;
    }
  });
}

// ==============================================
// 17. CARGAR PRODUCTOS
// ==============================================

async function cargarProductos() {
  const { data, error } = await db
    .from("productos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    mostrarError(error, "Productos:");

    if (listaProductos) {
      listaProductos.textContent =
        "No se pudieron cargar los productos.";
    }

    return;
  }

  productosAdmin = data || [];

  mostrarProductos();
  mostrarColecciones();
  actualizarDashboard();
}

// ==============================================
// 18. MOSTRAR PRODUCTOS
// ==============================================

function mostrarProductos() {
  if (!listaProductos) return;

  listaProductos.replaceChildren();

  if (!productosAdmin.length) {
    listaProductos.textContent =
      "Todavía no tienes productos registrados.";
    return;
  }

  productosAdmin.forEach(producto => {
    const tarjeta = crearElemento("article", undefined, "producto");

    if (producto.imagen_url) {
      const imagen = crearElemento("img");

      imagen.src = producto.imagen_url;
      imagen.alt = producto.nombre;
      imagen.loading = "lazy";

      tarjeta.appendChild(imagen);
    }

    const nombre = crearElemento("h3", producto.nombre);

    const precio = crearElemento(
      "p",
      formatoPrecioPedido(producto.precio)
    );

    const categoria = crearElemento(
      "p",
      "Categoría: " + producto.categoria
    );

    const stock = crearElemento(
      "p",
      "Stock individual: " + producto.stock
    );

    const estado = crearElemento(
      "p",
      producto.activo ? "Visible" : "Oculto"
    );

    const coleccionEncontrada = colecciones.find(
      coleccion =>
        String(coleccion.id) === String(producto.coleccion_id)
    );

    const coleccion = crearElemento(
      "p",
      coleccionEncontrada
        ? "Colección: " + coleccionEncontrada.nombre
        : "Producto individual / Sin colección"
    );

    // Selector de colección.

    const selector = document.createElement("select");

    const individual = crearElemento(
      "option",
      "Sin colección"
    );

    individual.value = "";

    selector.appendChild(individual);

    colecciones.forEach(c => {
      const opcion = crearElemento("option", c.nombre);

      opcion.value = c.id;

      selector.appendChild(opcion);
    });

    selector.value = producto.coleccion_id || "";

    const guardarColeccion = crearBoton(
      "Guardar colección",
      async () => {
        if (!(await verificarSesion())) return;

        guardarColeccion.disabled = true;

        try {
          const { error } = await db
            .from("productos")
            .update({
              coleccion_id: selector.value || null
            })
            .eq("id", producto.id);

          if (error) throw error;

          await cargarTodo();

        } catch (error) {
          alert("Error: " + error.message);

        } finally {
          guardarColeccion.disabled = false;
        }
      }
    );

    const editar = crearBoton(
      "Editar",
      () => editarProducto(producto)
    );

    // Cambiar fotografía.

    const selectorFoto = document.createElement("input");

    selectorFoto.type = "file";
    selectorFoto.accept = "image/jpeg,image/png,image/webp";
    selectorFoto.hidden = true;

    const cambiarFoto = crearBoton(
      "Cambiar fotografía",
      () => selectorFoto.click()
    );

    selectorFoto.addEventListener("change", async () => {
      const archivo = selectorFoto.files[0];

      if (archivo) {
        cambiarFoto.disabled = true;

        try {
          await cambiarFotografia(producto, archivo);

        } finally {
          cambiarFoto.disabled = false;
          selectorFoto.value = "";
        }
      }
    });

    const ocultar = crearBoton(
      producto.activo ? "Ocultar" : "Mostrar",
      () => cambiarVisibilidad(producto)
    );

    const eliminar = crearBoton(
      "Eliminar",
      () => eliminarProducto(producto)
    );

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

// ==============================================
// 19. CAMBIAR FOTOGRAFÍA
// ==============================================

async function cambiarFotografia(producto, archivo) {
  if (!archivo) return;

  if (!(await verificarSesion())) {
    alert("Sesión no autorizada.");
    return;
  }

  try {
    const nuevaImagen = await subirFotografia(archivo);

    const { error } = await db
      .from("productos")
      .update({
        imagen_url: nuevaImagen
      })
      .eq("id", producto.id);

    if (error) throw error;

    alert("¡Fotografía actualizada! 💗");

    await cargarProductos();

  } catch (error) {
    alert("Error: " + error.message);
  }
}

// ==============================================
// 20. EDITAR PRODUCTO
// ==============================================

async function editarProducto(producto) {
  if (!(await verificarSesion())) return;

  if (!document.getElementById("bonipuff-editor-styles")) {
    const style = document.createElement("style");

    style.id = "bonipuff-editor-styles";

    style.textContent = `
      #bonipuff-editor {
        width: min(620px,calc(100% - 24px));
        max-height: 90vh;
        padding: 0;
        border: 0;
        border-radius: 20px;
        background: #fffafd;
        color: #493d50;
        box-shadow: 0 20px 70px #49304a35;
      }

      #bonipuff-editor::backdrop {
        background: #30223899;
        backdrop-filter: blur(4px);
      }

      .bp-editor-header {
        padding: 22px;
        background: linear-gradient(135deg,#fce4f0,#eee5ff);
      }

      .bp-editor-header h2 {
        margin: 0 0 5px;
        color: #75558e;
      }

      .bp-editor-body {
        padding: 20px;
        overflow-y: auto;
        max-height: 65vh;
      }

      .bp-editor-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }

      .bp-editor-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }

      .bp-editor-field.full {
        grid-column: 1/-1;
      }

      .bp-editor-field label {
        font-weight: 600;
        font-size: 13px;
      }

      .bp-editor-field input,
      .bp-editor-field textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid #e5d6eb;
        border-radius: 11px;
        background: white;
        color: #493d50;
        font: inherit;
      }

      .bp-editor-field textarea {
        min-height: 85px;
        resize: vertical;
      }

      .bp-editor-check {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 18px;
      }

      .bp-editor-actions {
        display: flex;
        gap: 10px;
        justify-content: flex-end;
        padding: 16px 20px;
        border-top: 1px solid #f0e5f1;
      }

      .bp-editor-actions button {
        padding: 12px 20px;
        border: 0;
        border-radius: 12px;
        cursor: pointer;
        font-weight: 600;
      }

      .bp-editor-cancel {
        background: #f1eaf3;
        color: #604d68;
      }

      .bp-editor-save {
        background: #9874bd;
        color: white;
      }

      @media(max-width:480px) {
        .bp-editor-grid {
          grid-template-columns: 1fr;
        }

        .bp-editor-field.full {
          grid-column: auto;
        }
      }
    `;

    document.head.appendChild(style);
  }

  document.getElementById("bonipuff-editor")?.remove();

  const escapar = valor => String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const dialog = document.createElement("dialog");

  dialog.id = "bonipuff-editor";

  dialog.innerHTML = `
    <div class="bp-editor-header">
      <h2>🌸 Editar producto</h2>
      <small>Actualiza la información de tu catálogo BONIPUFF.</small>
    </div>

    <form id="bp-product-form">
      <div class="bp-editor-body">
        <div class="bp-editor-grid">

          <div class="bp-editor-field full">
            <label for="bp-nombre">Nombre del producto *</label>
            <input id="bp-nombre" name="nombre"
              value="${escapar(producto.nombre)}" required>
          </div>

          <div class="bp-editor-field">
            <label for="bp-precio">Precio CLP *</label>
            <input id="bp-precio" name="precio"
              type="number" min="0" step="1"
              value="${escapar(producto.precio)}" required>
          </div>

          <div class="bp-editor-field">
            <label for="bp-stock">Stock disponible *</label>
            <input id="bp-stock" name="stock"
              type="number" min="0" step="1"
              value="${escapar(producto.stock)}" required>
          </div>

          <div class="bp-editor-field full">
            <label for="bp-descripcion">Descripción</label>
            <textarea id="bp-descripcion"
              name="descripcion">${escapar(producto.descripcion)}</textarea>
          </div>

          <div class="bp-editor-field">
            <label for="bp-categoria">Categoría</label>
            <input id="bp-categoria" name="categoria"
              value="${escapar(producto.categoria || "Otros")}">
          </div>

          <div class="bp-editor-field">
            <label for="bp-tamano">Tamaño</label>
            <input id="bp-tamano" name="tamano"
              value="${escapar(producto.tamano)}">
          </div>

          <div class="bp-editor-field">
            <label for="bp-materiales">Materiales</label>
            <input id="bp-materiales" name="materiales"
              value="${escapar(producto.materiales)}">
          </div>

          <div class="bp-editor-field">
            <label for="bp-colores">Colores</label>
            <input id="bp-colores" name="colores"
              value="${escapar(producto.colores)}">
          </div>

          <div class="bp-editor-field">
            <label for="bp-disponibilidad">Disponibilidad</label>
            <input id="bp-disponibilidad" name="disponibilidad"
              value="${escapar(producto.disponibilidad || "Disponible")}">
          </div>

          <div class="bp-editor-field">
            <label for="bp-personalizacion">Personalización</label>
            <input id="bp-personalizacion" name="personalizacion"
              value="${escapar(producto.personalizacion || "No")}">
          </div>

        </div>

        <label class="bp-editor-check">
          <input type="checkbox" name="destacado"
            ${producto.destacado ? "checked" : ""}>
          ⭐ Mostrar como producto destacado
        </label>

        <p id="bp-editor-message" role="status"></p>
      </div>

      <div class="bp-editor-actions">
        <button type="button" class="bp-editor-cancel"
          id="bp-editor-cancel">Cancelar</button>

        <button type="submit" class="bp-editor-save">
          Guardar cambios 💗
        </button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);

  const form = dialog.querySelector("#bp-product-form");
  const cancelar = dialog.querySelector("#bp-editor-cancel");
  const guardar = form.querySelector('[type="submit"]');
  const mensajeEditor = dialog.querySelector("#bp-editor-message");

  cancelar.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!(await verificarSesion())) {
      mensajeEditor.textContent = "Sesión no autorizada.";
      return;
    }

    const datos = new FormData(form);

    const nombre = datos.get("nombre").trim();
    const precio = Number(datos.get("precio"));
    const stock = Number(datos.get("stock"));

    if (
      !nombre ||
      !validarEntero(precio) ||
      !validarEntero(stock)
    ) {
      mensajeEditor.textContent =
        "Revisa el nombre, precio y stock.";

      return;
    }

    const cambios = {
      nombre,
      precio,
      stock,
      descripcion: datos.get("descripcion").trim(),
      categoria: datos.get("categoria").trim() || "Otros",
      tamano: datos.get("tamano").trim(),
      materiales: datos.get("materiales").trim(),
      colores: datos.get("colores").trim(),
      disponibilidad: datos.get("disponibilidad").trim(),
      personalizacion: datos.get("personalizacion").trim(),
      destacado: form.elements.destacado.checked
    };

    guardar.disabled = true;
    mensajeEditor.textContent = "Guardando cambios...";

    try {
      const { error } = await db
        .from("productos")
        .update(cambios)
        .eq("id", producto.id);

      if (error) throw error;

      mensajeEditor.textContent = "¡Producto actualizado! 💗";

      dialog.close();

      await cargarTodo();

    } catch (error) {
      mensajeEditor.textContent =
        "No se pudo guardar: " + error.message;

      guardar.disabled = false;
    }
  });

  dialog.addEventListener("close", () => dialog.remove(), {
    once: true
  });

  dialog.showModal();
}

// ==============================================
// 21. CAMBIAR VISIBILIDAD DE PRODUCTOS
// ==============================================

async function cambiarVisibilidad(producto) {
  if (!(await verificarSesion())) return;

  try {
    const { error } = await db
      .from("productos")
      .update({
        activo: !producto.activo
      })
      .eq("id", producto.id);

    if (error) throw error;

    await cargarTodo();

  } catch (error) {
    alert("Error: " + error.message);
  }
}

// ==============================================
// 22. ELIMINAR PRODUCTOS
// ==============================================

async function eliminarProducto(producto) {
  if (!(await verificarSesion())) return;

  if (!confirmarAccion(
    '¿Eliminar definitivamente "' + producto.nombre + '"?'
  )) return;

  try {
    const { data, error } = await db
      .from("productos")
      .delete()
      .eq("id", producto.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Revisa los permisos de eliminación.");
    }

    alert("Producto eliminado correctamente.");

    await cargarTodo();

  } catch (error) {
    alert("No se pudo eliminar: " + error.message);
  }
}

// ==============================================
// 23. FUNCIONES DE PEDIDOS
// ==============================================

function obtenerNombreItem(item) {
  return item.nombre ||
    item.name ||
    item.producto ||
    "Producto";
}

function obtenerCantidadItem(item) {
  return Number(
    item.cantidad ??
    item.quantity ??
    item.qty ??
    1
  );
}

function obtenerPrecioItem(item) {
  return Number(
    item.precio ??
    item.price ??
    item.precio_unitario ??
    0
  );
}

function establecerCantidadItem(item, cantidad) {
  if ("cantidad" in item) {
    item.cantidad = cantidad;
  } else if ("quantity" in item) {
    item.quantity = cantidad;
  } else if ("qty" in item) {
    item.qty = cantidad;
  } else {
    item.cantidad = cantidad;
  }
}

function establecerPrecioItem(item, precio) {
  if ("precio" in item) {
    item.precio = precio;
  } else if ("price" in item) {
    item.price = precio;
  } else if ("precio_unitario" in item) {
    item.precio_unitario = precio;
  } else {
    item.precio = precio;
  }
}

// ==============================================
// 24. CARGAR PEDIDOS
// ==============================================

async function cargarPedidos() {
  if (!listaPedidos) return;

  listaPedidos.textContent = "Cargando pedidos...";

  try {
    const { data, error } = await db
      .from("pedidos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    pedidosAdmin = data || [];

    listaPedidos.replaceChildren();

    mensaje(
      mensajePedidos,
      "Pedidos registrados: " + pedidosAdmin.length
    );

    if (!pedidosAdmin.length) {
      listaPedidos.textContent =
        "Todavía no has recibido pedidos. 💗";

      actualizarDashboard();
      return;
    }

    pedidosAdmin.forEach(pedido => mostrarPedido(pedido));

    actualizarDashboard();

  } catch (error) {
    mostrarError(error, "Error cargando pedidos:");

    listaPedidos.textContent =
      "No se pudieron cargar los pedidos. Revisa los permisos de Supabase.";

    mensaje(mensajePedidos, error.message);
  }
}

// ==============================================
// 25. MOSTRAR PEDIDO
// ==============================================

function mostrarPedido(pedido) {
  const tarjeta = crearElemento("article", undefined, "producto");

  const titulo = crearElemento(
    "h3",
    "🛍️ Pedido " + (pedido.codigo_pedido || pedido.id)
  );

  const fecha = crearElemento(
    "p",
    "Fecha: " + fechaPedido(pedido.created_at)
  );

  const cliente = crearElemento("h4", "👤 Datos del cliente");

  const nombre = crearElemento(
    "p",
    "Nombre: " + (pedido.cliente_nombre || "No informado")
  );

  const telefono = crearElemento(
    "p",
    "Teléfono: " + (pedido.cliente_telefono || "No informado")
  );

  const email = crearElemento(
    "p",
    "Correo: " + (pedido.cliente_email || "No informado")
  );

  const productosTitulo = crearElemento("h4", "🛍️ Productos");
  const productos = document.createElement("div");

  if (Array.isArray(pedido.productos)) {
    pedido.productos.forEach(item => {
      const linea = crearElemento(
        "p",
        obtenerNombreItem(item) +
        " × " + obtenerCantidadItem(item) +
        " — " + formatoPrecioPedido(
          item.subtotal ??
          obtenerPrecioItem(item) * obtenerCantidadItem(item)
        )
      );

      productos.appendChild(linea);
    });
  } else {
    productos.textContent =
      "No hay detalle de productos disponible.";
  }

  const subtotal = crearElemento(
    "p",
    "Subtotal: " + formatoPrecioPedido(pedido.subtotal)
  );

  const descuento = crearElemento(
    "p",
    "Descuento: " + formatoPrecioPedido(pedido.descuento)
  );

  const total = crearElemento(
    "h3",
    "Total: " + formatoPrecioPedido(pedido.total)
  );

  const entregaTitulo = crearElemento("h4", "🚚 Entrega");

  const modalidad = crearElemento(
    "p",
    "Modalidad: " + (pedido.modalidad_entrega || "No informada")
  );

  const datosEntrega = document.createElement("pre");

  datosEntrega.style.whiteSpace = "pre-wrap";
  datosEntrega.textContent = JSON.stringify(
    pedido.datos_entrega || {},
    null,
    2
  );

  const pago = crearElemento(
    "p",
    "Método de pago: " + (pedido.metodo_pago || "No informado")
  );

  const notas = crearElemento(
    "p",
    "Notas: " + (pedido.notas || "Sin notas")
  );

  const estadoTitulo = crearElemento("h4", "📦 Estado del pedido");

  const selectorEstado = document.createElement("select");

  ESTADOS_PEDIDO.forEach(estado => {
    const opcion = crearElemento(
      "option",
      estado.charAt(0).toUpperCase() + estado.slice(1)
    );

    opcion.value = estado;

    selectorEstado.appendChild(opcion);
  });

  selectorEstado.value = ESTADOS_PEDIDO.includes(pedido.estado)
    ? pedido.estado
    : "pendiente";

  const guardarEstado = crearBoton(
    "Guardar estado",
    () => actualizarEstadoPedido(
      pedido,
      selectorEstado.value,
      guardarEstado
    )
  );

  const botonEditar = crearBoton(
    "✏️ Editar pedido",
    () => editarPedido(pedido)
  );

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

  listaPedidos.appendChild(
tarjeta);
}

// ==============================================
// 26. ACTUALIZAR ESTADO DEL PEDIDO
// SUPABASE RPC + CONTROL AUTOMÁTICO DE INVENTARIO
// ==============================================

async function actualizarEstadoPedido(
  pedido,
  nuevoEstado,
  boton
) {
  if (!ESTADOS_PEDIDO.includes(nuevoEstado)) {
    alert("Estado no válido.");
    return;
  }

  if (!(await verificarSesion())) {
    alert("Sesión no autorizada.");
    return;
  }

  if (nuevoEstado === pedido.estado) {
    alert("El pedido ya tiene ese estado.");
    return;
  }

  let confirmacion = "¿Cambiar el estado del pedido a " +
    nuevoEstado.toUpperCase() + "?";

  if (nuevoEstado === "confirmado") {
    confirmacion +=
      "\n\nSe descontarán automáticamente las unidades del inventario.";
  }

  if (
    nuevoEstado === "cancelado" &&
    pedido.inventario_aplicado
  ) {
    confirmacion +=
      "\n\nSe devolverán las unidades al inventario.";
  }

  if (!confirm(confirmacion)) return;

  const textoOriginal = boton?.textContent;

  if (boton) {
    boton.disabled = true;
    boton.textContent = "Actualizando inventario...";
  }

  try {
    const { data, error } = await db.rpc(
      "actualizar_estado_pedido",
      {
        p_pedido_id: pedido.id,
        p_nuevo_estado: nuevoEstado
      }
    );

    if (error) throw error;

    if (!data || data.success !== true) {
      throw new Error(
        "Supabase no confirmó la operación."
      );
    }

    const mensajeInventario =
      data.inventario_aplicado
        ? "Inventario descontado correctamente."
        : "No se realizó ningún descuento de inventario.";

    alert(
      "¡Pedido actualizado correctamente! 💗\n\n" +
      "Estado: " + data.estado + "\n" +
      mensajeInventario
    );

    await Promise.all([
      cargarPedidos(),
      cargarProductos()
    ]);

    actualizarDashboard();

  } catch (error) {
    console.error(
      "Error actualizando pedido e inventario:",
      error
    );

    alert(
      "No se pudo actualizar el pedido.\n\n" +
      error.message
    );

    if (boton) {
      boton.disabled = false;
      boton.textContent = textoOriginal || "Guardar estado";
    }
  }
}

// ==============================================
// 27. ACTUALIZAR PEDIDOS MANUALMENTE
// ==============================================

if (botonActualizarPedidos) {
  botonActualizarPedidos.addEventListener("click", async () => {
    if (!(await verificarSesion())) {
      alert("Sesión no autorizada.");
      return;
    }

    botonActualizarPedidos.disabled = true;
    botonActualizarPedidos.textContent = "Actualizando...";

    try {
      await cargarPedidos();

    } finally {
      botonActualizarPedidos.disabled = false;
      botonActualizarPedidos.textContent = "Actualizar pedidos";
    }
  });
}

// ==============================================
// 28. EDITOR DE PEDIDOS
// ==============================================

function crearCampoPedido(label, valor, tipo = "text") {
  const contenedor = document.createElement("label");

  contenedor.style.display = "block";
  contenedor.style.marginBottom = "12px";

  const titulo = crearElemento("span", label);

  titulo.style.display = "block";
  titulo.style.fontWeight = "600";
  titulo.style.marginBottom = "5px";

  const campo = document.createElement("input");

  campo.type = tipo;
  campo.value = valor ?? "";

  Object.assign(campo.style, {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #e5c8d8",
    borderRadius: "10px",
    fontSize: "16px"
  });

  contenedor.append(titulo, campo);
  contenedor.campo = campo;

  return contenedor;
}

function botonEditor(texto, accion, color = "#9874bd") {
  const boton = document.createElement("button");

  boton.type = "button";
  boton.textContent = texto;

  Object.assign(boton.style, {
    background: color,
    color: "#fff",
    border: "none",
    padding: "11px 14px",
    borderRadius: "10px",
    fontSize: "14px",
    cursor: "pointer"
  });

  boton.addEventListener("click", accion);

  return boton;
}

function crearAreaPedido(label, valor) {
  const contenedor = document.createElement("label");

  contenedor.style.display = "block";
  contenedor.style.marginBottom = "12px";

  const titulo = crearElemento("span", label);

  titulo.style.display = "block";
  titulo.style.fontWeight = "600";
  titulo.style.marginBottom = "5px";

  const campo = document.createElement("textarea");

  campo.value = valor ?? "";
  campo.rows = 3;

  Object.assign(campo.style, {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #e5c8d8",
    borderRadius: "10px",
    fontSize: "15px"
  });

  contenedor.append(titulo, campo);
  contenedor.campo = campo;

  return contenedor;
}

// ==============================================
// 29. EDITAR PEDIDO COMPLETO
// ==============================================

async function editarPedido(pedido) {
  if (!(await verificarSesion())) {
    alert("Sesión no autorizada.");
    return;
  }

  // Evitar editores duplicados.

  document.getElementById("bonipuff-editor-pedido")?.remove();

  pedidoEnEdicion = pedido;

  let productosEditables = Array.isArray(pedido.productos)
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

  let editorCerrado = false;

  function cerrarEditor() {
    if (editorCerrado) return;

    editorCerrado = true;
    fondo.remove();
    pedidoEnEdicion = null;
  }

  const encabezado = crearElemento(
    "h2",
    "✏️ Editar pedido " +
    (pedido.codigo_pedido || pedido.id)
  );

  encabezado.style.marginTop = "0";

  const cerrar = botonEditor(
    "✕ Cerrar",
    cerrarEditor,
    "#777"
  );

  const encabezadoFila = document.createElement("div");

  Object.assign(encabezadoFila.style, {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px"
  });

  encabezadoFila.append(encabezado, cerrar);
  panel.appendChild(encabezadoFila);

  // DATOS CLIENTE

  panel.appendChild(
    crearElemento("h3", "👤 Datos del cliente")
  );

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

  // CATÁLOGO

  panel.appendChild(
    crearElemento("h3", "🛍️ Agregar desde el catálogo")
  );

  const selectorProducto = document.createElement("select");

  Object.assign(selectorProducto.style, {
    width: "100%",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid #e5c8d8",
    fontSize: "16px",
    marginBottom: "10px"
  });

  const inicial = crearElemento(
    "option",
    "Selecciona un producto..."
  );

  inicial.value = "";

  selectorProducto.appendChild(inicial);

  productosAdmin
    .filter(producto => producto.activo)
    .forEach(producto => {
      const opcion = crearElemento(
        "option",
        producto.nombre + " — " +
        formatoPrecioPedido(producto.precio)
      );

      opcion.value = String(producto.id);

      selectorProducto.appendChild(opcion);
    });

  const lista = document.createElement("div");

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

      const existente = productosEditables.find(
        item =>
          String(item.producto_id) === String(producto.id)
      );

      if (existente) {
        establecerCantidadItem(
          existente,
          obtenerCantidadItem(existente) + 1
        );
      } else {
        productosEditables.push({
          nombre: producto.nombre,
          cantidad: 1,
          precio: Number(producto.precio),
          subtotal: Number(producto.precio),
          producto_id: producto.id
        });
      }

      selectorProducto.value = "";

      mostrarLineasProductos();
    }
  );

  panel.append(selectorProducto, botonAgregarCatalogo);

  // PRODUCTO MANUAL

  panel.appendChild(
    crearElemento("h3", "✍️ Agregar producto manual")
  );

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
        !validarEntero(precio) ||
        !validarEntero(cantidad, 1)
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

  // DETALLE

  panel.appendChild(
    crearElemento("h3", "📦 Detalle del pedido")
  );

  panel.appendChild(lista);

  // DESCUENTO Y TOTALES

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

  const subtotalTexto = crearElemento("p", "");
  const descuentoTexto = crearElemento("p", "");
  const totalTexto = crearElemento("h2", "");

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
    const descuento = Number(
      campoDescuento.campo.value || 0
    );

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

  // MOSTRAR PRODUCTOS EDITABLES

  function mostrarLineasProductos() {
    lista.replaceChildren();

    if (!productosEditables.length) {
      lista.appendChild(
        crearElemento(
          "p",
          "Todavía no hay productos en este pedido."
        )
      );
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
        item.nombre = nombre.campo.value;
      });

      const precio = crearCampoPedido(
        "Precio unitario",
        obtenerPrecioItem(item),
        "number"
      );

      const importe = crearElemento("p", "");

      function actualizarImporte() {
        const total =
          obtenerPrecioItem(item) *
          obtenerCantidadItem(item);

        importe.textContent =
          "Importe: " + formatoPrecioPedido(total);
      }

      precio.campo.addEventListener("input", () => {
        establecerPrecioItem(
          item,
          Number(precio.campo.value)
        );

        actualizarImporte();
        actualizarResumen();
      });

      const cantidad = document.createElement("div");

      Object.assign(cantidad.style, {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        margin: "12px 0"
      });

      const cantidadValor = crearElemento(
        "strong",
        String(obtenerCantidadItem(item))
      );

      const botonMenos = botonEditor("−", () => {
        const nueva = obtenerCantidadItem(item) - 1;

        if (nueva < 1) return;

        establecerCantidadItem(item, nueva);

        cantidadValor.textContent = String(nueva);

        actualizarImporte();
        actualizarResumen();
      });

      const botonMas = botonEditor("＋", () => {
        const nueva = obtenerCantidadItem(item) + 1;

        if (!validarEntero(nueva, 1)) return;

        establecerCantidadItem(item, nueva);

        cantidadValor.textContent = String(nueva);

        actualizarImporte();
        actualizarResumen();
      });

      cantidad.append(
        crearElemento("span", "Cantidad:"),
        botonMenos,
        cantidadValor,
        botonMas
      );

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

  // ENTREGA Y PAGO

  panel.appendChild(
    crearElemento("h3", "🚚 Entrega y pago")
  );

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

  // GUARDAR

  const botonGuardar = botonEditor(
    "💗 Guardar cambios del pedido",
    guardarCambios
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

  fondo.addEventListener("click", event => {
    if (event.target === fondo) cerrarEditor();
  });

  document.body.appendChild(fondo);

  // GUARDAR EN SUPABASE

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

    let productos;

    try {
      productos = productosEditables.map(item => {
        const copia = { ...item };

        const nombre = obtenerNombreItem(copia).trim();
        const cantidad = obtenerCantidadItem(copia);
        const precio = obtenerPrecioItem(copia);

        if (!nombre) {
          throw new Error("Hay un producto sin nombre.");
        }

        if (
          !validarEntero(cantidad, 1) ||
          !validarEntero(precio)
        ) {
          throw new Error(
            "Revisa los precios y cantidades."
          );
        }

        establecerCantidadItem(copia, cantidad);
        establecerPrecioItem(copia, precio);

        copia.subtotal = cantidad * precio;

        return copia;
      });

    } catch (error) {
      alert(error.message);
      return;
    }

    const subtotal = productos.reduce(
      (suma, item) => suma + item.subtotal,
      0
    );

    const descuento = Number(
      campoDescuento.campo.value
    );

    if (
      !Number.isSafeInteger(subtotal) ||
      !validarEntero(descuento) ||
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

      if (!data || !data.length) {
        throw new Error(
          "No se confirmó la actualización. Revisa los permisos."
        );
      }

      alert("¡Pedido actualizado correctamente! 💗");

      cerrarEditor();

      await cargarPedidos();

    } catch (error) {
      console.error("Error guardando pedido:", error);

      alert("No se pudo guardar: " + error.message);

      botonGuardar.disabled = false;
      botonGuardar.textContent =
        "💗 Guardar cambios del pedido";
    }
  }
}

// ==============================================
// 30. DASHBOARD BONIPUFF
// ==============================================

function actualizarDashboard() {
  const activos = productosAdmin.filter(
    producto => producto.activo === true
  );

  const stockBajo = activos.filter(
    producto => Number(producto.stock || 0) <= 3
  );

  const pendientes = pedidosAdmin.filter(
    pedido => pedido.estado === "pendiente"
  );

  const preparacion = pedidosAdmin.filter(
    pedido =>
      pedido.estado === "confirmado" ||
      pedido.estado === "preparado"
  );

  const entregados = pedidosAdmin.filter(
    pedido => pedido.estado === "entregado"
  );

  const ventasEntregadas = entregados.reduce(
    (total, pedido) =>
      total + Number(pedido.total || 0),
    0
  );

  const actualizar = (id, valor) => {
    const elemento = $(id);

    if (elemento) elemento.textContent = valor;
  };

  actualizar("dash-products", activos.length);
  actualizar("dash-stock", stockBajo.length);
  actualizar("dash-pending", pendientes.length);
  actualizar("dash-preparing", preparacion.length);
  actualizar("dash-delivered", entregados.length);

  actualizar(
    "dash-sales",
    formatoPrecioPedido(ventasEntregadas)
  );

  actualizar(
    "dash-updated",
    "Actualizado: " +
    new Date().toLocaleString("es-CL")
  );
}

// ==============================================
// 31. INICIAR ADMINISTRACIÓN
// ==============================================

verificarAdministrador().catch(error => {
  console.error("Error iniciando administración:", error);

  if (loginPanel) loginPanel.hidden = false;
  if (adminPanel) adminPanel.hidden = true;

  mensaje(
    loginMessage,
    "No se pudo iniciar el panel. Recarga la página."
  );
});

// ==============================================
// FIN DE BONIPUFF ADMINISTRACIÓN
// ==============================================
