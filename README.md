# StreamMetrics

Dashboard estático de ejemplo para visualizar indicadores de una plataforma y documentar una arquitectura de distribución de contenido con Azure.

## 1. Descripción

StreamMetrics presenta un resumen de usuarios activos, solicitudes y disponibilidad, además de un estado del sistema y una interacción de prueba para mostrar cómo se procesa texto en el navegador.

El objetivo del proyecto es practicar la construcción de una interfaz con HTML, CSS y JavaScript, y describir cómo publicar sus archivos estáticos en Azure Storage y distribuirlos mediante Azure Front Door. Las métricas son datos de demostración: no provienen de telemetría ni de una API.

## 2. Arquitectura

```mermaid
flowchart LR
    U[Usuario / navegador] -->|HTTPS| F[Azure Front Door]
    F -->|Origen Storage Static Website| S[Azure Storage]
    S --> W[Contenedor $web<br/>index.html, CSS, JS y recursos]
    F -.->|Private Link opcional<br/>requiere Front Door Premium| S
    G[GitHub<br/>código fuente] -. publicación manual o CI/CD .-> S
```

El navegador solicita el sitio a Front Door. Front Door enruta las peticiones al endpoint principal de Static Website de Storage y puede guardar en caché contenido estático. Para usar Private Link hacia el origen de Storage se requiere Azure Front Door Premium y aprobar la conexión privada pendiente en la cuenta de Storage.

El flujo de publicación desde GitHub es una posibilidad, no una automatización incluida en este repositorio.

## 3. Tecnologías

- **Microsoft Azure:** Blob Storage Static Website, Azure Front Door y, opcionalmente, Private Link.
- **HTML5:** estructura y contenido del dashboard.
- **CSS3:** diseño responsivo mediante Grid y Flexbox.
- **JavaScript:** actualización de métricas de demostración y manejo seguro del formulario.
- **GitHub:** control de versiones y alojamiento del código fuente.

## 4. Estructura

```text
.
├── index.html   # Página del dashboard y sus componentes
├── styles.css   # Estilos, layout Grid/Flex y puntos de adaptación
├── script.js    # Valores de demostración e interacción del formulario
└── README.md    # Arquitectura, despliegue, seguridad y pruebas
```

## 5. Despliegue

### Publicar los archivos en Azure Storage

1. Crea una cuenta de Storage de propósito general v2 en Azure.
2. En la cuenta, ve a **Static website** y habilita la característica.
3. Configura `index.html` como documento de índice. Puedes definir un documento de error, por ejemplo `404.html`, si existe en el proyecto.
4. Azure crea el contenedor `$web`. Sube allí `index.html`, `styles.css`, `script.js` y los recursos estáticos utilizados por la página.
5. Copia el **Primary endpoint** de Static Website y verifica que el sitio carga desde esa dirección.

Los nombres de archivo y las rutas distinguen mayúsculas de minúsculas. Mantén juntos los archivos con las rutas relativas que declara el HTML.

### Configurar Azure Front Door

1. Crea un perfil de Azure Front Door **Standard** o **Premium** y un endpoint.
2. Crea un grupo de orígenes y agrega el origen de tipo **Storage (Static website)**. Selecciona la cuenta y el endpoint `*.web.core.windows.net` correspondiente al Static Website; no uses por error el endpoint `*.blob.core.windows.net`.
3. Configura el host header del origen con el nombre de host del Static Website y habilita HTTPS hacia el origen.
4. Crea una ruta para `/*`, asóciala al grupo de orígenes y habilita HTTPS para los usuarios. Configura la redirección de HTTP a HTTPS si HTTP también está habilitado.
5. Si el origen debe conectarse mediante Private Link, usa Front Door **Premium**, habilita Private Link en el origen con el subrecurso `web` y la región compatible más cercana. Después, aprueba la solicitud de endpoint privado en la cuenta de Storage.
6. Espera a que el origen y el dominio del endpoint de Front Door estén aprovisionados. Prueba la URL HTTPS de Front Door.
7. Cuando reemplaces archivos, purga la caché de Front Door o configura una política de caché adecuada para que se sirva la versión nueva.

Los nombres de recursos, dominios y regiones dependen de la suscripción; no se incluyen valores específicos en este repositorio.

## 6. Seguridad

- **Contenedor `$web`:** la característica Static Website sirve sus archivos mediante solicitudes de lectura anónimas en el endpoint web. Cambiar el nivel de acceso anónimo del contenedor `$web` a privado no vuelve privado el endpoint de Static Website. No publiques allí información confidencial.
- **Blob privado:** los demás contenedores de la cuenta pueden mantenerse privados y accederse con Microsoft Entra ID o credenciales delegadas según la necesidad. No confundas la privacidad del endpoint Blob con el comportamiento público del endpoint Static Website.
- **SAS:** concede acceso delegado y limitado a recursos y permisos específicos, con una expiración acotada. Un SAS incluido en `src` de una página es visible para cualquier visitante que inspeccione el HTML o las solicitudes del navegador; no es un secreto ni un mecanismo de autenticación de usuarios. Evita versionar tokens y rota/revoca cualquier SAS que se haya expuesto. Para contenido protegido, utiliza un flujo de autenticación/autorización adecuado en lugar de confiar en un token compartido en el cliente.
- **Private Link:** con Front Door Premium puede proteger la conexión entre Front Door y el origen de Storage, reduciendo la exposición directa del origen. No autentica a los visitantes ni reemplaza la autorización de la aplicación. La aprobación de la conexión y las restricciones de red deben verificarse en Azure.
- **Transporte:** usa HTTPS tanto en el acceso del usuario como, cuando esté disponible, en la conexión al origen.

