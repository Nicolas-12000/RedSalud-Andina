# Despliegue integrado en AWS

Estado verificado el 16 de diciembre de 2026 en la cuenta `215152115229`, región única `us-east-1`.
Este inventario no contiene contraseñas, claves ni valores de secretos.

## Flujo desplegado

```text
Navegador HTTPS
  -> API Gateway web
  -> ALB (regla de origen privada)
  -> ECS Fargate (Next.js)
  -> API Gateway backend (JWT de Cognito)
  -> ALB (regla de origen privada)
  -> ECS Fargate (Spring Boot, perfil aws)
  -> RDS PostgreSQL dedicado / S3 / SQS
```

`GET /actuator/health` es público. El resto de las rutas de API Gateway exige un JWT emitido por el
User Pool configurado. La autorización por rol también se vuelve a comprobar dentro de la aplicación.

## Inventario

| Componente | Recurso desplegado |
|---|---|
| Frontend público HTTPS | `https://8etwv8d5oj.execute-api.us-east-1.amazonaws.com` |
| API Gateway web | `redsalud-dreamteam-web` (`8etwv8d5oj`) |
| API pública HTTPS | `https://luzeeqq3bi.execute-api.us-east-1.amazonaws.com` |
| API Gateway | `redsalud-andina-api` (`luzeeqq3bi`) |
| Authorizer JWT | `redsalud-cognito-jwt` |
| Cognito User Pool | `redsalud-andina-users` (`us-east-1_lVyNGD1mA`) |
| Cognito App Client público | `redsalud-andina-public-client` (`13oi93hevp6skgvbtetke21fdg`) |
| Grupos Cognito | `patient`, `rural-doctor`, `specialist`, `auditor`, `network-manager` |
| ALB | `redsalud-andina-2040918650.us-east-1.elb.amazonaws.com` |
| ECS cluster | `redsalud-cluster-dreamteam` |
| Servicio backend | `redsalud-andina-dream-service-5q9zegjq` |
| Servicio frontend | `redsalud-dreamteam-frontend-service` |
| Task definitions | `redsalud-dreamteam:3` / `redsalud-dreamteam-frontend:2` |
| ECR backend | `redsalud-andina:ux-selectors-20261216-v1` |
| ECR frontend | `redsalud-dreamteam-frontend:20261216-v2` (inmutable) |
| RDS PostgreSQL privado | `redsalud-db` |
| Base exclusiva de DreamTeam | `redsalud` |
| S3 de adjuntos | `redsalud-andina-attachments-215152115229-us-east-1` |
| SQS farmacia | `redsalud-farmacia.fifo` con DLQ `redsalud-farmacia-dlq.fifo` |
| Logs | `/ecs/redsalud-dreamteam` y `/ecs/redsalud-dreamteam-frontend`, retención de 30 días |

El bucket bloquea acceso público, tiene versionado y cifrado SSE-KMS. La cola FIFO reintenta y mueve a la DLQ
después de cinco recepciones fallidas. La tarea usa roles IAM separados de ejecución y aplicación, con permisos
limitados a sus secretos, bucket, cola y KMS.

La instancia `redsalud-db` y su base `redsalud` son recursos dedicados a `redsalud-cluster-dreamteam`. El grupo de
seguridad de PostgreSQL acepta conexiones de aplicación únicamente desde el security group del servicio DreamTeam;
los otros clústeres conservan sus propias bases y credenciales.

El ALB no es un punto de entrada público utilizable: su acción predeterminada devuelve HTTP 403. Cada API Gateway
inyecta un secreto de origen distinto guardado en Secrets Manager. Las rutas `/api/*` y `/actuator/*` solo aceptan el
secreto del gateway del backend; el secreto del gateway web solo puede llegar al target group del frontend. Así, el
gateway web no permite omitir la validación JWT del backend.

## Cognito

Los usuarios se crean en Cognito y se agregan exactamente a uno de los grupos anteriores. Existen usuarios de
demostración para las pruebas por rol, pero sus credenciales no se publican en este documento. Los atributos opcionales
que consume la aplicación son `custom:center` y `custom:specialty`.
El `sub` de Cognito es el identificador UUID usado como sujeto dentro de la aplicación.

Ejemplo para que un administrador agregue un usuario existente a un grupo:

```bash
aws cognito-idp admin-add-user-to-group \
  --region us-east-1 \
  --user-pool-id us-east-1_lVyNGD1mA \
  --username UUID_INTERNO_DEL_USUARIO \
  --group-name rural-doctor
```

## Configuración de la tarea

La task activa `SPRING_PROFILES_ACTIVE=aws`. El secreto administrado de `redsalud-db` y la clave de seudonimización se inyectan desde
Secrets Manager; no deben copiarse al repositorio. Las demás variables son:

- `AWS_REGION=us-east-1`
- `ATTACHMENTS_S3_BUCKET=redsalud-andina-attachments-215152115229-us-east-1`
- `ATTACHMENTS_KMS_KEY_ARN=alias/aws/s3`
- `PHARMACY_SQS_QUEUE_URL=https://sqs.us-east-1.amazonaws.com/215152115229/redsalud-farmacia.fifo`
- `COGNITO_ISSUER_URI=https://cognito-idp.us-east-1.amazonaws.com/us-east-1_lVyNGD1mA`

## Comprobaciones rápidas

```bash
curl -i https://8etwv8d5oj.execute-api.us-east-1.amazonaws.com/frontend-health
# HTTP 200, servicio frontend UP

curl -i https://8etwv8d5oj.execute-api.us-east-1.amazonaws.com/backend/actuator/health
# HTTP 200, backend accesible por el proxy

curl -i https://luzeeqq3bi.execute-api.us-east-1.amazonaws.com/actuator/health
# HTTP 200, status UP

curl -i https://luzeeqq3bi.execute-api.us-east-1.amazonaws.com/api/interconsultas/pending
# HTTP 401 sin JWT

aws ecs describe-services \
  --region us-east-1 \
  --cluster redsalud-cluster-dreamteam \
  --services redsalud-andina-dream-service-5q9zegjq redsalud-dreamteam-frontend-service
```

El frontend no pide identificadores internos al usuario. Con un JWT válido obtiene opciones acotadas por rol mediante
`GET /api/episodes`, `GET /api/interconsultas`, `GET /api/prescriptions`, `GET /api/agenda/specialties` y
`GET /api/agenda/specialists?specialty=...`. Los listados clínicos devuelven solo metadatos; la lectura del contenido
completo conserva la verificación de acceso y el motivo auditable.

La prueba de humo autenticada usa el usuario de demostración `network-manager`, obtiene un ID token y consulta
`/backend/api/interconsultas/pending` a través del frontend. El 16 de diciembre de 2026 devolvió HTTP 200 y JSON válido.

## Límites que siguen siendo externos

- El cliente del sistema clínico legado sigue siendo el stub del perfil `aws` hasta disponer de URL, contrato y
  credenciales del proveedor real.
- No existe todavía un cliente offline nativo ni servicio de señalización de videollamada.
- La auditoría transaccional se guarda en RDS PostgreSQL; no se desplegó todavía un archivo secundario con S3 Object Lock.
- El endpoint público usa TLS en API Gateway. El salto API Gateway -> ALB es HTTP dentro de AWS; para TLS extremo a
  extremo hacen falta un dominio/certificado ACM y un listener HTTPS en el ALB.
- No se automatizó el despliegue continuo a AWS; el workflow actual valida pruebas y la imagen desplegada se encuentra
  versionada en ECR.
