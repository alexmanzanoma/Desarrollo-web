# Metfly — Plataforma Web de Catálogo y Lista Personal de Películas

## 1. Descripción del Proyecto

Metfly es una aplicación web full-stack de películas desplegada en AWS EC2. Cuenta con cuatro vistas conectadas entre sí mediante Alpine.js y una API REST construida con Express y MongoDB:

* **Inicio (`index.html`):** Portada destacada (*Avengers: Doomsday*) y catálogo dinámico de películas obtenido desde TMDB a través del backend protegido. Permite buscar títulos en tiempo real, ver detalles y guardar películas en "Mi Lista".
* **Inicio de sesión y Registro (`login.html`):** Vista pública con formularios interactivos para crear una cuenta nueva o iniciar sesión y obtener un token JWT.
* **Reseñas (`reseña.html`):** Ficha dinámica de cada película consultada desde TMDB con sinopsis, director, año, calificación, géneros y estudios junto con reseñas.
* **Mi Lista (`milista.html`):** Vista privada que consulta y administra los registros guardados exclusivamente por el usuario autenticado en MongoDB.

En esta entrega se reemplazaron los archivos estáticos `peliculas.json` y `usuarios.json` por una API propia con persistencia en MongoDB, contraseñas cifradas con `bcryptjs` y autorización mediante JWT.

## 2. Arquitectura y Tecnologías Utilizadas

* **Frontend:** HTML5, CSS3, Bootstrap 5.3.8, Bootstrap Icons y Alpine.js 3 vía CDN.
* **Backend:** Node.js y Express en el puerto local `3000`, administrado con PM2 bajo el proceso `api-usuarios`.
* **Base de datos:** MongoDB local en `mongodb://127.0.0.1:27017/metfly` con Mongoose.
* **Seguridad:** `bcryptjs` para el cifrado de contraseñas, `jsonwebtoken` para la emisión de JWT con expiración de 24 horas y `dotenv` para variables de entorno en el servidor.
* **API Externa:** The Movie Database, consultada únicamente desde el servidor para no exponer la API Key al navegador.
* **Despliegue:** AWS EC2 con Ubuntu, Elastic IP `52.73.99.173` y Nginx como servidor de archivos estáticos y proxy inverso para las rutas `/api/*`.

### Flujo de Comunicación

```text
Navegador ──► Nginx (Puerto 80)
                ├── Archivos estáticos (/var/www/html) ──► index.html, login.html, reseña.html, milista.html
                └── /api/* ──────────────────────────────► Express (127.0.0.1:3000 - PM2: api-usuarios)
                                                              ├── MongoDB (127.0.0.1:27017/metfly)
                                                              └── API Externa TMDB
```

## 3. Cómo se Incorpora Alpine.js

Alpine.js 3 se carga con `defer` en las vistas y se conecta mediante componentes definidos en `script.js` usando `Alpine.data()`:

* **Catálogo en `index.html`:**
  * En el HTML: `x-data="catalogoPeliculas()"` y `x-init="cargarDatos()"`
  * En `script.js`: `Alpine.data("catalogoPeliculas", ...)`

* **Login y Registro en `login.html`:**
  * En el HTML: `x-data="loginAlpine()"`
  * En `script.js`: `Alpine.data("loginAlpine", ...)`

* **Ficha de Reseña en `reseña.html`:**
  * En el HTML: `x-data="reseñaPelicula()"` y `x-init="cargarDatos()"`
  * En `script.js`: `Alpine.data("reseñaPelicula", ...)`

* **Mi Lista privada en `milista.html`:**
  * En el HTML: `x-data="misRegistros"` y `x-init="cargar()"`
  * En `script.js`: `Alpine.data("misRegistros", ...)`

**Directivas utilizadas:** `x-data`, `x-init`, `x-for`, `:key`, `x-model`, `x-show`, `x-text`, `@click`, `@input.debounce.500ms`, `@submit.prevent`, `:src`, `:alt`, `:style`, `:class` y `:disabled`.

## 4. Estructura General del Proyecto

