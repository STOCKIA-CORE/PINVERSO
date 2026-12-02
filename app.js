
const productos = [
  {
    nombre: "Pin Osito",
    descripcion: "Pin decorativo de osito adorable.",
    precio: 3500,
    imagen: "https://placehold.co/400x400/f8d8e8/8054a8?text=Pin+Osito"
  },
  {
    nombre: "Pin Corazón",
    descripcion: "Un diseño especial lleno de color.",
    precio: 3000,
    imagen: "https://placehold.co/400x400/f8d8e8/8054a8?text=Pin+Corazon"
  },
  {
    nombre: "Pin Estrella",
    descripcion: "Un detalle brillante para tu colección.",
    precio: 3200,
    imagen: "https://placehold.co/400x400/f8d8e8/8054a8?text=Pin+Estrella"
  }
];

const contenedor = document.getElementById("productos");

function mostrarProductos() {
  contenedor.innerHTML = "";

  productos.forEach(producto => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "producto";

    tarjeta.innerHTML = `
      <img src="${producto.imagen}" alt="${producto.nombre}">
      <h3>${producto.nombre}</h3>
      <p>${producto.descripcion}</p>
      <strong>$${producto.precio.toLocaleString("es-CL")} CLP</strong>
      <br>
      <a class="button"
         href="https://wa.me/56993946789?text=${encodeURIComponent("Hola, quiero consultar por " + producto.nombre)}">
         Consultar
      </a>
    `;

    contenedor.appendChild(tarjeta);
  });
}

mostrarProductos();
