# Sistema de diseño — Diego Barrio H.

Minimalista, cálido y sobrio: papel y tinta, un solo acento, listas separadas por líneas finas en lugar de tarjetas. Sin brillos, sin degradados, sin etiquetas en monoespaciada. Todo vive en `public/styles.css`.

---

## Tokens

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | `#f6efe5` | `#1b1816` | Fondo de página |
| `--ink` | `#211d1a` | `#f6efe5` | Titulares y texto fuerte |
| `--ink-2` | `#3d3732` | `#d9d0c4` | Texto de cuerpo |
| `--mute` | `#6e655c` | `#a0968a` | Metadatos, fechas, stack |
| `--line` | `#ddd2c3` | `#36312c` | Líneas finas (1px) |
| `--soft` | `#ebe1d3` | `#2a2622` | Botón secundario, toggles |
| `--accent` | `#2f49c9` | `#9aa8ff` | Acento: punto de estado, flechas, "Actual", la D del logo |

**Banda del hero** (`--band*`): `#211d1a` en claro y `#1b1816` en oscuro, con tinta `#f6efe5`, texto `#d9d0c4`, mute `#a0968a` y acento `#9aa8ff`.

**Banda de contacto** (`--contact*`): oscura (`#211d1a`) en el tema claro y papel (`#f6efe5`) en el tema oscuro, para que siempre contraste con la página.

**Tipografía:** solo Geist (variable, local en `public/fonts`). Cifras tabulares (`tnum`). Titulares en 700 con tracking negativo (−0.035em a −0.045em) e interlineado 1–1.05.

**Radios:** 12px en botones, 10px en controles del nav. Nada más lleva radio.

---

## Componentes

### Hero en banda
* El nav y el hero comparten una banda oscura. El hero sube por detrás del nav con `margin-top: calc(-1 * var(--nav-h))`, así la banda y la foto empiezan arriba del todo.
* `dbh-wall.jpg` va a la derecha (60% de ancho, altura completa) con `mix-blend-mode: lighten`: el negro de la foto desaparece en la banda. Mismo tinte cálido en los dos temas: `grayscale(1) sepia(.45) brightness(.95)`.
* Titular (h1): una frase con datos, no un cargo. El nombre va en el logo del nav y oculto al principio del h1 para buscadores y lectores de pantalla.
* Dos botones: principal relleno de tinta (CV) y secundario tintado (Hablemos).

### Listas con líneas finas
Experiencia, proyectos y lab son filas separadas por `border-top: 1px solid var(--line)`. Sin tarjetas, sin sombras, sin numeración.

### Stack como texto
Las tecnologías se marcan con `.taglist > .pill`, pero se muestran como una línea en `--mute`: "Java · Spring Boot · Kafka". Un pill es una etiqueta, nunca un control.

### Logo
El logo dbh2 va en línea (SVG) en `Nav.astro`: la D usa el acento y la h la tinta, así cambia con el tema sin dos imágenes. El favicon (`img/dbh2-mark.svg`) hace lo mismo con `prefers-color-scheme`.

### CV
Documento de 860px: nombre grande y, debajo, secciones con el título en una columna izquierda de 170px y el contenido a la derecha. El PDF sale de imprimir esta página (`npm run cv:pdf`); las reglas `@media print` fijan papel blanco y tinta negra.

---

## Móvil (≤ 720px; el menú se pliega a ≤ 820px)

* Enlaces del nav ocultos tras un botón de 44px; el botón CV se queda visible. Idioma y tema van dentro del menú.
* La foto del hero pasa al flujo, encima del titular (230px de alto, recortada a 150% de ancho), para que foto, titular, subtítulo y botones quepan en la primera pantalla.
* "Disponible para roles senior" centrado; la ubicación se oculta.
* Rejillas a una columna; el stack a dos.

---

## Comprobación al añadir algo

- [ ] Colores solo desde los tokens; ningún hex suelto fuera de `:root`.
- [ ] Sin sombras, degradados ni brillos (la única sombra es la del banner de consentimiento y el menú móvil).
- [ ] Separar con líneas finas, no con cajas.
- [ ] Un solo botón principal por bloque (`.btn.primary`); el resto `.btn`.
- [ ] Textos en `src/i18n/es.ts` y `src/i18n/en.ts`, nunca en el marcado.
- [ ] Revisar los dos temas y móvil a 390px.
