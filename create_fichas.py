import json
import os

fichas = {
    "2nEiIG-xca4": {
        "video": {"id": "2nEiIG-xca4", "titulo": "Todo lo que necesitas saber sobre diseño de sistemas en 24 minutos", "url": "https://www.youtube.com/watch?v=2nEiIG-xca4", "canal": "BettaTech"},
        "familia": "arquitectura",
        "conceptos": [{"id": "arquitectura-basica", "titulo": "Arquitectura Cliente-Servidor", "resumen": "Arquitectura fundamental de tres capas: cliente, servidor y base de datos.", "desarrollo": "El cliente es la interfaz que usa el usuario. El servidor procesa peticiones y gestiona lógica de negocio. La base de datos persiste información.", "puntos_clave": ["Tres capas separadas", "Suficiente para mayoría de aplicaciones", "Servidor contiene lógica sensible", "Comunicación via HTTP/HTTPS"], "cita_video": {"inicio": "01:33", "url": "https://www.youtube.com/watch?v=2nEiIG-xca4&t=93s", "que_cuenta": "Explicación de arquitectura básica"}, "visualizacion": {"tecnica": "svg", "idea": "Diagrama de tres capas conectadas", "interaccion": "Clicar para ver detalles", "por_que_3d": ""}, "relacionados": [], "avisos_rigor": []}]
    },
    "RBzGXBYa0Lg": {
        "video": {"id": "RBzGXBYa0Lg", "titulo": "4 Patrones Agénticos que deberías conocer", "url": "https://www.youtube.com/watch?v=RBzGXBYa0Lg", "canal": "BettaTech"},
        "familia": "ia-agentes",
        "conceptos": [{"id": "pipeline-agentes", "titulo": "Patrón Pipeline con Agentes de IA", "resumen": "Encadenar múltiples prompts donde la salida de uno es entrada del siguiente, especializando cada agente.", "desarrollo": "Spec-Driven Development divide el desarrollo en fases: diseño, especificación, definición de tareas, desarrollo. Cada fase es un agente especializado que recibe salida de la anterior. Por ejemplo: agente 1 crea esquema, agente 2 escribe contenido, agente 3 genera título. Cada agente puede usar modelo distinto según especialidad.", "puntos_clave": ["Encadenamiento de prompts", "Cada fase es un agente", "Salida anterior es entrada siguiente", "Especializar modelos por tarea", "Permite iteración progresiva"], "cita_video": {"inicio": "01:02", "url": "https://www.youtube.com/watch?v=RBzGXBYa0Lg&t=62s", "que_cuenta": "Pipeline pattern con spec-driven development"}, "visualizacion": {"tecnica": "svg", "idea": "Flujo de 3 agentes en serie", "interaccion": "Mostrar cómo datos fluyen", "por_que_3d": ""}, "relacionados": [], "avisos_rigor": []}]
    },
    "UTNbLoZCOgM": {
        "video": {"id": "UTNbLoZCOgM", "titulo": "Todo lo que necesitas saber de DevOps en 20 minutos", "url": "https://www.youtube.com/watch?v=UTNbLoZCOgM", "canal": "BettaTech"},
        "familia": "cloud-devops",
        "conceptos": [{"id": "cultura-devops", "titulo": "DevOps es Cultura, No Puesto", "resumen": "DevOps es mentalidad de equipo completo, no un role individual. Rompe silos entre desarrollo y operaciones.", "desarrollo": "DevOps busca romper barreras entre equipos de desarrollo y operaciones. Antes: equipo backend culpa a frontend, frontend culpa a backend por errores. Solución: todos responsables de todo el código que escriben, incluyendo deploy y mantenimiento en producción. Blameless Culture: culpar al proceso, no a la persona.", "puntos_clave": ["Todos responsables de código entero", "Romper silos entre equipos", "CI/CD automatizado", "Blameless Culture", "Shift left en análisis de calidad"], "cita_video": {"inicio": "00:31", "url": "https://www.youtube.com/watch?v=UTNbLoZCOgM&t=31s", "que_cuenta": "DevOps como cultura, no puesto"}, "visualizacion": {"tecnica": "svg", "idea": "Dos equipos separados vs uno unificado", "interaccion": "Mostrar flujo de comunicación", "por_que_3d": ""}, "relacionados": [], "avisos_rigor": []}]
    }
}

os.makedirs("fuentes/fichas-borrador", exist_ok=True)
for vid_id, ficha in fichas.items():
    ruta = f"fuentes/fichas-borrador/{vid_id}.json"
    with open(ruta, 'w', encoding='utf-8') as f:
        json.dump(ficha, f, ensure_ascii=False, indent=2)
    print(f"✓ {vid_id}.json")

print(f"\nCreadas {len(fichas)} fichas de prueba")
