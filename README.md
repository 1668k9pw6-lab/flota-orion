# BASE AURORA · Flota ORION

Base naval de agentes digitales. Un buque en corte transversal, tres cubiertas y una
tripulación de agentes de IA que planifica, se reparte el trabajo y entrega informes.

Cada agente tiene su puesto, su carácter y su memoria. El Almirante recibe la misión,
convoca al estado mayor, reparte tareas y consolida el resultado.

**Trae tu propia API.** El proyecto no incluye claves ni las necesita: cada persona
conecta la suya (OpenRouter, OpenAI, Groq, DeepSeek, Gemini, Mistral, Together o un
modelo local con Ollama) y paga solo su consumo.

---

## Qué hay dentro

| Capa | Archivo | Qué hace |
|---|---|---|
| Servidor | `servidor.js` | HTTP + SSE, sirve la interfaz y expone la API |
| Motor | `motor.js` | Agentes, misiones, herramientas reales, memoria |
| Proveedores | `proveedores.js` | Pool de APIs y claves con failover automático |
| Datos | `db.js` | Historial de misiones y eventos |
| Mapa | `public/base.js` | Buque isométrico en corte, 11 salas, 3 cubiertas |
| Interfaz | `public/base-ui.js` | HUD, roster, centro de misiones, paneles |
| Voces | `public/voz.js` | Diálogo de la tripulación, sin repetición |
| Perfil | `public/perfil.js` | Acceso, bienvenida, avatar, capitán y cuartel |
| Ajustes | `ajustes.js` | Preferencias y permisos persistentes |
| Tareas | `tareas.js` | Tareas repetitivas, programadas y cron |
| Código/PC | `herramientas-pc.js` | Crear/editar archivos con permiso, backup y auditoría |
| Escritorio | `electron/main.js` | Ventana nativa que levanta el servidor local |
| Android | `android/` | Contenedor WebView configurable |

### La tripulación

| Agente | Puesto | Especialidad |
|---|---|---|
| ALMIRANTE | Puente de mando | Mando, planificación y reparto de tareas |
| NAVEGANTE | Hangar | Investigación, búsqueda y verificación de fuentes |
| INGENIERO | Sala de máquinas | Código, archivos, sistema y automatización |
| COMUNICACIONES | Comunicaciones | Redacción, formato y publicación |
| INTENDENCIA | Munición | Registro, inventario y auditoría de datos |
| VIGÍA | Torre | Monitoreo, cambios y alertas |
| HACKER | Bóveda de datos | Seguridad ofensiva, OSINT y análisis de fugas |

---

## Requisitos

- **Node.js 18 o superior** (probado en 22.x). Sin dependencias nativas.
- Una clave de API de algún proveedor compatible con OpenAI, **o** Ollama local.
- Navegador moderno.

---

## Instalación

```bash
git clone <tu-repo> flota-orion
cd flota-orion
npm install          # solo instala "ws"
cp .env.publico .env # plantilla de configuración
npm start
```

En Windows también puedes hacer doble clic en **`INICIAR-FLOTA.bat`**: arranca el
servidor y abre el navegador. La ventana negra tiene que quedar abierta.

Abre `http://127.0.0.1:4719`. Al arrancar, la consola imprime también el enlace
para el móvil.

La primera vez verás la pantalla de **acceso al cuartel**. Ahí puedes entrar de
cinco maneras:

| Forma | Qué necesitas |
|---|---|
| **Google** | Una cuenta de Google (necesita Firebase configurado) |
| **Correo** | Correo y contraseña, o un enlace mágico al buzón |
| **Teléfono** | Un número con prefijo internacional (`+57 300 123 4567`) y un SMS |
| **Usuario** | Un alias y una contraseña (se guarda como `usuario@aurora.local`) |
| **Invitado** | Nada: entras al instante, sin cuenta y sin guardar nada |

Si no has configurado Firebase, la app funciona en **modo local**: solo perfiles
en este navegador. Con Firebase configurado, el cuartel se guarda en la nube y
puedes entrar desde el móvil o desde otro equipo. La guía completa está en
**[docs/FIREBASE.md](docs/FIREBASE.md)**.

