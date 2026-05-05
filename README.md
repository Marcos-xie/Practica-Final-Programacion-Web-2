# BildyApp API

API REST para la gestión de albaranes (partes de horas y materiales) entre clientes y proveedores.

## Tecnologías

- Node.js + Express
- MongoDB + Mongoose
- JWT (autenticación)
- Zod (validación)
- Socket.IO (WebSockets)
- Swagger/OpenAPI 3.0
- Jest + Supertest (testing)
- Cloudinary + Sharp (subida de archivos)
- PDFKit (generación de PDF)
- Nodemailer (envío de emails)
- Docker + Docker Compose
- GitHub Actions (CI/CD)

## Instalación

```bash
git clone https://github.com/tu-usuario/bildyapp-api.git
cd bildyapp-api
npm install
cp .env.example .env
```

Configura las variables de entorno en el archivo `.env`.

## Ejecución

```bash
npm run dev
```

La API estará disponible en `http://localhost:3000`.

## Documentación Swagger

Accede a la documentación interactiva en: `http://localhost:3000/api-docs`

## Docker

```bash
docker compose up --build
```

Esto levanta la aplicación Node.js y una instancia de MongoDB.

## Tests

```bash
npm test
```

Para ejecutar con cobertura:

```bash
npm run test:coverage
```

Para ejecutar un test específico:

```bash
npx jest tests/client.test.js
```

## Endpoints principales

### Auth
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/user/register` | Registro de usuario |
| PUT | `/api/user/validation` | Validación email |
| POST | `/api/user/login` | Login |
| PUT | `/api/user/register` | Datos personales |
| PATCH | `/api/user/company` | Crear compañía |
| PATCH | `/api/user/logo` | Subir logo |
| GET | `/api/user` | Obtener usuario |
| DELETE | `/api/user` | Eliminar usuario |

### Clientes
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/client` | Crear cliente |
| GET | `/api/client` | Listar clientes |
| GET | `/api/client/:id` | Obtener cliente |
| PUT | `/api/client/:id` | Actualizar cliente |
| DELETE | `/api/client/:id` | Borrar cliente |
| GET | `/api/client/archived` | Clientes archivados |
| PATCH | `/api/client/:id/restore` | Restaurar cliente |

### Proyectos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/project` | Crear proyecto |
| GET | `/api/project` | Listar proyectos |
| GET | `/api/project/:id` | Obtener proyecto |
| PUT | `/api/project/:id` | Actualizar proyecto |
| DELETE | `/api/project/:id` | Borrar proyecto |
| GET | `/api/project/archived` | Proyectos archivados |
| PATCH | `/api/project/:id/restore` | Restaurar proyecto |

### Albaranes
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/deliverynote` | Crear albarán |
| GET | `/api/deliverynote` | Listar albaranes |
| GET | `/api/deliverynote/:id` | Obtener albarán |
| GET | `/api/deliverynote/pdf/:id` | Descargar PDF |
| PATCH | `/api/deliverynote/:id/sign` | Firmar albarán |
| DELETE | `/api/deliverynote/:id` | Borrar albarán |

### Otros
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api-docs` | Documentación Swagger |

## WebSockets

La aplicación emite eventos en tiempo real mediante Socket.IO:

- `client:new` — al crear un cliente
- `project:new` — al crear un proyecto
- `deliverynote:new` — al crear un albarán
- `deliverynote:signed` — al firmar un albarán

Los eventos solo se emiten a usuarios de la misma compañía (rooms por `company._id`).

## Variables de entorno

Ver `.env.example` para la lista completa de variables necesarias.
