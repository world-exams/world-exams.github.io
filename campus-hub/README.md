# Campus Hub — binarios

SaberParaTodos Campus Hub es el nodo local-first del colegio: guarda la información en el equipo o servidor de la institución, funciona aunque se caiga internet y no envía telemetría.

En este repositorio se publican **solo binarios** de Campus Hub (junto con los instaladores y las sumas SHA-256). El código fuente del Hub no forma parte de este repositorio.

## Última release verificada

**v0.4.7** — <https://github.com/world-exams/world-exams.github.io/releases/tag/v0.4.7>

Archivos publicados:

- `campus-hub-0.4.7-x86_64-pc-windows-gnu.zip` — Windows x64.
- `campus-hub-0.4.7-x86_64-unknown-linux-gnu.tar.gz` — Linux x64.
- `install-hub.ps1` e `install-hub-linux.sh` — instaladores.
- `SHA256SUMS` — huellas SHA-256 para verificar las descargas.

Todas las releases: <https://github.com/world-exams/world-exams.github.io/releases>

## Instalación

1. Descarga el binario de tu plataforma, el instalador correspondiente y `SHA256SUMS` desde la release.
2. Verifica la huella SHA-256 antes de instalar:
   - Windows (PowerShell): `Get-FileHash <archivo> -Algorithm SHA256`
   - Linux: `sha256sum --ignore-missing -c SHA256SUMS`
3. Ejecuta el instalador o sigue la guía oficial paso a paso en <https://saberparatodos.space/instalar-hub>.

Con la configuración predeterminada de los instaladores, la consola local queda disponible en `http://127.0.0.1:7788/` del propio equipo.

## Licencia

Los binarios de Campus Hub se publican bajo licencia MIT. El código de este repositorio (incluido `@world-exams/exam-engine`) está bajo GNU AGPL-3.0-only; consulta el [LICENSE](../LICENSE) de la raíz.
