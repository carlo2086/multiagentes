# Oficina Pixel de Agentes

Oficina virtual en pixel art donde seis agentes IA trabajan juntos:

| Agente | Rol |
|---|---|
| Lía | Coordinadora: reparte la tarea y consolida el resumen |
| Irene | Arquitecta de software (revisión de arquitectura) |
| Dante | Desarrollador |
| Quispe | QA y testing |
| Tomás | Auditor de cumplimiento |
| Sofía | Revisora de servicios y proyectos |

## Cómo funciona

1. Escribes una tarea.
2. Todos se reúnen en la mesa; Lía elige de 2 a 4 especialistas y da una subtarea a cada uno.
3. Cada especialista vuelve a su escritorio y escribe su informe (hallazgos, riesgos, recomendaciones).
4. Lía consolida un resumen con prioridades y responsables.

## Ejecutar

Requiere Node 18 o superior.

```bash
cd "D:\2026\Proyecto con IA\agentes"
copy .env.example .env      # y pega tu ANTHROPIC_API_KEY
npm start
```

Abre http://localhost:3000

- **Con clave:** los agentes responden con la API de Anthropic.
- **Sin clave, o abriendo `index.html` directamente:** modo simulado con informes de ejemplo.

## Archivos

- `index.html`: la oficina (canvas, panel de tareas e informes). Todo en un archivo.
- `server.js`: servidor local sin dependencias; sirve la página y llama a la API.
- `.env.example`: configuración (clave y modelos).

## Personalizar

- **Agentes:** edita el arreglo `AGENTS` al inicio del script en `index.html` (nombre, rol, colores y `spec`, que es lo que el agente sabe hacer).
- **Prompts:** funciones `makePlan`, `doWork` y `summarize`.
- **Modelos:** variables `ANTHROPIC_MODEL` y `ANTHROPIC_MODEL_QUICK` en `.env`.

El historial de tareas se guarda en el `localStorage` del navegador.
