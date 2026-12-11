# NEXORA — Arquitectura AWS

## Contexto y estado

NEXORA gestiona solicitudes de soporte tecnológico. La entrega implementa una SPA, un adaptador REST, una demostración con datos ficticios y el modelo [PostgreSQL](../database/README.md) con auditoría transaccional. La propuesta combina distribución global del frontend con un backend en una región y dos zonas de disponibilidad. La autenticación, el backend, la infraestructura y el despliegue continuo son trabajo futuro.

[Ver el diagrama de arquitectura](architecture-diagram.svg)

![Diagrama AWS con los flujos de datos, autenticación, observabilidad y despliegue](architecture-diagram.svg)

## Arquitectura implementada y modos de ejecución

| Capa | Responsabilidad actual |
| --- | --- |
| `domain/` | Entidad `SupportRequest`, estados, prioridades, validación y reglas de consulta. Es independiente del transporte y de React. |
| `application/` | Casos de uso de listado, detalle, creación y actualización. Depende del dominio y del puerto `SupportRequestRepository`. |
| `infrastructure/` | Repositorio REST con validación Zod de las respuestas y propagación de `AbortSignal`. MSW simula el mismo transporte en la demo y en pruebas. |
| `presentation/` y `shared/` | Rutas, formularios y estado remoto, con utilidades transversales. La presentación consume los casos de uso. [El punto de composición](../src/main.tsx) inyecta el repositorio y activa el mock según el modo. |

- **Demostración.** El desarrollo local y `npm run build:demo` habilitan MSW de forma predeterminada. Los manejadores simulan latencia y errores y guardan las solicitudes ficticias en el navegador, con opción de restablecerlas. El tema y los filtros son preferencias locales.
- **Producción propuesta.** Usar el build normal con `VITE_API_BASE_URL` apuntando al origen HTTPS de la API. Vite excluye en ese build el código de MSW y su worker, incluso si `VITE_DEMO_MODE=true`. El repositorio conservará el contrato de datos e incorporará el token de acceso cuando se implemente la sesión. La demo y producción tendrán orígenes separados. [ADR de separación de modos](adr/0005-demo-production-separation.md)

## Servicios propuestos

| Servicio | Condición | Responsabilidad y motivo |
| --- | --- | --- |
| Amazon S3 privado y CloudFront con OAC | Base | Alojamiento de la SPA y distribución HTTPS con caché. OAC restringe la lectura del origen a la distribución autorizada. |
| Amazon Cognito User Pools | Base | Identidad de operadores, inicio de sesión administrado y emisión de tokens OAuth/OIDC. |
| API Gateway HTTP API y AWS Lambda | Base | Entrada regional con autorización JWT y ejecución bajo demanda de los cuatro endpoints. Una Lambda inicial mantiene juntos el contrato y los casos de uso. |
| Amazon RDS PostgreSQL | Base | Persistencia relacional, restricciones y auditoría que comparte transacción con la solicitud. |
| VPC, subredes privadas y security groups | Base | Conectividad de Lambda a datos y aislamiento de la base. La VPC comprende dos AZ y separa subredes de aplicación y de datos. |
| AWS Secrets Manager y endpoint de interfaz | Base | Credenciales SQL por ambiente y acceso privado desde la VPC mediante PrivateLink. |
| IAM y Amazon CloudWatch | Base | Permisos separados por responsabilidad, registros, métricas y alarmas. |
| RDS Proxy | Condicional | Se evalúa si una prueba de concurrencia muestra presión sostenida sobre conexiones, latencia al adquirirlas o un objetivo de reconexión que justifique su costo. |
| Route 53, NAT y clave KMS administrada por el cliente | Condicional | Route 53 es una opción de DNS. NAT se incorpora si aparece una dependencia que requiere salida pública. Las claves propias se reservan para requisitos de control o cumplimiento. |

## Flujo de extremo a extremo

1. El navegador descarga la SPA por HTTPS desde CloudFront. La distribución consulta S3 con solicitudes firmadas por OAC.
2. La SPA inicia sesión ante Cognito y canjea el código de autorización con PKCE. Envía el token de acceso en `Authorization: Bearer` al origen de la API.
3. API Gateway valida el JWT y el scope de la ruta. Invoca el alias de Lambda y entrega las claims verificadas. La función valida el rol, la entrada y, en una escritura, resuelve el actor de auditoría.
4. Lambda recupera su credencial mediante el endpoint privado de Secrets Manager y opera sobre PostgreSQL con TLS. Las escrituras confirman la solicitud y la auditoría en la misma transacción. Cuando se justifique Proxy, este queda entre Lambda y RDS.
5. Lambda devuelve JSON conforme al contrato actual. El adaptador del navegador valida sus datos y la presentación refleja el resultado, conserva el borrador ante un fallo y actualiza las consultas tras una escritura confirmada.

