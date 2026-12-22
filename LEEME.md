# Sinored

Preguntas, juegos y dinámicas en vivo para encuentros, charlas y catequesis.
La gente entra desde el celular con un PIN o un código QR y solo escribe su nombre.

Es una página estática (GitHub Pages) con Firebase para conectar los celulares.
No hay que compilar nada.

## 1. Firebase

En https://console.firebase.google.com

1. **Crea un proyecto**, por ejemplo `sinored`. Google Analytics no hace falta.
2. **Authentication > Método de acceso (Sign-in method):** activa **Google** y **Anónimo**.
   Google es para los animadores. Anónimo es para que la gente entre sin cuenta.
3. **Realtime Database > Crear base de datos**, en modo **bloqueado**.
   Ojo: es *Realtime Database*, no *Firestore*.
4. **Realtime Database > Reglas:** borra lo que haya, pega todo el contenido de
   `database.rules.json` y publica.
5. **Realtime Database > Datos:** en la raíz agrega una clave `dueno` cuyo valor sea tu
   correo de Google, en minúsculas y como texto. Esa cuenta es la que manda.
6. **Configuración del proyecto > Tus apps > Web (`</>`):** registra la app y copia los
   datos de `firebaseConfig` en `js/firebase-config.js`. Revisa que esté `databaseURL`;
   si no aparece, cópiala de la parte de arriba de Realtime Database > Datos.

Esos datos de configuración pueden quedar públicos en GitHub. Lo que protege la
información son las reglas del paso 4, así que no te las saltes.

## 2. GitHub

1. Crea un repositorio, por ejemplo `sinored`.
2. Sube **lo que hay dentro** de esta carpeta: `index.html` debe quedar en la raíz.
3. **Settings > Pages:** Deploy from a branch, rama `main`, carpeta `/ (root)`.
4. La dirección queda como `https://TU_USUARIO.github.io/sinored/`.

## 3. Autoriza la dirección

En Firebase, **Authentication > Configuración > Dominios autorizados**, agrega
`TU_USUARIO.github.io` (sin `https://` y sin `/sinored`). Sin esto no abre el ingreso con Google.

## Cómo se usa

1. En el equipo que proyecta: **Animador > Entrar con Google > Abrir sala**.
2. En tu celular: entra con la misma cuenta y toca **Usar este equipo como control**.
3. La gente apunta la cámara al QR o escribe el PIN.
4. Al final, **Guardar informe y cerrar sala**. Eso borra de Firebase los nombres y las
   respuestas de la sala; queda solo el informe en tu cuenta.

Además:

- **Ensayar** corre el guion con participantes inventados. Sirve sin internet y sin Firebase.
- **Más > Dejar de tarea** crea un enlace para resolver las preguntas con puntaje a su ritmo.
- **Más > Guardar copia** y **Traer guion** sirven para pasar un guion a otro animador.
- **Animadores** (solo lo ve el dueño) autoriza otras cuentas de Google.
- En la sala de espera, tocar dos veces un nombre lo saca.
- Las flechas del teclado y los pasadores de diapositivas avanzan el guion.

## Para tener en cuenta

- El plan gratis de Firebase permite 100 conexiones a la vez. La pantalla y tu control
  también cuentan: calcula unas 95 personas.
- La sala corre en el equipo que proyecta. No cierres esa pestaña. Si se recarga, entra a
  Animador y toca **Volver a la sala**: sigue donde iba.
- Sopa de letras, crucigrama, memoria, cajas y tablero se tocan en el equipo que proyecta.
- En las tareas, las respuestas viajan al celular para poder corregir ahí mismo. Alguien con
  conocimientos técnicos podría verlas, así que no las uses para una nota importante. En las
  salas en vivo la respuesta correcta no se envía antes de mostrarla.
- Cuando cambies archivos, sube el número de versión en la primera línea de código de `sw.js`.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `js/actividades.js` | Las 36 actividades |
| `js/ejemplos.js` | Los guiones de muestra |
| `js/cel.js` | La pantalla del participante |
| `js/app.js` | Editor, sala, control, tareas e informes |
| `js/nube.js` | Todo el trato con Firebase |
| `js/firebase-config.js` | Los datos de tu proyecto |
| `database.rules.json` | Reglas de seguridad |

`js/qrcode.js` es la biblioteca qrcode-generator de Kazuhiko Arase, con licencia MIT.
