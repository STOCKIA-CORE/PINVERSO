
const SUPABASE_URL = "https://watcryqombkuwwssurnj.supabase.co";

const SUPABASE_KEY = "sb_publishable_ru5qJMyjw68hPiyag06N1A_3zVUQjIa";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const contenedor = document.getElementById("productos");

async function mostrarProductos() {
  contenedor.textContent = "Cargando catálogo...";

  const { data, error } = await db
    .from("productos")
    .select("*")
    .eq("activo", true)
    .order("created_at", { ascending: false });

  if (error) {
    contenedor.textContent = "No fue posible cargar los productos.";
    console.error(error);
    return;
  }

  contenedor.replaceChildren();

  if (!data.length) {
    contenedor.textContent = "Próximamente encontrarás nuestros pines.";
    return;
  }

  data.forEach(producto => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "producto";

    const imagen = document.createElement("img");
    imagen.src = producto.imagen_url ||
      "https://placehold.co/400x400/f8d8e8/8054a8?text=PINVERSO";
    imagen.alt = producto.nombre;

    const nombre = document.createElement("h3");
    nombre.textContent = producto.nombre;

    const descripcion = document.createElement("p");
    descripcion.textContent = producto.descripcion || "";

    const precio = document.createElement("strong");
    precio.textContent = "$" +
      Number(producto.precio).toLocaleString("es-CL") + " CLP";

    const boton = document.createElement("a");
    boton.className = "button";
    boton.textContent = "Consultar";

    boton.href = "https://wa.me/56988018038?text=" +
      encodeURIComponent("Hola, quiero consultar por " + producto.nombre);

    tarjeta.append(imagen, nombre, descripcion, precio, boton);
    contenedor.appendChild(tarjeta);
  });
}

mostrarProductos();
