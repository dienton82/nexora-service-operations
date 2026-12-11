# ADR 0003. Autenticación y autorización con Cognito

**Estado:** propuesta.

## Contexto

La SPA será accesible por HTTPS y la API necesita verificar la identidad del operador y distinguir lectura de escritura. El historial requiere vincular cada escritura con un actor de PostgreSQL.

## Decisión

Usar un User Pool y un cliente público por ambiente con Authorization Code y PKCE `S256`. API Gateway exige un token de acceso válido y un scope por ruta. Lambda aplica los grupos de lectura y operación y resuelve el actor a partir de la identidad verificada. Los tokens se conservan en memoria y las devoluciones se permiten solo en las URL registradas.

## Alternativas y consecuencias

Un autorizador Lambda podría centralizar políticas más complejas con un componente adicional. Un backend para la SPA con sesión en cookie limitaría la exposición de tokens al navegador y añadiría infraestructura y controles CSRF. El diseño elegido mantiene el cliente público y exige controles XSS, vigencia corta del token y una nueva autenticación si se pierde el estado local. La revocación inmediata de un JWT ya emitido requeriría un control adicional. [Autenticación y autorización](../architecture.md#autenticación-y-autorización)
