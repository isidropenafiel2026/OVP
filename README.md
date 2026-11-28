# UEPROMA | Proyéctate 2.0

Plataforma web de orientación vocacional con Firebase Authentication, Cloud Firestore, dashboard Directivo, test complementario de autoconocimiento y exportaciones PDF/Excel.

## Archivos

- `index.html`: interfaz de autenticación y módulos de estudiante/directivo.
- `styles.css`: diseño adaptable a móvil y escritorio.
- `app.js`: autenticación, guardado de resultados, dashboard y exportaciones.
- `questions.js`: 80 actividades y cinco áreas tomadas del `app.js` original compartido.
- `firestore.rules`: reglas de acceso por propietario y rol.
- `scripts/assign-directivo.cjs`: asignación segura del rol desde Firebase Admin SDK.

## 1. Configuración Firebase

El proyecto conserva la configuración Firebase encontrada en el código recibido (`ovp-bd`). Verifica que Authentication (correo/contraseña y Google) y Cloud Firestore estén habilitados en Firebase Console.

La configuración web (`apiKey`, `authDomain`, `projectId`, etc.) identifica el proyecto, pero no sustituye las reglas de seguridad. No coloques claves privadas de cuentas de servicio en `app.js`, GitHub ni en el navegador.

## 2. Publicar reglas de Firestore

En Firebase Console → Firestore Database → Rules, revisa y publica el contenido de `firestore.rules`.

Las reglas permiten:
- Que cada estudiante lea y actualice únicamente sus propios resultados.
- Que un Directivo autorizado consulte los resultados institucionales.
- Que el registro público cree exclusivamente usuarios con rol `estudiante`.
- Que ningún usuario cambie su rol desde el navegador.

**Importante:** antes de publicar en producción, prueba las reglas con Firebase Rules Playground/Emulator y revisa que no existan otras reglas más permisivas en el proyecto.

## 3. Crear el primer usuario Directivo

1. Crea primero la cuenta desde la pantalla de registro o Firebase Authentication.
2. En Firebase Console → Authentication → Users, copia el UID de esa cuenta.
3. En un equipo administrativo seguro, instala Node.js y Firebase Admin SDK:

   ```bash
   npm install firebase-admin
   ```

4. Descarga una clave de cuenta de servicio desde Firebase Console → Configuración del proyecto → Cuentas de servicio. Guárdala fuera del repositorio. No la subas a GitHub.
5. Define la variable `GOOGLE_APPLICATION_CREDENTIALS` con la ruta local de esa clave y ejecuta:

   ```bash
   node scripts/assign-directivo.cjs UID_DE_LA_CUENTA
   ```

El script crea/actualiza `users/{UID}` con `role: "directivo"`. La asignación se realiza mediante Admin SDK, que no está expuesto al cliente. El login permite seleccionar “Directivo”, pero la selección no concede permisos: Firestore verifica el rol real.

## 4. Estructura de datos Firestore

- `users/{uid}`: `uid`, `displayName`, `email`, `role`, `createdAt`.
- `vocationalResults/{uid}`: `uid`, `studentName`, `email`, `answers`, `scores`, `topArea`, `topScore`, `completedAt`, `completedAtClient`.
- `personalityResults/{uid}`: `uid`, `studentName`, `email`, `answers`, `traits`, `topTrait`, `completedAt`, `completedAtClient`.

Se conserva la colección `vocationalResults` y el identificador de documento por UID usado por la versión original. Los documentos antiguos que no tengan `topArea`/`topScore` siguen apareciendo en la tabla mediante lectura alternativa de `scores`.

## 5. Ejecutar y publicar

Por ser una aplicación estática con módulos ES, ejecútala desde un servidor HTTP (no abras `index.html` con `file://`). Puedes usar Live Server en VS Code o publicar los archivos en GitHub Pages/Firebase Hosting.

Sube a la raíz del repositorio los archivos `index.html`, `styles.css`, `app.js`, `questions.js` y `firestore.rules`; conserva también la carpeta `scripts` para la administración de roles. Si tu repositorio ya contiene `logo-ueproma.png`, la página lo mostrará automáticamente. Si el nombre del archivo del logo es distinto, actualiza la referencia en `index.html`.

## 6. Exportaciones

- El estudiante puede descargar su informe individual y constancia de participación en PDF.
- El Directivo puede descargar el consolidado y detalle en Excel (`.xlsx`) y el reporte institucional en PDF.

Las exportaciones se generan en el navegador a partir de los documentos que el usuario tiene permiso de consultar.

## 7. Consideraciones pedagógicas y de privacidad

El test de intereses conserva las preguntas y la distribución de cinco áreas del código fuente entregado. El test complementario de 20 afirmaciones es una actividad educativa de reflexión sobre preferencias (creatividad, análisis, colaboración, organización y aprendizaje práctico); no es una prueba psicológica validada, diagnóstico ni instrumento para etiquetar estudiantes.

Al trabajar con menores de edad, informa a estudiantes y representantes sobre finalidad, acceso, conservación y uso de los datos. Limita el acceso al dashboard a personal autorizado y aplica las políticas institucionales de protección de datos. Evita usar los resultados como único criterio para decidir la trayectoria académica de un estudiante.
