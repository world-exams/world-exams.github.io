# Contribuir a World Exams

Gracias por tu interés. Este repositorio contiene solo el núcleo open source (`@world-exams/exam-engine`). Los bancos de preguntas, el backend y el LMS son privados, así que este repositorio no acepta preguntas ni contenido educativo.

## Antes de empezar

- Node.js 20 o superior.
- Lee el [CLA](CLA.md). Al abrir un Pull Request aceptas sus términos.

## Flujo

1. Abre un issue describiendo el problema o la propuesta.
2. Crea una rama desde `master`.
3. Haz el cambio con tests.
4. Verifica en local, dentro de `packages/exam-engine`:
   ```bash
   npm ci && npm run build && npm test
   ```
5. Abre el Pull Request. El CI debe pasar en Node 20 y 22, y el escaneo de secretos (gitleaks) debe quedar limpio.

## Convención de commits

Usa [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `tipo(alcance): descripción`.

Ejemplos: `feat(engine): ...`, `fix(scorer): ...`, `test(parser): ...`, `docs: ...`, `chore(deps): ...`, `ci: ...`.

## Reglas

- Los tests deben pasar antes de pedir revisión. Todo código nuevo lleva tests.
- TypeScript en modo estricto.
- No incluyas secretos, claves, datos personales ni contenido de bancos de preguntas en código, tests o documentación.
- Un Pull Request por cambio lógico.

## Seguridad

No abras issues públicos para vulnerabilidades. Sigue [SECURITY.md](SECURITY.md).

## Conducta

Sé respetuoso y constructivo. Enfócate en el problema, no en la persona.

---

**English summary:** Only the open-source core (`@world-exams/exam-engine`) lives here; question banks and the backend are private, so no question content is accepted. Use Node.js 20+, run `npm ci && npm run build && npm test` in `packages/exam-engine`, follow Conventional Commits, keep tests passing, and agree to the [CLA](CLA.md) when you open a Pull Request. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).
