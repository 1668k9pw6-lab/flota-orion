# Política de privacidad

Última actualización: 2026-12-11

BASE AURORA / Flota ORION es una aplicación **local-first**: funciona en tu propio
ordenador y usa tus propias claves de API. En esta versión no hay cuentas en la nube,
no hay analítica y el proyecto no recopila datos personales de forma centralizada.

## 1. Quién controla tus datos

La persona que instala y ejecuta la aplicación controla su propia instancia. El
proyecto no actúa como proveedor de servicios ni recibe tus datos: solo entrega el
código.

## 2. Datos que se guardan en tu dispositivo

| Dato | Dónde se guarda | Para qué sirve |
|---|---|---|
| Perfiles, nombre, avatar, capitán y cuartel | `localStorage` del navegador | Conservar tu personalización y tu sesión local |
| PIN de perfil | Hash simple en `localStorage` | Evitar aperturas accidentales en el mismo navegador; **no es autenticación criptográfica** |
| Tokens de acceso local | `localStorage` / URL local | Autorizar las llamadas a tu servidor local |
| Preferencias de interfaz | `localStorage` / `datos/ajustes.json` | Recordar sonido, tema y ajustes |
| Historial de misiones y eventos | `datos/` en tu ordenador | Mostrar el historial y continuar misiones |
| Claves de API | `.env` o `datos/proveedores.json` | Llamar a los proveedores que tú elijas |
| Adjuntos y capturas | `datos/preparados/` y `datos/capturas/` | Procesar archivos que tú aportas |

`datos/`, `.env`, `capturas/` y los archivos temporales están excluidos de Git.

## 3. Datos que salen de tu equipo

La aplicación envía el texto de tus órdenes, los archivos que adjuntas y el contexto
necesario al proveedor de IA que configures. Cada proveedor aplica su propia política
de privacidad. Revisa sus condiciones antes de pegar información confidencial.

No se envían datos a servidores del proyecto. No hay pixel de seguimiento, analítica
externa ni telemetría.

## 4. Permisos locales

Los agentes pueden listar, leer y buscar archivos solo dentro de la carpeta `datos/`
de la instalación y de los adjuntos de la misión. Las herramientas de diagnóstico son
de solo lectura. Las capturas de pantalla solo se toman cuando una misión lo pide.
Toda la actividad queda registrada en `datos/auditoria.log`.

## 5. Retención y borrado

Los datos permanecen hasta que los borras. Para eliminarlos:

1. Menú ⚙ → **Cambiar de perfil** y elimina o sobrescribe el perfil local.
2. Borra los datos del sitio desde las herramientas del navegador para limpiar
   `localStorage` y la caché del service worker.
3. Detén el servidor y elimina la carpeta `datos/` si quieres borrar historial,
   claves guardadas desde la interfaz, adjuntos y capturas.
4. Elimina `.env` si contiene tus claves.

## 6. Menores

La aplicación no está dirigida a menores de 13 años. No recopila datos de menores
conscientemente.

## 7. Cambios

Si en el futuro se activa un servicio con cuentas o sincronización, esta política se
actualizará antes de recopilar o almacenar datos fuera de tu equipo.

## 8. Contacto

Usa el canal de incidencias del repositorio donde obtuviste el proyecto. No incluyas
claves de API ni información confidencial en un informe público.
