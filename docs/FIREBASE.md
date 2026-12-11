# Conectar BASE AURORA con Firebase

La app **ya funciona sin Firebase** (modo local: perfiles en el navegador). Si
quieres cuentas reales —entrar desde el móvil, desde otro PC, con Google, correo,
teléfono o usuario— sigue estos pasos. Son unos 10 minutos y todo es gratuito en
el plan Spark.

> Nota importante: **no puedo crear el proyecto de Firebase por ti** porque hace
> falta iniciar sesión con tu cuenta de Google en la consola. Los pasos de abajo
> son exactamente lo que hay que hacer; en cuanto pegues la configuración en
> `public/firebase-config.js`, el código ya la usa (está probado con el emulador
> de Firebase y con la API pública de Firebase).

---

## 1. Crear el proyecto

1. Entra en <https://console.firebase.google.com> con tu cuenta de Google.
2. **Agregar proyecto** → nombre, por ejemplo `base-aurora` → continuar.
3. Puedes desactivar Google Analytics (no hace falta) → **Crear proyecto**.

## 2. Registrar la app web

1. En la página del proyecto pulsa el icono **`</>`** (Web).
2. Apodo: `Base Aurora web`. **No** marques Hosting.
3. Copia el objeto `firebaseConfig` que aparece.

## 3. Pegar la configuración

Copia `public/firebase-config.ejemplo.js` como `public/firebase-config.js` y
rellena los valores:

```js
window.AURORA_FIREBASE = {
  apiKey: "AIza…",
  authDomain: "base-aurora.firebaseapp.com",
  projectId: "base-aurora",
  storageBucket: "base-aurora.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef",
};
```

Otra vía, sin tocar archivos: pon los mismos datos en `.env` y el servidor los
inyecta en la página:

```
FIREBASE_API_KEY=AIza…
FIREBASE_AUTH_DOMAIN=base-aurora.firebaseapp.com
FIREBASE_PROJECT_ID=base-aurora
FIREBASE_STORAGE_BUCKET=base-aurora.appspot.com
FIREBASE_SENDER_ID=1234567890
FIREBASE_APP_ID=1:1234567890:web:abcdef
```

## 4. Activar los métodos de acceso

Firebase Console → **Authentication** → *Comenzar* → pestaña **Sign-in method**:

| Método | Qué hacer |
|---|---|
| **Google** | Activar → correo de soporte del proyecto → Guardar. |
| **Correo electrónico/contraseña** | Activar. Marca *Enlace de correo (sin contraseña)* para el acceso mágico. |
| **Teléfono** | Activar. Añade en *Números de prueba* tu número con el código `123456` para probar sin gastar SMS. |

> El método **usuario y contraseña** no es un proveedor aparte: el código guarda
> `usuario@aurora.local` con el proveedor de correo. Por eso basta activar
> "Correo electrónico/contraseña".

## 5. Autorizar los dominios

Authentication → **Settings** → **Authorized domains** → *Add domain*:

- `localhost` (ya suele estar)
- `127.0.0.1`
- Tu IP local si entras desde el móvil por Wi-Fi, por ejemplo `192.168.1.10`
- El dominio público si publicas la app (por ejemplo `algo.apps.workbuddy.host`)

Si falta el dominio verás el error `auth/unauthorized-domain`.

## 6. Reglas de Firestore (obligatorio)

Firestore → **Reglas** → pega esto y publica:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // cada persona solo puede leer y escribir su propio cuartel
    match /cuarteles/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    // nada más es accesible desde la app
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Crea la base en **Firestore Database → Crear base de datos → modo producción**.

## 7. Comprobar

1. `npm start` y abre <http://127.0.0.1:4719/>.
2. En la tarjeta de acceso debe aparecer la etiqueta verde **CUENTA EN LA NUBE**.
3. Prueba Google → entras y aparece tu cuartel.
4. Recarga: entras directo, sin volver al login.
5. Entra desde el móvil con la misma cuenta: el cuartel es el mismo.

## Qué se guarda en la nube

Un documento por persona en `cuarteles/{uid}`: nombre, avatar, capitán, base,
tripulación, escuadrón y ajustes del cuartel. **No** se guardan claves de API,
misiones ni historial de chat: eso sigue en `datos/` del equipo donde corre el
servidor.

## Problemas típicos

| Mensaje | Causa |
|---|---|
| `auth/unauthorized-domain` | Falta el dominio en *Authorized domains* (paso 5). |
| `auth/operation-not-allowed` | El método no está activado en *Sign-in method* (paso 4). |
| `permission-denied` | Las reglas de Firestore no son las del paso 6. |
| `auth/popup-blocked` | El navegador bloqueó la ventana; la app cambia sola a redirección. |
| `auth/quota-exceeded` | Se agotaron los SMS gratuitos de prueba. |
| "La nube no está configurada" | `firebase-config.js` no existe o está vacío: sigue en modo local. |

## Android (APK)

El WebView no permite iniciar sesión con Google (Google lo bloquea). La app ya
detecta esos enlaces y los abre en el navegador del teléfono; al volver, la
sesión de Firebase se reutiliza porque el almacenamiento es el mismo. Para una
experiencia nativa habría que añadir Google Sign-In con un `google-services.json`;
está documentado como siguiente paso en `docs/MOVIL.md`.
