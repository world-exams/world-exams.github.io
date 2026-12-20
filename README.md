# World Exams · SaberParaTodos

Práctica gratuita de exámenes de admisión y pruebas estandarizadas para estudiantes de Latinoamérica.

- Producto en vivo: <https://saberparatodos.space>
- Campus LMS: <https://campus.saberparatodos.space>
- Landing estática: <https://world-exams.github.io>

Este repositorio es la parte **open-core** del proyecto.

## Qué está abierto aquí

- **`packages/exam-engine/`** — `@world-exams/exam-engine`, motor de simulación de exámenes (AGPL-3.0-only):
  - Máquina de estados del examen: inicializado, en curso, pausado, enviado y calificado, con temporizador y navegación entre preguntas.
  - Parser de bancos de preguntas en Markdown: frontmatter, opciones con retroalimentación y explicaciones.
  - Calificador offline con escalas ICFES (Saber 11, 0–500) y PAES (100–1000), y desgloses por dificultad y nivel de Bloom.
- **Landing estática** (`index.html`) y la documentación pública del repositorio.
- **Descargas de Campus Hub** (solo binarios): ver [`campus-hub/README.md`](campus-hub/README.md).

## Qué no está aquí

- El código fuente de Campus Hub: en este repositorio solo se publican binarios precompilados, instaladores y sumas SHA-256.
- El backend (API, autenticación, pagos y base de datos), los bancos de preguntas y el LMS son privados y no forman parte de este repositorio.

## Enlaces

- [SaberParaTodos](https://saberparatodos.space) — práctica gratuita para estudiantes.
- [SaberParaTodos Campus](https://campus.saberparatodos.space) — plataforma institucional para colegios y academias.
- [Releases de Campus Hub](https://github.com/world-exams/world-exams.github.io/releases) — binarios para Windows x64 y Linux x64, instaladores y `SHA256SUMS`.
- [Guía de instalación de Campus Hub](https://saberparatodos.space/instalar-hub).
- [`packages/exam-engine`](https://github.com/world-exams/world-exams.github.io/tree/master/packages/exam-engine) — código del motor open-core.

## Compilar y probar el motor

Requiere Node.js 20 o superior.

```bash
cd packages/exam-engine
npm ci
npm run build
npm test
```

## Licencia

- El código de este repositorio, incluido `@world-exams/exam-engine`, está bajo [GNU AGPL-3.0-only](LICENSE).
- Los binarios de Campus Hub se publican bajo licencia MIT; su código fuente no forma parte de este repositorio.

## Contribuir, seguridad y conducta

- Lee [CONTRIBUTING.md](CONTRIBUTING.md); contribuir requiere aceptar el [CLA](CLA.md).
- Reporta vulnerabilidades de forma privada siguiendo [SECURITY.md](SECURITY.md).
- Consulta el [Código de conducta](CODE_OF_CONDUCT.md) y el [Changelog](CHANGELOG.md).