### Frontend en `/var/www/html/`

```text
index.html        Inicio, banner principal y catálogo dinámico desde TMDB
login.html        Formulario público de inicio de sesión y creación de cuenta
reseña.html       Detalle dinámico de película desde TMDB y reseñas
milista.html      Lista privada de películas guardadas por el usuario en MongoDB
script.js         Componentes Alpine.js, manejo de token JWT y peticiones fetch
style.css         Estilos propios y adaptación responsive
img/              Imágenes locales como doomsday.jpg
```

### Backend en `/home/ubuntu/api/`

```text
server.js         Servidor Express, middleware JWT, modelos Mongoose y rutas API
.env              Variables de entorno privadas excluidas del repositorio
package.json      Dependencias: express, mongoose, bcryptjs, jsonwebtoken y dotenv
```

## 5. Rutas de la API

### Rutas Públicas

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/registro` | Registra un usuario nuevo cifrando su contraseña con `bcryptjs`. |
| `POST` | `/api/login` | Valida usuario y contraseña para devolver un token JWT firmado con expiración de 24 horas. |

### Rutas Protegidas

Requieren la cabecera `Authorization: Bearer <token>`:

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/perfil` | Devuelve el perfil del usuario autenticado excluyendo el campo `clave`. |
| `GET` | `/api/registros` | Lista las películas guardadas por el usuario autenticado en MongoDB. |
| `POST` | `/api/registros` | Guarda una película en "Mi Lista" asociada al `usuarioId` del token. |
| `DELETE` | `/api/registros/:id` | Elimina un registro verificando que pertenezca al usuario autenticado. |
| `GET` | `/api/tmdb/peliculas` | Lista películas populares o busca por `?query=` en TMDB ocultando la API Key. |
| `GET` | `/api/tmdb/pelicula/:id` | Obtiene detalles y director de una película específica en TMDB. |

Si falta el token o es inválido o expirado, la API responde `HTTP 401`. Además, cada consulta o eliminación en `/api/registros` filtra estrictamente por el `usuarioId` extraído del token verificado en el servidor.

## 6. Colecciones de MongoDB

Base de datos local `metfly` en `127.0.0.1:27017`, cerrada al acceso público.

### Colección `usuarios`

