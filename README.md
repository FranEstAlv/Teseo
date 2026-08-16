# La Odisea de Teseo — Fase 1

Primer vertical slice jugable, sin bot ni backend.

## Incluye
- Endless runner naval en Canvas/HTML5.
- Navegación lateral por 3 carriles lógicos.
- Dracmas y Oraciones como recursos.
- Areté como multiplicador/combo.
- Casco de 3 puntos.
- Barcos enemigos y arrecifes.
- Fuego Griego mediante taps/ESPACIO.
- Calor y zona crítica 90–99 %.
- Sobrecalentamiento al 100 %:
  - daño al casco,
  - deflagración,
  - penalización de velocidad,
  - bloqueo del arma durante 18 s.
- Primera vez global del sobrecalentamiento:
  - intervención/cinemática simple de Hefesto,
  - restauración de la nave,
  - el evento se guarda en `localStorage` y no vuelve a repetirse.
- Poseidón aparece como único dios conocido (indicador provisional).

## Ejecutar
No requiere dependencias.

Abre `index.html` directamente en un navegador moderno.

Para una prueba más consistente puedes servir la carpeta:

```bash
python -m http.server 8000
```

y abrir:

```text
http://localhost:8000
```

## Controles
- `←` / `A`: izquierda.
- `→` / `D`: derecha.
- `ESPACIO`: disparar Fuego Griego.
- Móvil: swipe horizontal para navegar y tap rápido para disparar.

## Objetivo de esta fase
Validar exclusivamente:
1. sensación de desplazamiento,
2. lectura de obstáculos,
3. ritmo de taps del Fuego Griego,
4. tensión del medidor de calor,
5. severidad del castigo por sobrecalentamiento.

No se debe expandir todavía a más dioses, tienda, bot o backend hasta validar estas sensaciones.
