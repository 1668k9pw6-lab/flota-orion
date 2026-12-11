// Configuración de Firebase para BASE AURORA.
//
// SIN configurar, la app funciona en MODO LOCAL: perfiles guardados solo en
// este navegador, igual que antes. Con estos datos rellenos se activan:
//   · Acceso con Google
//   · Correo y contraseña (+ enlace mágico)
//   · Teléfono con código SMS
//   · Usuario y contraseña
//   · Sincronización del cuartel en Firestore (colección "cuarteles")
//
// Cómo conseguirlos: Firebase Console → tu proyecto → ⚙ Configuración del
// proyecto → Tus apps → app web → "Configuración del SDK". Pega aquí los valores
// y guarda este archivo como `firebase-config.js` (sin el ".ejemplo").
//
// Ojo: la apiKey de Firebase NO es un secreto; la seguridad real está en las
// reglas de Firestore (ver docs/FIREBASE.md).
window.AURORA_FIREBASE = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  sdkVersion: "10.12.2",
};
