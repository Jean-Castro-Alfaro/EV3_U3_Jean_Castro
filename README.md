# Control de 4 LEDs con React y Arduino

Panel web en React que enciende y apaga cuatro LEDs conectados a Arduino. La comunicación se realiza por USB con Web Serial API, sin servidor adicional.

## Materiales

- Arduino Uno o placa compatible
- 4 LEDs
- 4 resistencias de 220 Ω
- Cables jumper y cable USB

Los cuatro botones de control están en la página web; no hace falta conectar pulsadores físicos.

## Cableado

Para cada LED, conecta en serie:

| LED | Conexión |
| --- | --- |
| 1 | Pin D2 → pata larga (ánodo); pata corta (cátodo) → resistencia 220 Ω → GND |
| 2 | Pin D3 → pata larga (ánodo); pata corta (cátodo) → resistencia 220 Ω → GND |
| 3 | Pin D4 → pata larga (ánodo); pata corta (cátodo) → resistencia 220 Ω → GND |
| 4 | Pin D5 → pata larga (ánodo); pata corta (cátodo) → resistencia 220 Ω → GND |

El orden entre LED y resistencia puede invertirse, siempre que ambos estén en serie. Comparte GND de Arduino con las cuatro ramas. No conectes un LED directamente entre un pin y GND sin resistencia.

## Preparación

1. Abre `arduino/ControlLEDs/ControlLEDs.ino` en Arduino IDE, selecciona tu placa y puerto, y sube el sketch.
2. Instala las dependencias del panel: `npm install`.
3. Inicia React: `npm run dev`.
4. Abre en Chrome o Edge la dirección local que muestra Vite (normalmente `http://localhost:5173`).
5. Pulsa **Conectar Arduino**, elige el puerto de la placa y permite el acceso. Cierra el Monitor Serial de Arduino IDE si está abierto.
6. Usa los botones **Encender** y **Apagar** de cada tarjeta.

Web Serial requiere Chrome o Edge de escritorio y un contexto seguro, como `localhost` o HTTPS.

## Protocolo serial

La app transmite líneas a 9600 baudios con el formato `LED,<id>,<estado>`, por ejemplo `LED,2,1` para encender el LED conectado a D3. Arduino confirma con `OK,<id>,<estado>`.