Si eliges **crear perfil local**, el asistente te guiará en seis pasos:

1. **Bienvenida** — tu nombre y un PIN opcional de 4 dígitos.
2. **Tripulación** — elige un grupo precreado o crea agentes desde cero.
3. **Agentes** — nombre, rol y especialidad (hasta 7).
4. **Tu avatar** — hombre o mujer, piel, pelo, corte, uniforme y color de mando.
5. **Tu capitán** — nombre y aspecto del agente que recibe tus órdenes.
6. **Tu cuartel** — nombre, lema, emblema y color principal de la base.

En modo local todo se guarda en `localStorage` en tu navegador: el PIN solo evita
que otra persona abra tu perfil en **ese mismo equipo** (no es seguridad
criptográfica). Para usar la API, entra después en ⚙ → **API de IA**.

Antes del acceso se muestra una **presentación cinematográfica** con radar, flota y
secuencia de arranque. Se puede saltar o avanza sola; solo aparece la primera vez.

El mismo acceso y el mismo asistente aparecen en el móvil, con controles adaptados
a pantalla estrecha. Los perfiles se guardan por navegador/dispositivo. Con
Firebase activado, el mismo acceso funciona en cualquier equipo y el cuartel se
sincroniza solo (ver [docs/FIREBASE.md](docs/FIREBASE.md)).

---

## Escuadrones incluidos

| Grupo | Para qué sirve |
|---|---|
| Tripulación clásica | El equipo naval original: mando, rumbo, máquinas, señales, registro y vigilancia |
| Exploradores | Investigación, fuentes, informes y seguimiento de cambios |
| Estado Mayor | Planificación, números, clientes, operaciones y auditoría |
| Taller Creativo | Copy, referencias, producción y revisión de estilo |
| Brigada Técnica | Código, QA, documentación y despliegue |

Puedes volver a cualquier paso desde ⚙ → **Mi perfil y cuartel**, y repetir la
guía con ⚙ → **Ver tutorial**. ⚙ → **Cambiar de perfil** vuelve al acceso.

---

## Conectar tu API

Hay dos caminos y hacen lo mismo.

### 1. Desde la interfaz (recomendado)

Menú ⚙ → **API de IA** → eliges proveedor, pegas la clave y pulsas **GUARDAR Y PROBAR**.
La clave se guarda en `datos/proveedores.json`, que está fuera de git.

Dónde conseguir una:

| Proveedor | Enlace | Nota |
|---|---|---|
| OpenRouter | https://openrouter.ai/keys | Una clave da acceso a cientos de modelos y tiene capa gratuita |
| Groq | https://console.groq.com/keys | Muy rápido, capa gratuita amplia |
| DeepSeek | https://platform.deepseek.com/api_keys | Muy económico |
| Gemini | https://aistudio.google.com/apikey | Capa gratuita, endpoint compatible con OpenAI |
| OpenAI | https://platform.openai.com/api-keys | De pago por uso |
| Mistral | https://console.mistral.ai/api-keys | Capa gratuita limitada |
| Together | https://api.together.xyz/settings/api-keys | Modelos abiertos alojados |
| Cerebras | https://cloud.cerebras.ai | Inferencia muy rápida, capa gratuita |
| xAI (Grok) | https://console.x.ai | Grok, de pago por uso |
| Ollama | https://ollama.com | Local, sin clave y sin costo |

### 2. Por variables de entorno

En `.env`:

```env
OPENROUTER_API_KEYS=TU_CLAVE_AQUI,TU_CLAVE_DE_RESPALDO_AQUI
GROQ_API_KEYS=TU_CLAVE_GROQ_AQUI
OLLAMA_MODEL=llama3.1
FLOTA_PRESUPUESTO_DIARIO=1
```

Varias claves van separadas por coma.

---

## Varias APIs con relevo automático

Es la pieza central para que esto lo pueda usar cualquiera.