## 7. Pruebas

Los resultados que requieren recursos de Azure deben completarse después de desplegar la arquitectura. No se reportan códigos HTTP ni resultados de caché sin ejecutar esas comprobaciones contra el endpoint real.

| Prueba | Cómo comprobar | Resultado |
| --- | --- | --- |
| HTTP | `curl -I http://<dominio-front-door>/` | Pendiente de ejecutar. Si HTTP está habilitado, confirmar la redirección esperada a HTTPS. |
| HTTPS | `curl -I https://<dominio-front-door>/` | Pendiente de ejecutar. Confirmar respuesta correcta y certificado válido. |
| Caché | Solicitar varias veces un recurso estático y revisar `Cache-Control`, `Age` o `X-Cache` si están presentes; actualizar el archivo y probar una purga. | Pendiente de ejecutar contra Front Door. |
| XSS del formulario | Introducir `<b>prueba</b>` y verificar que se muestra como texto, no como HTML interpretado. | Validado en el cliente: `script.js` usa `textContent` para insertar la entrada. |
| JavaScript | Ejecutar `node --check script.js`. | Sintaxis comprobada localmente. |
| Adaptación móvil | Abrir la página en un viewport estrecho y verificar el apilado de las áreas de Grid y las tarjetas. | Comprobado en navegador a 390 px de ancho. |

Para repetir las comprobaciones HTTP/HTTPS, sustituye `<dominio-front-door>` por el hostname del endpoint real. Si cambias la política de caché, deja constancia de los encabezados observados y del tiempo de propagación.

## 8. Justificación técnica

- **CSS Grid:** `.dashboard` define las áreas `header`, `sidebar`, `content` y `footer` en una cuadrícula de dos columnas. En pantallas estrechas las áreas se apilan en una columna.
- **Flexbox:** alinea los elementos de la navegación y distribuye las tarjetas de métricas; permite que estas se ajusten o apilen según el ancho disponible.
- **`textContent`:** inserta la entrada del formulario como texto plano, en vez de interpretarla como HTML. Esto evita que una cadena como `<b>prueba</b>` se convierta en marcado ejecutable en ese punto de inserción.
- **Métricas de demostración:** el botón genera números aleatorios en el navegador; no representa mediciones reales ni debe usarse como fuente de decisiones operativas.

## 9. Análisis

Las preguntas literales de la guía de clase no están incluidas en el repositorio. Estas respuestas cubren los aspectos técnicos principales y pueden adaptarse a las preguntas exactas:

1. **¿Por qué usar Storage Static Website?** Permite servir HTML, CSS, JavaScript y recursos estáticos sin administrar un servidor web. No ofrece por sí solo autenticación de usuarios ni lógica de servidor.
2. **¿Qué aporta Front Door?** Ofrece un punto de entrada global para enrutar solicitudes y almacenar contenido en caché, además de facilitar el acceso HTTPS y el uso de dominios personalizados.
3. **¿Para qué sirve Private Link en esta arquitectura?** Protege el trayecto de red de Front Door al origen compatible. En este diseño requiere Front Door Premium y aprobación en Storage; no vuelve privado el contenido para el usuario final por sí solo.
4. **¿SAS y Private Link son equivalentes?** No. SAS delega permisos de acceso a un recurso; Private Link controla conectividad de red entre servicios. Ninguno debe confundirse con autenticación de visitantes en una página estática.
5. **¿Qué ocurre al actualizar un archivo en `$web`?** Storage sirve el archivo actualizado, pero Front Door puede conservar una copia hasta que expire su caché o se purgue. La política y el comportamiento deben verificarse en el endpoint desplegado.
6. **¿Las métricas reflejan el estado real de Azure?** No. Son valores de demostración generados en el cliente; para telemetría real se necesitaría una API y una fuente de datos autorizada.

## 10. Conclusiones

StreamMetrics demuestra la estructura de un dashboard estático responsivo y documenta un patrón para publicarlo en Azure Storage y distribuirlo con Front Door. Grid y Flexbox organizan la interfaz, mientras que `textContent` permite mostrar entradas del usuario como texto plano.

La arquitectura final debe validarse en la suscripción: especialmente el endpoint de origen, el protocolo HTTPS, los encabezados y la caché de Front Door, y la aprobación de Private Link si se configura. La distribución de una web estática no protege automáticamente su contenido; los datos confidenciales requieren un diseño de autorización específico.

## Referencias

- [Hospedar un sitio estático en Azure Storage](https://learn.microsoft.com/azure/storage/blobs/storage-blob-static-website)
- [Orígenes y grupos de orígenes de Azure Front Door](https://learn.microsoft.com/azure/frontdoor/origin)
- [Proteger un origen con Private Link en Azure Front Door Premium](https://learn.microsoft.com/azure/frontdoor/private-link)
- [Conectar Azure Front Door con un origen Static Website mediante Private Link](https://learn.microsoft.com/azure/frontdoor/how-to-enable-private-link-storage-static-website)
