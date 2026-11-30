# World Exams (SaberParaTodos)

Práctica gratuita de exámenes de admisión y pruebas estandarizadas para estudiantes de Latinoamérica.

- Producto en vivo: https://saberparatodos.space
- Sitio informativo (landing estática): https://world-exams.github.io

Este repositorio es la parte **open-core** del proyecto.

## Qué está abierto aquí

- **`packages/exam-engine/`** — `@world-exams/exam-engine`, motor de simulación de exámenes (AGPL-3.0):
  - **Máquina de estados** del examen: inicializado, en curso, pausado, enviado y calificado, con temporizador y navegación entre preguntas.
  - **Parser** de bancos de preguntas en Markdown: frontmatter, opciones con retroalimentación y explicaciones.
  - **Calificador offline** con escalas ICFES (Saber 11, 0–500) y PAES (100–1000), y desgloses por dificultad y nivel de Bloom.

## Qué NO está aquí

El backend (API, autenticación, pagos y base de datos), los bancos de preguntas y el LMS son privados y no forman parte de este repositorio.

## Compilar y probar

Requiere Node.js 20 o superior.

```bash
cd packages/exam-engine
npm ci
npm run build
npm test
```

## Licencia

Código bajo [GNU AGPL-3.0](LICENSE).

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md). Contribuir requiere aceptar el [CLA](CLA.md). Para reportar vulnerabilidades, sigue [SECURITY.md](SECURITY.md).

---

## English

World Exams / SaberParaTodos is a free exam-practice platform for students in Latin America (live at https://saberparatodos.space). This repository is its open-core part: `@world-exams/exam-engine`, a state machine, question parser and offline scorer for ICFES and PAES exam simulations, licensed under AGPL-3.0. The backend, question banks and LMS are private and not included here.

Build and test (Node.js 20+):

```bash
cd packages/exam-engine
npm ci && npm run build && npm test
```

Contributions require agreeing to the [CLA](CLA.md). See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