```json
{
  "_id": "ObjectId",
  "usuario": "alex",
  "clave": "$2b$10$...(hash bcrypt)...",
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

### Colección `registros`

```json
{
  "_id": "ObjectId",
  "usuarioId": "ObjectId",
  "peliculaId": "1003596",
  "titulo": "Avengers: Doomsday",
  "poster": "https://image.tmdb.org/t/p/w500/...",
  "comentario": "Guardada en Mi Lista",
  "calificacion": 5,
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

## 7. Flujo de Autenticación JWT

1. Si el usuario entra a `index.html`, `reseña.html` o `milista.html` sin token en `localStorage`, `verificarSesion()` lo redirige automáticamente a `login.html`.
2. En `login.html`, al registrarse o iniciar sesión correctamente, el backend emite un JWT firmado con expiración de 24 horas y el navegador lo guarda en `localStorage` bajo las claves `token` y `usuarioNombre`.
3. Cada petición `fetch()` desde Alpine.js envía la cabecera `Authorization: Bearer <token>`.
4. En el servidor, `verificarToken()` valida la firma del JWT y guarda los datos decodificados en `req.usuario`.
5. Si el servidor devuelve estado `401`, `leerRespuesta()` en `script.js` limpia el `localStorage` y redirige a `login.html`.

## 8. Variables de Entorno y Administración con PM2

### Variables de Entorno en `/home/ubuntu/api/.env`

El archivo `.env` no se incluye en el repositorio y contiene las siguientes claves:

* `MONGO_URI`: Cadena de conexión local a MongoDB (`mongodb://127.0.0.1:27017/metfly`).
* `JWT_SECRET`: Clave secreta del servidor para firmar y verificar los tokens JWT.
* `TMDB_API_KEY`: Clave privada de acceso a la API de The Movie Database.

### Comandos de PM2 en el Servidor EC2

```bash
pm2 start /home/ubuntu/api/server.js --name api-usuarios
pm2 status
pm2 restart api-usuarios
pm2 stop api-usuarios
pm2 logs api-usuarios
```

## 9. Pruebas de Verificación Reproducibles

Todas las pruebas se realizan directamente desde el navegador web y sus herramientas de desarrollo presionando `F12`.

### Prueba 1: Registro e inicio de sesión con datos válidos e inválidos

* **Procedimiento:** Ingresar a `http://52.73.99.173/login.html`. En la pestaña de registro, crear una cuenta nueva con usuario y contraseña válidos. Luego intentar iniciar sesión con una contraseña incorrecta y posteriormente con la contraseña correcta.
* **Resultado:** El registro válido crea la cuenta e inicia sesión automáticamente. El intento con contraseña errónea muestra el mensaje de error `Usuario o contraseña incorrectos.` sin emitir token. El inicio de sesión válido guarda el JWT en `localStorage` y redirige a `index.html`.

### Prueba 2: Rechazo de rutas internas sin JWT válido

* **Procedimiento:** Cerrar sesión o abrir una ventana de incógnito del navegador e intentar acceder directamente a `http://52.73.99.173/api/registros` y `http://52.73.99.173/api/perfil` en la barra de direcciones. Al entrar a `http://52.73.99.173/milista.html` sin sesión, el cliente redirige a `login.html`.
* **Resultado:** Al consultar directamente las rutas protegidas de la API sin cabecera de autorización, el servidor responde `{"mensaje":"Acceso denegado. Token no proporcionado."}` con estado HTTP `401`.

### Prueba 3: Rechazo ante token inválido o vencido

* **Procedimiento:** Con la sesión iniciada en `http://52.73.99.173/index.html`, abrir las herramientas de desarrollo con `F12`, ir a la pestaña `Application`, seleccionar `Local Storage` y modificar un carácter del valor guardado en `token`. Recargar la página.
* **Resultado:** En la pestaña `Network` se observa que la petición a `/api/tmdb/peliculas` responde con estado `401 Unauthorized` y el mensaje `Token inválido o expirado.`. La aplicación borra los datos de `localStorage` y redirige automáticamente a `login.html`.

### Prueba 4: Aislamiento de datos privados entre usuarios

* **Procedimiento:** Iniciar sesión con un primer usuario, agregar dos películas desde el catálogo usando el botón `+ Mi Lista` y verificar que aparezcan en `milista.html`. Luego cerrar sesión, registrar o iniciar sesión con un segundo usuario distinto y abrir `http://52.73.99.173/milista.html`.
* **Resultado:** El segundo usuario visualiza su lista completamente vacía y no tiene acceso a las películas guardadas por el primer usuario, comprobando que la API filtra los registros según el identificador incluido en el token JWT.

### Prueba 5: Persistencia de datos tras reiniciar la API

* **Procedimiento:** Guardar una película en `milista.html` con un usuario autenticado. Posteriormente reiniciar el servicio `api-usuarios` en el servidor EC2 mediante `pm2 restart api-usuarios` y recargar `http://52.73.99.173/milista.html` en el navegador.
* **Resultado:** Tanto las cuentas registradas como las películas guardadas en "Mi Lista" siguen apareciendo intactas tras el reinicio del proceso Node.js, confirmando la persistencia en MongoDB.

### Prueba 6: Comunicación del frontend publicado con la API mediante Nginx

* **Procedimiento:** Navegar por `http://52.73.99.173/index.html`, realizar una búsqueda en el catálogo, abrir el detalle de una película en `reseña.html` y gestionar favoritos en `milista.html` con la pestaña `Network` abierta en las herramientas del navegador.
* **Resultado:** Todas las peticiones hacia `/api/tmdb/peliculas`, `/api/tmdb/pelicula/:id` y `/api/registros` se resuelven a través del mismo dominio y puerto 80 mediante el proxy inverso de Nginx con estado `200 OK` o `201 Created`, sin errores de conexión ni de CORS.