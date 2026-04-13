# Agendador de Citas para Múltiples Manicuristas

Plataforma web que permite a múltiples manicuristas tener su propia página de reservas online. Cada negocio tiene su subdominio (ej: laura.tusitio.com), servicios personalizados, colores y logo. Incluye backend en Node.js/Express con SQLite, envío de correos con archivo .ics y frontend responsive.

## Estructura del proyecto

- `backend/`: servidor Express, base de datos SQLite, rutas y utilidades.
- `frontend/`: interfaz de usuario principal y panel administrativo.

## Funcionalidades

- **Múltiples negocios**: Cada manicurista tiene su subdominio y configuración propia.
- Selección de servicio, fecha y hora disponible.
- Cálculo dinámico de horarios disponibles según duración del servicio.
- Evita solapamientos de citas.
- Envío automático de correos a la clienta y a la manicurista.
- Archivo `.ics` adjunto para sincronizar con Google Calendar / Outlook.
- Personalización: logo, colores, nombre del negocio.
- Panel administrativo para revisar citas y administrar servicios.

## Base de datos

- **negocios**: Información de cada manicurista (nombre, subdominio, email, etc.)
- **servicios**: Servicios ofrecidos por cada negocio
- **citas**: Reservas de clientes
- **horarios**: Disponibilidad laboral de cada negocio

## Requisitos

- Node.js 18 o superior

## Instalación y ejecución

1. Instala dependencias en backend:

```bash
cd backend
npm install
```

2. Configura el archivo `.env` con tus credenciales SMTP y otros ajustes.

3. Ejecuta el seed para poblar datos de ejemplo:

```bash
node seed.js
```

4. Inicia el servidor:

```bash
npm start
```

5. Abre en navegador: `http://localhost:3002`

## Configuración de subdominios

Para desarrollo local, el sistema detecta subdominios automáticamente. Para producción, configura tu servidor web (Nginx/Apache) para redirigir subdominios al mismo backend.

Ejemplo Nginx:
```
server {
    listen 80;
    server_name ~^(?<subdomain>.+)\.tusitio\.com$;
    location / {
        proxy_pass http://localhost:3002;
        proxy_set_header Host $host;
    }
}
```

## Personalización

Cada negocio puede tener:
- Logo (URL en campo `logo`)
- Color principal (hex en campo `color`)
- Nombre y email personalizado
- Servicios propios con precios y duración

## API Endpoints

- `GET /api/negocio`: Información del negocio actual
- `GET /api/services`: Servicios del negocio
- `POST /api/appointments`: Crear cita
- `GET /api/appointments/availability`: Horarios disponibles

5. Abre en el navegador:

- Cliente: `http://localhost:3000`
- Panel administrativo: `http://localhost:3000/admin`

## Configuración recomendada

```env
MONGODB_URI=mongodb://127.0.0.1:27017/agendador-manicurista
EMAIL_HOST=smtp.tuservidor.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=usuario@tudominio.com
EMAIL_PASS=tu_contraseña
EMAIL_FROM=no-reply@tudominio.com
STAFF_EMAIL=manicurista@tudominio.com
WORK_START=09:00
WORK_END=18:00
```

## Notas

- El servidor crea servicios iniciales si la colección está vacía.
- El frontend muestra horarios en tiempo real para la fecha y servicio seleccionado.
- La página administrativa permite crear y eliminar servicios, además de ver las citas del día.
