# Frontend RedSalud Andina

Aplicación Next.js que consume el backend desplegado en API Gateway y autentica usuarios directamente contra Amazon Cognito.

## Desarrollo

```bash
cp .env.local.example .env.local
npm install
npm run dev
```

Abre `http://localhost:3000`. El usuario debe existir en el User Pool de Cognito y pertenecer a uno de los grupos del dominio.

## Capas

- `src/contexts`: sesión Cognito y JWT.
- `src/lib/api.ts`: único cliente HTTP del navegador.
- `src/app/backend/[...path]`: proxy del servidor Next.js hacia API Gateway; evita exponer el endpoint y elimina problemas CORS.
- `src/lib/types.ts`: contratos que reflejan los records del backend.
- `src/components`: navegación, protección de rutas y UI reutilizable.
- `src/app/(portal)`: funcionalidades separadas por contexto de negocio.

La contraseña nunca se envía al backend de RedSalud; Cognito devuelve un ID token y el frontend lo presenta como bearer token. API Gateway y Spring Security validan ese JWT.

## Producción en AWS

- URL: `https://8etwv8d5oj.execute-api.us-east-1.amazonaws.com`
- Cluster: `redsalud-cluster-dreamteam`
- Servicio: `redsalud-dreamteam-frontend-service`
- Task definition: `redsalud-dreamteam-frontend:1`
- Imagen inmutable: `redsalud-dreamteam-frontend:20261216-v1`

El contenedor Next.js usa salida `standalone`, se ejecuta sin privilegios y publica solamente el puerto 3000 al
security group del ALB. El navegador usa `/backend/*`; el proxy del servidor reenvía el JWT al API Gateway del backend.
El ALB rechaza con 403 cualquier petición que no provenga de uno de los dos API Gateway autorizados.

Antes de publicar una nueva imagen:

```bash
npm run check
npm run build
docker buildx build --platform linux/amd64 -t redsalud-dreamteam-frontend:NUEVA_VERSION --load .
```
