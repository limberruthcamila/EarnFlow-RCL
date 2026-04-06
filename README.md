# EarnFlow - Versión HTML/CSS/JS Puro

Aplicación para ganar dinero completando tareas, con panel de administración.

## 🚀 Cómo usar

1. Abre `index.html` directamente en tu navegador, o súbelo a **GitHub Pages**.
2. No necesitas `npm`, compiladores ni frameworks.

## 🔥 Conectar Firebase

### Paso 1: Crear proyecto en Firebase

1. Ve a [https://console.firebase.google.com](https://console.firebase.google.com)
2. Clic en **"Agregar proyecto"** → ponle un nombre → crear.
3. En la pantalla principal del proyecto, clic en el ícono **Web** (`</>`) para agregar una app web.
4. Registra la app (no necesitas Firebase Hosting).
5. **Copia la configuración** que te muestra (apiKey, authDomain, etc.).

### Paso 2: Pegar la configuración

Abre `script.js` y reemplaza el bloque `firebaseConfig` al inicio del archivo:

```js
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXX",
  authDomain: "mi-proyecto.firebaseapp.com",
  projectId: "mi-proyecto",
  storageBucket: "mi-proyecto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};
```

### Paso 3: Activar Authentication

1. En Firebase Console → **Authentication** → **Sign-in method**
2. Activa **Email/Password**
3. Activa **Google** (selecciona un correo de soporte)

### Paso 4: Crear Firestore Database

1. En Firebase Console → **Firestore Database** → **Create Database**
2. Selecciona modo **test** (para desarrollo) o configura reglas de seguridad.
3. La app creará automáticamente las colecciones:
   - `users` — perfiles de usuario
   - `transactions` — historial de ganancias
   - `withdrawals` — solicitudes de retiro

### Paso 5: (Opcional) Hacer un usuario admin

En Firestore, busca el documento del usuario en la colección `users` y cambia `isAdmin` a `true`.

## 📁 Estructura

```
├── index.html    ← Interfaz completa (SPA)
├── style.css     ← Todos los estilos
├── script.js     ← Lógica + Firebase
└── README.md     ← Este archivo
```

## ✨ Funcionalidades

- ✅ Login / Registro (email + Google)
- ✅ Dashboard con saldo y nivel
- ✅ Tareas para ganar dinero
- ✅ Sistema de niveles (Novato → Leyenda)
- ✅ Solicitud de retiros
- ✅ Historial de transacciones
- ✅ Panel de administración
- ✅ Espacio para anuncios (AdSense)

## 🌐 Desplegar en GitHub Pages

1. Sube los 4 archivos a un repositorio en GitHub
2. Ve a **Settings → Pages**
3. En Source selecciona la rama `main` y carpeta `/ (root)`
4. Tu app estará en `https://tu-usuario.github.io/tu-repo/`