- Puedes declarar **varios proveedores** y **varias claves por proveedor**.
- El orden de la lista es la prioridad: se usa el primero que esté sano.
- Dentro de un proveedor se reparte la carga entre claves (la menos usada primero).
- Si una clave responde **402 / 429 / cuota agotada**, se marca hasta su hora de
  reinicio y **entra la siguiente sin cortar la misión**.
- Si una clave es inválida (**401 / 403**), se retira seis horas.
- Si el modelo falla o responde vacío, se reintenta y luego se pasa al siguiente
  proveedor.
- Si no queda ninguna viva, la misión se detiene con un mensaje claro y la hora de
  reinicio, no con un error técnico.

El estado se ve en el panel: cada clave muestra usos, estado (`ok`, `sin-probar`,
`con-error`, `agotada`) y cuándo se reinicia. El botón **probar** hace una llamada
real de un token para verificar que responde.

---

## Abrir en el móvil

El teléfono tiene que estar **en la misma Wi-Fi** que el equipo.

1. Arranca con `INICIAR-FLOTA.bat` (o `npm start`).
2. En la consola aparecen dos enlaces: uno para el equipo y otro para el móvil.
3. O entra en la app → menú ⚙ → **Abrir en el móvil** → copiar el enlace.

Si el teléfono no carga:

- Que no esté en datos móviles.
- Que la ventana del servidor siga abierta.
- Ejecuta **`PERMITIR-MOVIL.bat`** (pide permisos de administrador) para abrir el
  puerto 4719 en el firewall de Windows.
- Algunos routers aíslan los dispositivos entre sí. Si es el caso, activa el
  hotspot del PC y conecta el teléfono a esa red.

El enlace lleva el token incluido. No lo compartas fuera de tu red.

---

## App de escritorio (Windows)

La app de escritorio levanta el servidor local en un puerto libre y abre una ventana
nativa. No escucha en la red: usa solo `127.0.0.1`.

```bash
npm install
npm run desktop        # probar sin instalar
npm run build:desktop  # generar instalador y portable en dist/
```

Salidas en `dist/`:

- `BaseAurora-1.1.0-Setup-x64.exe` — instalador con acceso directo.
- `BaseAurora-1.1.0-Portable-x64.exe` — versión portable, sin instalación.

No hay firma digital: Windows puede mostrar el aviso de “editor desconocido” la
primera vez. Es normal en compilaciones locales.

Notas técnicas del empaquetado:

- `asar` está desactivado a propósito. Con asar activo, el binario renombrado
  (`Base Aurora.exe`, con espacio en el nombre) no puede relanzarse a sí mismo como
  Node en Windows y el servidor interno nunca arranca.
- `build.extraFiles` copia `electron.exe` junto a la app. El contenedor lanza ese
  binario para el servidor local y deja `Base Aurora.exe` solo como ventana.
- Si lanzas la app desde una terminal que tenga `ELECTRON_RUN_AS_NODE=1`,
  `electron/main.js` lo elimina al arrancar; sin eso Electron correría como Node
  puro y la ventana no aparecería.
- La traza de arranque se escribe en `%TEMP%\aurora-escritorio.log`. Si la app no
  abre, revisa ese archivo primero.

---

## APK para Android

El APK es un contenedor WebView. **No incluye el servidor**: se conecta a la base
que tengas en tu PC o a un enlace público. Al abrirlo por primera vez pide la URL,
por ejemplo `http://192.168.1.10:4719/`. El menú permite cambiar el servidor,
recargar y salir.

```bash
bash android/build-apk.sh
```

Requiere Android SDK con `platforms/android-*` y `build-tools/*`, plus JDK 17.
Salida: `dist/BaseAurora-1.1.0.apk`.

El script usa `aapt2`, `javac`, `d8`, `zipalign` y `apksigner`; no necesita Android
Studio ni Gradle. Genera un keystore local en `android/keystore/` (fuera de git).

