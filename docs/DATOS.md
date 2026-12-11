# Tratamiento de datos y seguridad

Este documento complementa la política de privacidad con detalles técnicos.

## Inventario

| Categoría | Origen | Almacenamiento | Transmisión |
|---|---|---|---|
| Perfil local | Usuario | `localStorage` | Ninguna |
| PIN | Usuario | Hash FNV de 4 dígitos en `localStorage` | Ninguna |
| Preferencias | Usuario | `localStorage` / `datos/ajustes.json` | Ninguna |
| Órdenes y archivos | Usuario | `datos/` temporalmente | Proveedor de IA configurado |
| Historial de misiones | Motor | `datos/historial.json` | Ninguna |
| Claves de API | Usuario | `.env` / `datos/proveedores.json` | Solo al proveedor correspondiente |
| Auditoría | Herramientas locales | `datos/auditoria.log` | Ninguna |

## Bases de la legalidad

- Ejecución del servicio solicitado por el usuario: guardar perfil, preferencias e
  historial local para que la aplicación funcione.
- Consentimiento del usuario: conectar una API externa, adjuntar archivos y permitir
  herramientas locales.

## Destinatarios

Solo el proveedor de IA seleccionado recibe el contenido necesario para procesar la
misión. No hay destinatarios adicionales ni cesiones de datos.

## Retención

Hasta que el usuario borre el perfil, los archivos locales o la instalación. La
aplicación no define plazos automáticos de borrado.

## Medidas técnicas

- El token de acceso local es opcional y se recomienda en redes compartidas.
- Las rutas accesibles por herramientas están limitadas a `datos/` y adjuntos.
- Las claves están fuera del repositorio y se excluyen mediante `.gitignore`.
- Los perfiles usan `localStorage`; el PIN no sustituye a una cuenta segura.
- No se usa analítica, cookies de terceros ni telemetría.

## Derechos

Según la jurisdicción, puedes solicitar acceso, rectificación, supresión,
limitación, portabilidad u oposición. Como no existe un servidor central, puedes
ejercerlos directamente borrando o exportando tus propios archivos locales.

## Incidentes

Si crees que una clave o un token quedó expuesto, revócalo en el proveedor, genera
uno nuevo y elimina el valor anterior de `.env`, `datos/` y el historial de Git.