## Hosting y distribución

Usar el endpoint regional de S3 como origen, con Block Public Access, cifrado de objetos, OAC con firma permanente y una política de lectura limitada al ARN de la distribución. CloudFront termina TLS con un certificado válido y redirige HTTP a HTTPS. Para dominios propios, ACM proporciona el certificado de CloudFront en `us-east-1` y el de API Gateway en la región de la API. [OAC para S3](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html) · [Regiones de certificados para CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cnames-and-https-requirements.html) · [Dominios de HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-custom-domain-names.html)

Una CloudFront Function de solicitud del visitante puede entregar `/index.html` para las rutas de navegación de la SPA, incluidas las rutas de solicitudes y el futuro retorno de OAuth. Se limitará a rutas conocidas y conservará los errores de los archivos estáticos. Los assets con hash tendrán caché larga e inmutable, con un TTL corto para el documento de entrada. La API tendrá un origen HTTPS separado y prescindirá de caché CDN para respuestas operativas. [Reescritura de URL en CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/example_cloudfront_functions_url_rewrite_single_page_apps_section.html)

## Autenticación y autorización

Cognito usará un cliente público por ambiente, con Authorization Code y PKCE `S256`, sin secreto de cliente. La SPA solicitará `openid` y los scopes necesarios para la API. Un cliente OIDC validará `state`, `nonce` y la devolución exacta en HTTPS. Los valores de correlación y el verificador PKCE pueden vivir en `sessionStorage` durante la redirección y se borrarán después. Los tokens se mantendrán en memoria. El token de ID queda reservado al contexto de sesión y la API recibe el token de acceso. Se limpiará el estado al salir y se revocará el token de refresco si se emitió. La vigencia corta del token de acceso acota el intervalo antes de que un JWT ya emitido deje de ser aceptado. [PKCE en Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/using-pkce-in-authorization-code.html) · [Revocación de tokens](https://docs.aws.amazon.com/cognito/latest/developerguide/token-revocation.html)

El autorizador de HTTP API valida firma, emisor, vigencia, audiencia y scopes. Con un token de Cognito sin audiencia de recurso, compara `client_id` con el ID de cliente permitido. Si se habilita una audiencia de recurso, se configurará la audiencia explícita. Lambda exigirá `token_use=access` y aplicará `cognito:groups` sobre las claims del autorizador. El identificador confiable para vincular al operador es `sub` dentro del pool del ambiente. [Autorizador JWT de HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html) · [Validación de JWT de Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-tokens-verifying-a-jwt.html)

| Rutas | Scope requerido | Grupos admitidos |
| --- | --- | --- |
| `GET /support-requests`, `GET /support-requests/{id}` | `nexora/requests.read` | `support_reader`, `support_operator` |
| `POST /support-requests`, `PATCH /support-requests/{id}` | `nexora/requests.write` | `support_operator` |

La propuesta es para una mesa de soporte interna. Estos roles restringen operaciones sobre el conjunto disponible para cada ambiente. El aislamiento entre organizaciones exigiría un modelo adicional y reglas por registro. [ADR de identidad y permisos](adr/0003-cognito-authentication-authorization.md)

## API REST, persistencia y auditoría

- **Lecturas.** Mantener `search`, `status`, `priority`, `sort`, `page` y `pageSize`, con búsqueda por título, descripción y cliente insensible a mayúsculas y tildes. Aplicar filtros y orden antes de paginar. Conservar `items`, `total`, `page`, `pageSize` y `metrics`. `total` se refiere al resultado filtrado y las métricas `total`, `open`, `inProgress` y `completed` al conjunto operativo autorizado. Calcular ambos con la misma instantánea de lectura.
- **Escrituras.** `POST` recibe título, descripción, cliente y prioridad y devuelve la solicitud nueva en `open` con HTTP 201. `PATCH` modifica estado, prioridad o responsable. Los campos omitidos se conservan y `assignedTo: null` retira la asignación. Se mantienen las reglas del [ADR de dominio](adr/0001-support-request-rules.md) y los errores `400`, `404` y `500`. La entrada autenticada puede añadir `401`, `403` y `429` del gateway.
- **Mapeo y catálogos.** Los valores de texto de `customer` y `assignedTo` se resuelven contra los catálogos antes de escribir las FK. Se propone aprovisionar los catálogos de producción por un flujo administrativo y resolver por nombre recortado con coincidencia única. Un nombre desconocido o ambiguo devuelve `400`. La demo admite texto ficticio libre. La respuesta proyecta los nombres vigentes, omite `assignedTo` si está ausente y emite fechas ISO 8601. `due_at` permanece en el esquema SQL.
- **Auditoría.** Un operador se vinculará a `support_users.code` mediante la clave `cognito:<sub>` del pool confiable del ambiente. Una escritura sin ese vínculo devuelve `403`. El servidor fija el actor y `updated_at` en la misma sentencia. Los triggers del [esquema](../database/schema.sql) registran la instantánea y cualquier fallo revierte la escritura. La API responde después del commit. El contrato actual carece de idempotencia distribuida y de control optimista de versiones. Un fallo tras el commit puede dejar un resultado incierto y requiere consultar el estado antes de volver a escribir.

La Lambda propuesta tendrá adaptador HTTP, casos de uso y repositorio PostgreSQL con límites claros. La [forma REST del cliente](../src/infrastructure/http/support-request-contract.ts) y el modelo [relacional](../database/README.md) fijan los puntos de integración.

## Red y protección de secretos

- Lambda conserva su ejecución regional y usa interfaces de red en subredes privadas de aplicación de dos AZ. RDS usa un grupo de subredes aisladas en ambas AZ y queda sin acceso público. La entrada a RDS en TCP 5432 se limita al security group de Lambda en modo directo o al del Proxy cuando se active. La salida de Lambda se limita al destino SQL y al endpoint de Secrets Manager en HTTPS. API Gateway invoca Lambda mediante permisos del servicio y la función carece de reglas de entrada desde Internet. [Redes VPC para Lambda](https://docs.aws.amazon.com/lambda/latest/dg/configuration-vpc.html) · [Endpoint privado de Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/vpc-endpoint-overview.html)
- Administrar secretos por ambiente en Secrets Manager. El rol de Lambda concederá solo las operaciones de red y logs necesarias, `secretsmanager:GetSecretValue` sobre el secreto del ambiente y permisos KMS cuando la clave lo requiera. Separar el escritor SQL, el propietario del esquema y el rol de migración. Probar la rotación, la renovación de la caché del secreto y la reconexión. Mantener secretos fuera de las variables públicas del frontend, de los logs y de los artefactos.
- Aplicar TLS con validación del certificado y del nombre del servidor entre el backend y PostgreSQL, incluidos los tramos del Proxy si se usa. Cifrar los objetos de S3, el almacenamiento de RDS y los respaldos en reposo. Restringir también el rol de despliegue a su ambiente y el permiso de invocación al gateway correspondiente. [TLS para RDS PostgreSQL](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.SSL.html) · [Cifrado de RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Overview.Encryption.html)
- Configurar CORS con el origen exacto de la SPA por ambiente, métodos `GET`, `POST` y `PATCH`, y cabeceras `Authorization` y `Content-Type`. API Gateway atenderá el preflight y las solicitudes usarán bearer tokens, sin cookies de la API. Mantener la autorización de cada ruta independiente de CORS. [CORS en HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html)
- Aplicar límites de tamaño, validación en servidor, SQL parametrizado y listas permitidas de ordenamiento. Renderizar texto de usuarios como texto y validar una Content Security Policy en modo de reporte antes de hacerla obligatoria. Incorporar cabeceras de seguridad HTTPS, políticas contra incrustación, cuotas y throttling por ruta y revisión de dependencias. La protección de datos se aplica en la API aunque la SPA sea públicamente descargable.

## Observabilidad y operación

CloudWatch recogerá logs de acceso del gateway y registros estructurados de Lambda con identificador de solicitud, operación, resultado y duración. Excluir tokens, credenciales, descripciones y cuerpos. Mantener el historial SQL como registro de negocio y los logs como diagnóstico operativo. Vigilar respuestas 5xx y latencia en API, errores y throttles de Lambda, conexiones, CPU y almacenamiento en RDS. Si se activa Proxy, observar sus conexiones a la base y latencia de adquisición. Definir retención y destinatarios de alertas por ambiente. Los umbrales se fijarán después de medir la carga.

## Ambientes, disponibilidad y capacidad

| Ambiente | Diseño | Disponibilidad y recuperación |
| --- | --- | --- |
| Desarrollo | Vite, MSW y PostgreSQL local cuando se necesite verificar SQL. Datos ficticios. | Reinicio desde semilla. El ciclo diario puede ejecutarse de forma local. |
| QA o staging | Orígenes, pool, rol, secretos y base propios. Preferir cuenta separada de producción y datos ficticios. | RDS Single-AZ para controlar costo. Como punto de partida, siete días de backups y pruebas de restauración. Ensayar Multi-AZ si se necesita verificar failover antes de promover. |
| Producción | Cuenta aislada de no producción, distribución, API, pool, VPC y secretos propios. | RDS Multi-AZ con escritor y standby síncrono en otra AZ. Como punto de partida, 14 días de backups con recuperación a un punto en el tiempo. Probar restauración y conmutación antes de definir objetivos de recuperación. |

Single-AZ reduce el costo en QA a cambio de mayor interrupción potencial. En producción el standby facilita el failover y se reserva para alta disponibilidad. La restauración a un punto en el tiempo crea otra instancia y requiere validar los datos y reorientar el backend. El diseño cubre fallos de zona dentro de una región. Los objetivos RPO y RTO, y una estrategia multirregión si se exige, dependen de pruebas y necesidades operativas. [RDS Multi-AZ con standby](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZSingleStandby.html) · [Restauración a un punto en el tiempo](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html)

Lambda escalará bajo demanda dentro de una concurrencia reservada. Partir de un pool reutilizable de una conexión por entorno de ejecución y calcular el techo inicial dividiendo el presupuesto de conexiones del backend entre el máximo del pool. Descontar primero el margen para administración y migraciones. Validar el límite en pruebas, incluidas las conexiones ociosas, y acotar los tiempos de conexión y consulta. Si la carga requiere Proxy, medir reutilización, sesiones fijadas y reconexión tras un failover. Las escrituras inciertas se reconcilian antes de reintentarlas. [Concurrencia reservada](https://docs.aws.amazon.com/lambda/latest/dg/configuration-concurrency.html) · [Lambda y RDS](https://docs.aws.amazon.com/lambda/latest/dg/services-rds.html) · [ADR de persistencia](adr/0004-postgresql-connection-management.md)

## CI/CD propuesto

El [workflow actual](../.github/workflows/ci.yml) ejecuta lint, typecheck, pruebas con cobertura y ambas compilaciones en Node.js `20.19.3`. Comprueba la separación del worker y publica el reporte de cobertura. La ampliación de despliegue se incorporaría después de implementar el backend y su infraestructura.

1. Verificar código, contrato REST y esquema en CI. Construir artefactos identificados por revisión, con configuración pública para el ambiente y una comprobación que excluya el worker de demo del paquete desplegable.
2. Desde un job de despliegue, federar GitHub Actions con AWS STS mediante OIDC. Dar `id-token: write` solo a ese job y restringir la confianza IAM a `aud=sts.amazonaws.com` y al `sub` exacto de repositorio y ambiente. Usar ramas protegidas y aprobación del ambiente de producción. Los roles reciben credenciales temporales y permisos específicos sobre sus artefactos y destinos. [GitHub Actions con OIDC en AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)
3. Publicar assets con hash en S3 y actualizar `index.html` al final. Invalidar solo el documento de entrada cuando corresponda. Publicar una nueva versión de Lambda y promover su alias después de verificar staging. Ejecutar futuras migraciones versionadas desde una tarea privada autorizada, con un rol SQL separado y conectividad VPC.
4. Probar acceso directo a rutas de la SPA, autenticación, autorización y operaciones REST tras la promoción. Para revertir, recuperar el documento y assets compatibles del frontend y mover el alias a la versión anterior. Diseñar las migraciones para convivencia entre versiones y ensayar restauración de datos.

## Costos, compromisos y limitaciones

RDS tiene un costo base por instancia y almacenamiento. Multi-AZ añade capacidad de respaldo y las copias, I/O y transferencias pueden sumar cargos según configuración. RDS Proxy y los endpoints privados añaden costo propio. Si la salida pública resulta necesaria, incorporar al cálculo el costo de NAT. CloudFront y S3 dependen de transferencias, solicitudes y almacenamiento. API Gateway y Lambda dependen de solicitudes y Lambda también de duración y memoria. Incluir usuarios activos en Cognito, volumen y retención en CloudWatch y secretos, rotación y llamadas en Secrets Manager. [Precios de RDS PostgreSQL](https://aws.amazon.com/rds/postgresql/pricing/) · [Precios de servicios AWS](https://aws.amazon.com/pricing/)

S3 y Lambda reducen la operación de servidores a cambio de límites de plataforma, arranques en frío y dependencia de servicios administrados. RDS mantiene las garantías relacionales y exige controlar conexiones, dimensionamiento y migraciones. La estimación requiere una región, volumen de solicitudes, usuarios, tráfico, logs y retención medidos. La salida a producción requiere implementar la sesión OIDC, el manejo de errores de autenticación y cuotas en la SPA, el backend, el aprovisionamiento seguro, las migraciones y las pruebas operativas.

## Registros de decisión

- [ADR 0002. Arquitectura serverless](adr/0002-aws-serverless-architecture.md)
- [ADR 0003. Autenticación y autorización](adr/0003-cognito-authentication-authorization.md)
- [ADR 0004. Persistencia y conexiones](adr/0004-postgresql-connection-management.md)
- [ADR 0005. Separación entre demo y producción](adr/0005-demo-production-separation.md)
