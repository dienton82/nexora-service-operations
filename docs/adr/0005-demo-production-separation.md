# ADR 0005. Separación entre demostración y producción

**Estado:** separación de compilaciones implementada y orígenes de despliegue propuestos.

## Contexto

La demostración usa MSW, persistencia en el navegador y un worker de su propio origen. El repositorio REST ya permite configurar un destino externo. Un origen compartido o un artefacto de demo en producción podría dejar activo un worker con alcance sobre las peticiones reales.

## Decisión

Conservar una compilación y un origen propios para la demo. Construir el artefacto de producción con el mock explícitamente desactivado, una API HTTPS configurada y una comprobación que excluya el worker de demo. Los datos ficticios y su opción de restablecimiento pertenecen a la demo y a pruebas. La autenticación propuesta modifica la integración con el cliente, mientras que ambos modos conservan el contrato de solicitudes.

## Alternativas y consecuencias

Un interruptor de modo en un binario compartido facilitaría una única publicación, con mayor riesgo de mezclar workers y datos de sesión. Los artefactos y orígenes separados permiten verificar que producción contacta al backend, al costo de mantener configuraciones por ambiente. [Modos de ejecución](../architecture.md#arquitectura-implementada-y-modos-de-ejecución)
