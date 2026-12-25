# CitasApp

Plataforma full-stack de citas construida con **ASP.NET Core 8 Web API**, **SignalR**, **Entity Framework Core (SQLite)** y **Angular 16** con un sistema de diseño propio sin Bootstrap (**estructura estilo DataCamp + paleta Cyber Néon Tokio**).

## Características principales

- **Autenticación y seguridad:** registro e inicio de sesión con JWT (`HMACSHA512`), validación estricta de contraseñas (`>= 8` caracteres), expiración de token en cliente con auto-logout, cambio de contraseña y eliminación permanente de cuenta.
- **Descubrir perfiles:** filtros por género (`Todos`, `Mujeres`, `Hombres`), rango de edad, búsqueda por ciudad/nombre/interés, ordenamiento (`Recientes`, `Nuevos`, `Edad`), paginación y persistencia de filtros en la URL.
- **Likes bidireccionales y Matches mutuos:** toggle de *Me gusta* con indicador visual en tarjetas y detalle de perfil, pestaña de **Matches mutuos** y notificación inmediata cuando hay match.
- **Mensajería en tiempo real (SignalR):** presencia *En línea* en vivo (`/hubs/presence`), chat privado instantáneo con recibos de lectura (`/hubs/message`), contador de no leídos en el header/dock y notificaciones toast interactivas.
- **Gestión de perfil y fotos:** editor interactivo de intereses como etiquetas (chips), carga/borrado/selección de foto principal mediante **Cloudinary** con validación de tipo y tamaño (`JPG`/`PNG`/`WEBP`, máx. `10 MB`) y diálogos de confirmación.
- **Experiencia en español y responsiva:** localización `es` en Angular y `ngx-timeago`, skeletons de carga, barra superior limpia + dock inferior en móvil y centro de diagnóstico en `/errors`.

## Estructura del repositorio

```text
CitasApp/
├── API/                  # ASP.NET Core 8 Web API + EF Core SQLite + SignalR
│   ├── Controllers/      # Account, Users, Likes, Messages, Buggy
│   ├── Data/             # DataContext, Migraciones, Repositories, Seed
│   ├── DTOS/             # Contratos con DataAnnotations
│   ├── Entities/         # AppUser, Photo, UserLike, Message
│   ├── SignalR/          # PresenceTracker, PresenceHub, MessageHub
│   └── Services/         # TokenService, PhotoService (Cloudinary)
├── API.Tests/            # Pruebas unitarias xUnit del backend
├── SPA/                  # Cliente Angular 16 (sin Bootstrap)
└── .github/workflows/    # CI de compilación y pruebas
```

## Configuración local

### 1. Secretos del backend (`dotnet user-secrets`)

Las credenciales **no** se guardan en `API/appsettings.json`. Configúralas con `dotnet user-secrets` (o variables de entorno `TokenKey`, `CloudinarySettings__CloudName`, `CloudinarySettings__ApiKey`, `CloudinarySettings__ApiSecret`):

```bash
cd API
dotnet user-secrets set "TokenKey" "<clave-aleatoria-de-al-menos-64-bytes>"
dotnet user-secrets set "CloudinarySettings:CloudName" "<tu-cloud-name>"
dotnet user-secrets set "CloudinarySettings:ApiKey" "<tu-api-key>"
dotnet user-secrets set "CloudinarySettings:ApiSecret" "<tu-api-secret>"
```

### 2. Iniciar la API (`.NET 8`)

```bash
dotnet run --project API/API.csproj --launch-profile http
```

Escucha en `https://localhost:5001` y `http://localhost:5000`, aplica migraciones y siembra los 10 usuarios de prueba si la base de datos está vacía.

> **Credenciales demo sembradas:** cualquier usuario de `API/Data/UserSeedData.json` (por ejemplo `misty`, `carroll`, `camacho`, `underwood`) con la contraseña `Pa$$word`.

### 3. Iniciar la SPA (`Angular`)

```bash
cd SPA
npm install
npm start
```

Disponible en `https://localhost:4200/` (si tu navegador muestra advertencia por el certificado local de .NET en `https://localhost:5001`, confíalo con `dotnet dev-certs https --trust`).

## Compilación y pruebas

```bash
# Backend
dotnet build CitasApp.sln
dotnet test CitasApp.sln

# Frontend
cd SPA
npm run build
npx tsc --noEmit -p tsconfig.spec.json
```

## Hubs SignalR

| Hub | Ruta | Eventos principales |
| --- | --- | --- |
| Presencia | `/hubs/presence` | `GetOnlineUsers`, `UserIsOnline`, `UserIsOffline`, `NewMessageReceived` |
| Mensajería | `/hubs/message?user=<username>` | `ReceiveMessageThread`, `NewMessage`, método `SendMessage` |