Para que el móvil entre, el PC debe arrancar con `FLOTA_BIND=0.0.0.0` (o con
`INICIAR-FLOTA.bat`) y el teléfono estar en la misma Wi-Fi. Si usas `FLOTA_TOKEN`,
añade `?token=TU_TOKEN` a la URL guardada en la app.

## Uso

- **Barra de tareas** — escribe en la caja inferior y pulsa ➤ (o Enter). El Almirante
  planifica, asigna entre 2 y 4 agentes y ellos se pasan el relevo. El botón ＋ adjunta
  fotos, PDF, CSV o logs, y ⋯ abre las opciones avanzadas con subtareas.
- **Ficha del comandante** — pulsa tu retrato arriba del roster para cambiar avatar,
  capitán o cuartel.
- **Ficha de agente** — nivel, experiencia, historial, memoria, evolución, relaciones
  y orden directa. Cada misión suma XP y los ascensos se muestran en la tripulación.
- **◷ Tareas programadas** — menú ⚙ → **Tareas programadas**. Misiones u órdenes
  directas cada X minutos/horas, a una hora diaria, en días concretos, con cron de
  5 campos o una sola vez. Puedes pausarlas, editarlas, ejecutarlas ahora y ver su
  historial. Se ejecutan aunque tengas la interfaz cerrada; el servidor debe estar activo.
- **Canal del equipo** — hablas con toda la tripulación sin lanzar una misión.
- **Historial** — informes guardados, con la opción de continuar la misión anterior.
- **Vida autónoma** — sin misión activa, la tripulación come, duerme, patrulla y
  conversa. Las conversaciones dependen de la relación entre agentes.
- **Mapa** — arrastra para mover, rueda o +/− para acercar, doble clic para centrar,
  “IR A SALA” para saltar a un compartimento.

---

## Herramientas reales de los agentes

Los agentes no solo escriben: pueden leer y, **si tú lo autorizas**, crear o modificar archivos.

- Listar, leer y buscar dentro de `datos/` y de los archivos adjuntos.
- Diagnóstico de sistema de solo lectura (`tasklist`, `ipconfig`, `systeminfo`,
  `get-service`…), con lista blanca y auditoría.
- Capturas de pantalla cuando el encargo lo pide.
- `pc_listar`, `pc_leer`, `pc_crear` y `pc_editar`, activos solo desde
  **Ajustes → PERMISO DE CÓDIGO / PC**.

### Niveles de permiso de código

| Nivel | Alcance |
|---|---|
| `off` | Sin acceso. Es el valor por defecto. |
| `workspace` | Solo `espacio-trabajo/`. Recomendado para empezar. |
| `proyecto` | Raíz del proyecto, excluyendo `.env`, `datos/`, `.git`, dependencias y compilaciones. |
| `pc` | Proyecto, espacio de trabajo y las rutas extra de `FLOTA_RUTAS_PERMITIDAS`. |

Antes de escribir, el agente debe leer el archivo. Cada escritura crea un backup en
`datos/backups/` y queda registrada en `datos/auditoria.log`. Las herramientas de
código **no borran archivos ni ejecutan comandos**. Nada destructivo.

Las tareas programadas usan las mismas herramientas con el permiso que esté activo
en ese momento.

---

## Configuración

`.env`:

| Variable | Por defecto | Qué hace |
|---|---|---|
| `PORT` | `4719` | Puerto |
| `FLOTA_BIND` | `127.0.0.1` | Interfaz de red. `0.0.0.0` la abre a tu red local (necesario para el móvil) |
| `FLOTA_TOKEN` | vacío | Si se define, la API exige `?token=...` |
| `FLOTA_PRESUPUESTO_DIARIO` | `1` | Tope de gasto diario en USD. `0` = sin tope |
| `FLOTA_RUTAS_PERMITIDAS` | vacío | Rutas extra para el permiso `pc`, separadas por `;` o `,` |
| `FLOTA_INTERVALO_TAREAS` | `10000` | Cada cuántos milisimos se revisan las tareas programadas |

---

## Seguridad

