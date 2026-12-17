const byte ledPins[] = {2, 3, 4, 5};
const byte ledCount = sizeof(ledPins) / sizeof(ledPins[0]);

void setup() {
  Serial.begin(9600);

  for (byte index = 0; index < ledCount; index++) {
    pinMode(ledPins[index], OUTPUT);
    digitalWrite(ledPins[index], LOW);
  }
}

void loop() {
  if (Serial.available() == 0) {
    return;
  }

  String command = Serial.readStringUntil('\n');
  command.trim();

  const int firstComma = command.indexOf(',');
  const int secondComma = command.indexOf(',', firstComma + 1);
  if (!command.startsWith("LED,") || firstComma < 0 || secondComma < 0) {
    Serial.println("ERR,BAD_FORMAT");
    return;
  }

  const String idText = command.substring(firstComma + 1, secondComma);
  const String stateText = command.substring(secondComma + 1);
  const int id = idText.toInt();

  if (id < 1 || id > ledCount || (stateText != "0" && stateText != "1")) {
    Serial.println("ERR,INVALID_VALUE");
    return;
  }

  const byte state = stateText == "1" ? HIGH : LOW;
  digitalWrite(ledPins[id - 1], state);

  Serial.print("OK,");
  Serial.print(id);
  Serial.print(',');
  Serial.println(state == HIGH ? 1 : 0);
}
