# Estado de cuentas y sincronización

La versión actual es **local-first**: cada perfil, avatar, cuartel y ajuste se guarda
en el navegador del dispositivo donde se crea. El historial de misiones se guarda en
la carpeta `datos/` del servidor que ejecuta la persona. No hay telemetría ni
recopilación central de datos.

La intención del proyecto es añadir cuentas con base de datos para que la misma
persona pueda abrir su perfil en ordenador y móvil. Ese backend requiere un entorno
de servicio administrado. La activación se intentó durante esta sesión, pero el
servicio respondió que sus recursos están temporalmente agotados. Por eso **no se
activó ninguna cuenta en la nube** y no se debe afirmar que la sincronización ya
está operativa.

Cuando el servicio vuelva a estar disponible, el siguiente paso será:

1. Activar el entorno de la aplicación.
2. Añadir `auth` para registro e inicio de sesión.
3. Añadir `database` con una tabla de perfiles por usuario.
4. Migrar el perfil local al registro remoto con el consentimiento del usuario.
5. Actualizar `docs/PRIVACIDAD.md` antes de manejar datos fuera del equipo.

Hasta entonces, el proyecto es seguro para uso personal y para publicarse con las
claves de cada usuario, pero la sincronización entre dispositivos sigue pendiente.
