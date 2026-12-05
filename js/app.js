const API_URL = "https://dummyjson.com/products/search";
const LIMIT = 10;
const MAX_TERMS = 5;
const IMAGEN_RESPALDO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='150' viewBox='0 0 200 150'%3E%3Crect width='200' height='150' fill='%23e5e7eb'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%236b7280' font-family='Arial' font-size='14'%3ESin imagen%3C/text%3E%3C/svg%3E";

let terms = [];
const cache = {};
let terminoActual = "";
let paginaActual = 0;
let totalResultados = 0;

const formBusqueda = document.getElementById("formBusqueda");
const inputBusqueda = document.getElementById("inputBusqueda");
const btnBuscar = document.getElementById("btnBuscar");
const contenedorTerms = document.getElementById("contenedorTerms");
const mensajeEstado = document.getElementById("mensajeEstado");
const gridResultados = document.getElementById("gridResultados");
const paginacion = document.getElementById("paginacion");
const btnAnterior = document.getElementById("btnAnterior");
const btnSiguiente = document.getElementById("btnSiguiente");
const infoPagina = document.getElementById("infoPagina");

const mostrarMensaje = (texto, esError = false) => {
    mensajeEstado.textContent = texto;
    mensajeEstado.className = esError ? "mensaje error" : "mensaje";
};

const renderizarTerms = () => {
    contenedorTerms.replaceChildren();

    terms.forEach((termino) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "term-badge";
        boton.textContent = termino;
        boton.addEventListener("click", () => {
            inputBusqueda.value = termino;
            iniciarBusqueda(termino);
        });
        contenedorTerms.appendChild(boton);
    });
};

const registrarTermino = (termino) => {
    if (!terms.includes(termino)) {
        terms.unshift(termino);
        if (terms.length > MAX_TERMS) {
            const eliminado = terms.pop();
            delete cache[eliminado];
        }
        renderizarTerms();
    }
};

const renderizarResultados = (productos, total, pagina) => {
    gridResultados.replaceChildren();

    if (productos.length === 0) {
        paginacion.hidden = true;
        mostrarMensaje("No se encontraron productos para esa búsqueda.");
        return;
    }

    productos.forEach((producto) => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta";

        const idEl = document.createElement("span");
        idEl.className = "tarjeta-id";
        idEl.textContent = `ID: ${producto.id}`;

        const imgEl = document.createElement("img");
        imgEl.className = "tarjeta-img";
        imgEl.src = producto.image;
        imgEl.alt = producto.title;
        imgEl.addEventListener("error", () => {
            imgEl.src = IMAGEN_RESPALDO;
        });

        const tituloEl = document.createElement("h2");
        tituloEl.className = "tarjeta-titulo";
        tituloEl.textContent = producto.title;

        const precioEl = document.createElement("p");
        precioEl.className = "tarjeta-precio";
        precioEl.textContent = `$${Number(producto.price).toFixed(2)}`;

        const categoriaEl = document.createElement("p");
        categoriaEl.className = "tarjeta-detalle";
        categoriaEl.textContent = `Categoría: ${producto.category}`;

        const stockEl = document.createElement("p");
        stockEl.className = "tarjeta-detalle";
        stockEl.textContent = `Stock: ${producto.stock} unidades`;

        tarjeta.appendChild(idEl);
        tarjeta.appendChild(imgEl);
        tarjeta.appendChild(tituloEl);
        tarjeta.appendChild(precioEl);
        tarjeta.appendChild(categoriaEl);
        tarjeta.appendChild(stockEl);

        gridResultados.appendChild(tarjeta);
    });

    const totalPaginas = Math.ceil(total / LIMIT);
    infoPagina.textContent = `Página ${pagina + 1} de ${totalPaginas} (${total} resultados)`;
    btnAnterior.disabled = pagina === 0;
    btnSiguiente.disabled = (pagina + 1) >= totalPaginas;
    paginacion.hidden = false;
};

const consultarProductos = async (termino, pagina) => {
    const skip = pagina * LIMIT;

    if (cache[termino] && cache[termino].pages[skip]) {
        const datosCache = cache[termino];
        totalResultados = datosCache.total;
        mostrarMensaje("");
        renderizarResultados(datosCache.pages[skip], datosCache.total, pagina);
        return;
    }

    btnBuscar.disabled = true;
    btnAnterior.disabled = true;
    btnSiguiente.disabled = true;
    mostrarMensaje("Buscando productos...");

    try {
        const url = `${API_URL}?q=${encodeURIComponent(termino)}&limit=${LIMIT}&skip=${skip}`;
        const respuesta = await fetch(url);

        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const datos = await respuesta.json();
        const productosFiltrados = datos.products.map((producto) => ({
            id: producto.id,
            title: producto.title,
            category: producto.category,
            price: producto.price,
            stock: producto.stock,
            image: (producto.images && producto.images.length > 0) ? producto.images[0] : IMAGEN_RESPALDO
        }));

        if (!cache[termino]) {
            cache[termino] = {
                total: datos.total,
                pages: {}
            };
        }
        cache[termino].total = datos.total;
        cache[termino].pages[skip] = productosFiltrados;

        totalResultados = datos.total;
        mostrarMensaje("");
        renderizarResultados(productosFiltrados, datos.total, pagina);
    } catch (error) {
        gridResultados.replaceChildren();
        paginacion.hidden = true;
        mostrarMensaje(`No fue posible completar la búsqueda: ${error.message}`, true);
    } finally {
        btnBuscar.disabled = false;
    }
};

const iniciarBusqueda = (textoCrudo) => {
    const search = textoCrudo.trim().toLowerCase();

    if (search === "") {
        mostrarMensaje("Ingrese un término de búsqueda válido.", true);
        return;
    }

    terminoActual = search;
    paginaActual = 0;
    registrarTermino(search);
    consultarProductos(terminoActual, paginaActual);
};

formBusqueda.addEventListener("submit", (event) => {
    event.preventDefault();
    iniciarBusqueda(inputBusqueda.value);
});

btnAnterior.addEventListener("click", () => {
    if (paginaActual > 0) {
        paginaActual--;
        consultarProductos(terminoActual, paginaActual);
    }
});

btnSiguiente.addEventListener("click", () => {
    const totalPaginas = Math.ceil(totalResultados / LIMIT);
    if (paginaActual + 1 < totalPaginas) {
        paginaActual++;
        consultarProductos(terminoActual, paginaActual);
    }
});
