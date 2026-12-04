function obtenerToken() {
    return localStorage.getItem('token');
}

function obtenerHeadersAuth() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${obtenerToken()}`
    };
}

function simularLogout(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('usuarioNombre');
    window.location.assign("login.html");
}

async function leerRespuesta(respuesta) {
    if (respuesta.status === 401) {
        if (!window.location.pathname.endsWith("login.html")) {
            simularLogout();
        }
        throw new Error("Sesión expirada o no autorizada. Inicia sesión nuevamente.");
    }
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) throw new Error(datos.mensaje || "Error en el servidor");
    return datos;
}

document.addEventListener("DOMContentLoaded", () => {
    verificarSesion();
});

function verificarSesion() {
    const token = obtenerToken();
    const btnLogin = document.getElementById('login');
    const btnMiLista = document.getElementById('milista');
    const btnLogout = document.getElementById('logout');

    if (!token && !window.location.pathname.endsWith("login.html")) {
        window.location.assign("login.html");
        return;
    }

    if (!btnLogin) return;

    if (token) {
        btnLogin.style.display = 'none';
        if (btnMiLista) btnMiLista.style.display = 'inline-block';
        if (btnLogout) btnLogout.style.display = 'inline-block';
    } else {
        btnLogin.style.display = 'inline-block';
        if (btnMiLista) btnMiLista.style.display = 'none';
        if (btnLogout) btnLogout.style.display = 'none';
    }
}

document.addEventListener("alpine:init", () => {

    Alpine.data("catalogoPeliculas", () => ({
        peliculas: [],
        busqueda: "",
        mostrarAyuda: false,
        cargando: true,
        error: "",
        detalleAbierto: null,

        async cargarDatos() {
            if (!obtenerToken()) return;
            this.cargando = true;
            this.error = "";
            try {
                const res = await fetch(`/api/tmdb/peliculas`, {
                    headers: obtenerHeadersAuth()
                });
                const data = await leerRespuesta(res);

                this.peliculas = data.results.map(p => ({
                    id: p.id,
                    titulo: p.title,
                    año: p.release_date ? p.release_date.substring(0, 4) : 'N/A',
                    imagen: p.poster_path ? `https://image.tmdb.org/t/p/w500${p.poster_path}` : 'https://via.placeholder.com/500x750?text=Sin+Imagen',
                    sinopsis: p.overview || 'Sin sinopsis disponible.'
                }));
            } catch (err) {
                this.error = err.message;
            } finally {
                this.cargando = false;
            }
        },

        async buscarPeliculasAPI() {
            if (!this.busqueda.trim()) {
                this.cargarDatos();
                return;
            }
            this.cargando = true;
            this.error = "";
            try {
                const res = await fetch(`/api/tmdb/peliculas?query=${encodeURIComponent(this.busqueda)}`, {
                    headers: obtenerHeadersAuth()
                });
                const data = await leerRespuesta(res);

                this.peliculas = data.results.map(p => ({
                    id: p.id,
                    titulo: p.title,
                    año: p.release_date ? p.release_date.substring(0, 4) : 'N/A',
                    imagen: p.poster_path ? `https://image.tmdb.org/t/p/w500${p.poster_path}` : 'https://via.placeholder.com/500x750?text=Sin+Imagen',
                    sinopsis: p.overview || 'Sin sinopsis disponible.'
                }));
            } catch (err) {
                this.error = err.message;
            } finally {
                this.cargando = false;
            }
        },

        async agregarAMiLista(pelicula) {
            try {
                const res = await fetch('/api/registros', {
                    method: 'POST',
                    headers: obtenerHeadersAuth(),
                    body: JSON.stringify({
                        peliculaId: String(pelicula.id),
                        titulo: pelicula.titulo,
                        poster: pelicula.imagen
                    })
                });
                const datos = await leerRespuesta(res);
                alert(datos.mensaje);
            } catch (err) {
                alert("Error: " + err.message);
            }
        },

        alternarDetalle(id) {
            this.detalleAbierto = this.detalleAbierto === id ? null : id;
        }
    }));

    Alpine.data("misRegistros", () => ({
        registros: [],
        perfil: {},
        cargando: true,
        error: "",

        async cargar() {
            if (!obtenerToken()) return;
            this.cargando = true;
            this.error = "";
            try {
                const [resPerfil, resRegistros] = await Promise.all([
                    fetch("/api/perfil", { headers: obtenerHeadersAuth() }),
                    fetch("/api/registros", { headers: obtenerHeadersAuth() })
                ]);
                this.perfil = await leerRespuesta(resPerfil);
                this.registros = await leerRespuesta(resRegistros);
            } catch (error) {
                this.error = error.message;
            } finally {
                this.cargando = false;
            }
        },

        async eliminarRegistro(id) {
            try {
                const res = await fetch(`/api/registros/${id}`, {
                    method: 'DELETE',
                    headers: obtenerHeadersAuth()
                });
                await leerRespuesta(res);
                this.registros = this.registros.filter(r => r._id !== id);
            } catch (error) {
                this.error = error.message;
            }
        }
    }));

    Alpine.data("loginAlpine", () => ({
        modo: "login",
        usuario: "",
        clave: "",
        nuevoUsuario: "",
        nuevaClave: "",
        mensaje: "",
        mensajeRegistro: "",
        errorRegistro: "",
        cargando: false,
        exito: false,

        async iniciarSesion() {
            this.mensaje = "";
            this.cargando = true;
            try {
                const respuesta = await fetch("/api/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ usuario: this.usuario.trim(), clave: this.clave })
                });
                const datos = await leerRespuesta(respuesta);
                this.mensaje = datos.mensaje;
                this.exito = true;

                localStorage.setItem('token', datos.token);
                localStorage.setItem('usuarioNombre', datos.usuario);

                window.setTimeout(() => window.location.assign("index.html"), 800);
            } catch (error) {
                this.mensaje = error.message;
                this.exito = false;
            } finally {
                this.cargando = false;
            }
        },

        async registrarUsuario() {
            this.mensajeRegistro = "";
            this.errorRegistro = "";
            this.cargando = true;
            try {
                const respuesta = await fetch("/api/registro", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ usuario: this.nuevoUsuario.trim(), clave: this.nuevaClave })
                });
                const datos = await leerRespuesta(respuesta);
                this.mensajeRegistro = datos.mensaje;
                this.nuevoUsuario = "";
                this.nuevaClave = "";
                window.setTimeout(() => { this.modo = "login"; }, 1200);
            } catch (error) {
                this.errorRegistro = error.message;
            } finally {
                this.cargando = false;
            }
        }
    }));

    Alpine.data("reseñaPelicula", () => ({
        pelicula: {},
        director: 'Buscando director...',
        comentario: '',
        calificacion: 5,
        mensajeGuardado: '',
        cargando: true,

        async cargarDatos() {
            if (!obtenerToken()) return;
            const urlParams = new URLSearchParams(window.location.search);
            const id = urlParams.get('id') || '1003596';

            try {
                const resPelicula = await fetch(`/api/tmdb/pelicula/${id}`, {
                    headers: obtenerHeadersAuth()
                });
                const data = await leerRespuesta(resPelicula);

                this.pelicula = data.detalles || data;
                const creditos = data.creditos || data.credits;

                if (creditos && creditos.crew) {
                    const directorInfo = creditos.crew.find(miembro => miembro.job === 'Director');
                    this.director = directorInfo ? directorInfo.name : 'Director no especificado';
                } else {
                    this.director = 'Director no especificado';
                }
            } catch (err) {
                console.error("Error cargando detalles:", err);
            } finally {
                this.cargando = false;
            }
        },

        async guardarReseña() {
            try {
                const res = await fetch('/api/registros', {
                    method: 'POST',
                    headers: obtenerHeadersAuth(),
                    body: JSON.stringify({
                        peliculaId: String(this.pelicula.id),
                        titulo: this.pelicula.title,
                        poster: this.pelicula.poster_path ? `https://image.tmdb.org/t/p/w500${this.pelicula.poster_path}` : '',
                        comentario: this.comentario,
                        calificacion: Number(this.calificacion)
                    })
                });
                const datos = await leerRespuesta(res);
                this.mensajeGuardado = datos.mensaje;
                this.comentario = '';
            } catch (err) {
                this.mensajeGuardado = "Error: " + err.message;
            }
        }
    }));
});
