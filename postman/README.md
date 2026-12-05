# Probar RedSalud Andina en Postman

## Preparación local

Requisitos: Java 21, Node.js y Docker.
Ejecutar desde la raíz de RedSalud-Andina.

En macOS con `openjdk@21` instalado por Homebrew, seleccionar Java 21 en cada
terminal que vaya a ejecutar Maven:

```sh
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
```

1. Levantar PostgreSQL:

   ```sh
   docker compose up -d postgres
   ```

   Esta base es exclusiva del proyecto: se publica solo en `127.0.0.1:55432`, usa
   la base `redsalud_postman` y no toca ningún PostgreSQL que escuche en `5432`.
   Esperar a que aparezca como saludable con `docker compose ps`.

2. En una terminal, generar los JWT y mantener disponible su clave pública:

   ```sh
   node scripts/postman-jwt.mjs --serve
   ```

   Genera `postman/RedSalud-Andina.local.postman_environment.json`, listo para importar,
   y JWT RS256 para paciente, médico rural, especialista, auditor y gestor, más los tokens extra de la carpeta 10. Caducan en
   24 horas. Para renovarlos, repetir el comando y volver a importar el ambiente.
   La clave privada se conserva en `.local-jwt/`, excluido de Git. El servidor solo
   escucha en 127.0.0.1:9090 y solo publica `/jwks.json`; no sirve tokens ni claves privadas.
   `node scripts/postman-jwt.mjs` genera los archivos sin levantar el servidor.

3. En otra terminal, iniciar la app:

   ```sh
   ./mvnw -pl app -am spring-boot:run -Dspring-boot.run.profiles=postman
   ```

   El perfil `postman` acepta exclusivamente el emisor local configurado. Mantiene
   la validación de firma, emisor, vencimiento y las reglas de autorización. También
   configura la base aislada en el puerto `55432` y la API en `8080`. No activarlo
   en despliegues. Si `8080` estuviera ocupado, iniciar con `SERVER_PORT=8082` y cambiar
   `baseUrl` en el ambiente Postman al mismo puerto.

4. Importar estos dos archivos en Postman y seleccionar el ambiente local:

   - `RedSalud-Andina.postman_collection.json`
   - `RedSalud-Andina.local.postman_environment.json`

   Arriba a la derecha elegir **RedSalud Andina - JWT local (24 horas)**. Con *No Environment* la colección se detiene
   con un aviso; el ambiente **Cognito (completar tokens)** trae los tokens vacíos y todo responde 401.

## Ejecutar

### Sin interfaz (Newman)

```sh
scripts/postman-run.sh
```

Ejecuta las carpetas 00 a 10 en orden y sale con error si falla cualquier aserción. Deja un reporte JUnit
en `postman/reports/newman-junit.xml` (excluido de Git). Para una sola carpeta:
`scripts/postman-run.sh postman/RedSalud-Andina.local.postman_environment.json --folder "09 - Conflictos, idempotencia y máquinas de estado (409)"`.
El job `postman` de [ci.yml](../.github/workflows/ci.yml) hace lo mismo en cada pull request.

### En Postman

En Collection Runner ejecutar las carpetas **00 a 10**, en orden, con una iteración. Para la carpeta 06,
apuntar antes Settings → General → Working directory a esta carpeta `postman/`: el archivo que se sube es
[`fixtures/adjunto-prueba.txt`](fixtures/adjunto-prueba.txt).

La colección genera los identificadores y guarda los recursos creados automáticamente. Los tokens se eligen
por petición; no es necesario pegarlos en cada request. El paciente local tiene el mismo `sub` que la variable
de ambiente `patientId`. La primera petición Health reinicia los identificadores del escenario para repetirlo.
Las carpetas 07 a 10 crean sus propios datos, así que también se pueden ejecutar solas. La 06 usa el episodio de la 01: ejecutar antes 00 y 01.
Las pruebas crean datos ficticios en la base de datos configurada y no los eliminan.

### Qué cubre

| Carpeta | Qué prueba |
|---|---|
| 00 - 05 | Escenario principal: salud, sincronización, episodio, agenda, interconsulta completa, receta, legado, auditoría, indicadores, accesos del paciente y monitoreo. Cada respuesta se valida contra su esquema JSON. |
| 06 | Adjuntos: subida idempotente, descarga íntegra, motivo obligatorio, acceso del paciente y de terceros, multipart inválido. |
| 07 | Validación de entrada (400): cuerpos incompletos o mal formados, fechas, UUID, paginación, duraciones, cabecera de motivo y eventos de sincronización inválidos (vuelven como `REJECTED`). |
| 08 | Recursos inexistentes (404), ruta inexistente y método no soportado (405). |
| 09 | Conflictos (409) e idempotencia: reintentos con el mismo id, ids reusados, cupo ya tomado, transiciones de estado inválidas, receta firmada inmutable, last-writer-wins por campo y bloqueo del agregado tras un rechazo. |
| 10 | Matrices de autenticación y autorización: 38 casos 401 (sin token, basura, vencido, otro emisor, otra clave), 56 casos 403 (cada rol fuera de lo suyo, paciente ajeno, médico sin relación de cuidado, especialista no asignado) y 15 casos 200 de contraprueba. Cada caso es un `pm.test`. |

Además, un script a nivel de colección revisa **todas** las respuestas: ningún 5xx, tiempo de respuesta
(< 2 s; < 6 s para el legado), errores en `application/problem+json` con `status` y `detail`, el esquema
`Bearer` en los 401 y respuestas JSON en los 200.

La analítica se actualiza por eventos; si aún no aparecen cifras, volver a consultar.

Los valores de `patientToken`, `ruralDoctorToken`, `specialistToken`, `auditorToken` y `networkManagerToken`
están en el ambiente generado, junto con los tokens extra de la carpeta 10: `otherPatientToken`,
`otherRuralDoctorToken`, `otherSpecialistToken` (especialidad `dermatology`), `noRoleToken`, `expiredToken`,
`foreignIssuerToken` y `foreignKeyToken` (firmado con una clave que el JWKS no publica). También se guardan en
`.local-jwt/tokens.json`, sin versionar. Son credenciales de prueba locales, no de Cognito.

## Usar Cognito real

Iniciar la app con su configuración habitual, sin el perfil `postman`, y configurar
`COGNITO_ISSUER_URI`. Importar `RedSalud-Andina.postman_environment.json` y completar
los cinco tokens con JWT válidos emitidos por ese pool (y, para la carpeta 10, los tokens extra; los casos
cuyo token falte aparecen como omitidos). Completar también `patientId`
con el `sub` del paciente, y `specialty` con la especialidad del especialista.
El token debe incluir los grupos y atributos usados por `CurrentUser`.
El backend no tiene un endpoint de login ni puede emitir un JWT de Cognito sin su proveedor.

Referencia: https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html