- Las claves **nunca** están en el repositorio. `.env` y `datos/` están en `.gitignore`.
- `datos/proveedores.json` se crea con permisos restringidos cuando el sistema lo permite.
- Si `FLOTA_TOKEN` está vacío y `FLOTA_BIND` es `127.0.0.1`, solo tu equipo puede entrar.
- No expongas el puerto a internet sin poner `FLOTA_TOKEN`.
- Los perfiles y sus PIN viven en `localStorage`: Son comodidad, no autenticación
  de servidor. Si necesitas usuarios reales, añade un backend de identidad.

Si alguna vez subiste una clave por error: **revócala y genera otra**. Borrar el
archivo no basta, queda en el historial de git.

---

## Estructura

```
flota-orion/
├── servidor.js          # HTTP, SSE y API
├── motor.js             # agentes, misiones, herramientas
├── proveedores.js       # pool de APIs con failover
├── db.js                # historial
├── tareas.js            # tareas programadas y repetitivas
├── herramientas-pc.js   # lectura/escritura de archivos con permiso
├── ajustes.js           # preferencias
├── sistema.js           # diagnóstico del equipo
├── imagen.js            # procesado de imágenes
├── electron/
│   └── main.js          # contenedor de escritorio
├── android/
│   ├── AndroidManifest.xml
│   ├── build-apk.sh     # APK sin Gradle
│   └── app/             # WebView de la app móvil
├── build/
│   └── icon.png|.ico    # iconos de la app
├── public/
│   ├── index.html
│   ├── base.css
│   ├── base.js          # el buque en corte
│   ├── base-ui.js       # HUD y paneles
│   ├── avatares.js      # sprites de la tripulación
│   ├── voz.js           # diálogo
│   ├── audio.js         # sonido
│   └── sw.js            # service worker
├── datos/               # estado local (fuera de git)
├── .env.publico         # plantilla de configuración
└── README.md
```

---

## Problemas frecuentes

**“Todas las claves fallaron o agotaron su cuota.”**
Es el límite del proveedor, no del programa. Añade otra API en el panel, o espera la
hora de reinicio que indica el mensaje.

**“No hay ninguna API conectada.”**
El panel API de IA se abre solo al arrancar. Si lo cerraste: menú ⚙ → API de IA.

**El puerto está ocupado.**
```bash
PORT=4720 npm start
```

**La interfaz se ve vieja después de actualizar.**
Recarga con `Ctrl + F5`. El service worker guarda versiones anteriores.

**La app de escritorio no abre ninguna ventana.**
Revisa `%TEMP%\aurora-escritorio.log`. Las causas habituales son una instancia
anterior abierta (el bloqueo de instancia única la cierra) o un antivirus que
retiene `Base Aurora.exe`. La app usa software rendering para funcionar en equipos
sin GPU compatible.

**Error `Sandboxed processes cannot read ...\Programs\Base Aurora`.**
Es un permiso ACL de Windows en la carpeta de instalación, no un fallo del código.
Se corrige una vez con (PowerShell o Símbolo del sistema):
```cmd
icacls "%LOCALAPPDATA%\Programs\Base Aurora" /grant "*S-1-15-2-1:(OI)(CI)(RX)"
```
Después vuelve a abrir la app. En este equipo ya está aplicado.

**Los modelos `:free` de OpenRouter dicen `free-models-per-day`.**
Es un límite diario compartido, aunque la clave tenga crédito. El modelo
predeterminado es `openai/gpt-4o-mini` (barato y siempre disponible); los modelos
gratuitos quedan como respaldo. Puedes cambiarlo en ⚙ → API de IA.

---

## Aspectos legales

- [Política de privacidad](docs/PRIVACIDAD.md)
- [Términos de uso](docs/TERMINOS.md)
- [Tratamiento de datos y seguridad](docs/DATOS.md)
- [Aviso legal](docs/AVISO.md)
- [Estado de cuentas en la nube](docs/CLOUD.md)

## Licencia

MIT. Ver [LICENSE](LICENSE).
