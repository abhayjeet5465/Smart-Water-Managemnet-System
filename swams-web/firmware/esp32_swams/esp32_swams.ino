/*
  SWaMS — ESP32 firmware (example)
  ---------------------------------
  Reads sensors, connects to WiFi, and POSTs a JSON reading to the
  backend's /api/readings/ingest endpoint every few seconds. The backend
  persists it to MongoDB and pushes it to every connected web/mobile
  client over WebSocket instantly.

  BEFORE UPLOADING:
  1. Fill in WIFI_SSID / WIFI_PASSWORD below.
  2. Fill in SERVER_URL — your computer's LAN IP (not "localhost") while
     developing, e.g. "http://192.168.1.100:4000". Find it with
     `ipconfig` (Windows) or `ifconfig`/`ip addr` (Mac/Linux). The ESP32
     and your backend must be on the same WiFi network for this to work.
  3. In backend/.env, set SIMULATOR_ENABLED=false once this is running,
     so the simulator's fake data doesn't overwrite your real readings.
  4. Wire up your actual sensors and replace the placeholder read
     functions below with real sensor library calls (see comments).

  LIBRARIES USED (install via Arduino Library Manager):
  - WiFi (bundled with ESP32 board package)
  - HTTPClient (bundled with ESP32 board package)
  - ArduinoJson (by Benoit Blanchon)
  - DHT sensor library (by Adafruit) — if using a real DHT22
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ---- CONFIG -------------------------------------------------------------
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL = "http://192.168.29.15:4000/api/readings/ingest";
const unsigned long SEND_INTERVAL_MS = 1000; // send a reading every 1 second

// ---- SENSOR PINS (adjust to your wiring) --------------------------------
const int SOIL_MOISTURE_PIN = 34;   // analog
const int RAIN_SENSOR_PIN = 35;     // analog or digital, depending on module
const int WATER_LEVEL_PIN = 32;     // analog (e.g. ultrasonic or float sensor via ADC)
const int FLOW_SENSOR_PIN = 27;     // digital, pulse-counting
const int PUMP_RELAY_PIN = 26;      // digital output, drives the pump relay
const int VALVE_RELAY_PIN = 25;     // digital output, drives the solenoid valve
// DHT22 (temperature + humidity) typically needs the DHT library on a
// digital pin, e.g.:
//   #include <DHT.h>
//   #define DHT_PIN 4
//   DHT dht(DHT_PIN, DHT22);
//   dht.begin();  // in setup()

unsigned long lastSend = 0;
volatile long flowPulseCount = 0;

void IRAM_ATTR onFlowPulse() {
  flowPulseCount++;
}

void setup() {
  Serial.begin(115200);

  pinMode(PUMP_RELAY_PIN, OUTPUT);
  pinMode(VALVE_RELAY_PIN, OUTPUT);
  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), onFlowPulse, FALLING);

  // dht.begin(); // uncomment once you've wired a real DHT22

  connectWiFi();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  if (millis() - lastSend >= SEND_INTERVAL_MS) {
    lastSend = millis();
    sendReading();
  }
}

void connectWiFi() {
  Serial.printf("Connecting to WiFi \"%s\"...\n", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\nConnected. IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\nWiFi connection failed — will retry in the main loop.");
  }
}

// ---- Sensor reads (replace with real sensor logic) ----------------------
// These use simple analog-read + map() as a starting point. Swap in your
// sensor's actual calibration curve / library calls.

float readSoilMoisturePercent() {
  int raw = analogRead(SOIL_MOISTURE_PIN);
  // Typical capacitive soil sensors read HIGH when dry, LOW when wet —
  // adjust the calibration values (dryRaw/wetRaw) to your specific sensor.
  int dryRaw = 3000, wetRaw = 1200;
  float pct = 100.0 - (float)(raw - wetRaw) / (dryRaw - wetRaw) * 100.0;
  return constrain(pct, 0, 100);
}

bool readRainDetected() {
  int raw = analogRead(RAIN_SENSOR_PIN);
  return raw < 2000; // lower reading = wet on most rain sensor modules
}

float readTankLevelPercent() {
  int raw = analogRead(WATER_LEVEL_PIN);
  return constrain(map(raw, 0, 4095, 0, 100), 0, 100);
}

float readFlowRateLpm() {
  // Pulses-per-liter varies by sensor model (commonly ~450 for YF-S201).
  const float PULSES_PER_LITER = 450.0;
  noInterrupts();
  long pulses = flowPulseCount;
  flowPulseCount = 0;
  interrupts();
  float litersThisInterval = pulses / PULSES_PER_LITER;
  float minutesElapsed = SEND_INTERVAL_MS / 60000.0;
  return litersThisInterval / minutesElapsed;
}

// Placeholder — replace with dht.readTemperature() / dht.readHumidity()
float readTemperatureC() { return 28.0 + (analogRead(0) % 10) * 0.3; }
float readHumidityPercent() { return 55.0 + (analogRead(0) % 20); }

void sendReading() {
  if (WiFi.status() != WL_CONNECTED) return;

  StaticJsonDocument<512> doc;
  doc["soilMoisture"] = readSoilMoisturePercent();
  doc["temperature"] = readTemperatureC();
  doc["humidity"] = readHumidityPercent();
  doc["rain"] = readRainDetected();
  doc["tankLevel"] = readTankLevelPercent();
  doc["flowRate"] = readFlowRateLpm();
  doc["pumpOn"] = digitalRead(PUMP_RELAY_PIN) == HIGH;
  doc["valveOpen"] = digitalRead(VALVE_RELAY_PIN) == HIGH;
  doc["wifiConnected"] = true;
  doc["systemHealth"] = "good";
  doc["zone"] = "Terrace Garden";

  String payload;
  serializeJson(doc, payload);

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  int statusCode = http.POST(payload);

  if (statusCode > 0) {
    Serial.printf("Sent reading — server responded %d\n", statusCode);
  } else {
    Serial.printf("POST failed: %s\n", http.errorToString(statusCode).c_str());
  }
  http.end();
}

// ---- Called from your pump/valve control logic if you poll commands -----
// The current backend is push-from-device only (ESP32 -> server). If you
// want the app to be able to command the pump/valve, the simplest option
// is to have the ESP32 poll GET /api/readings/latest on each loop and act
// on the pumpOn/valveOpen fields it returns, e.g.:
//
//   HTTPClient http;
//   http.begin("http://192.168.1.100:4000/api/readings/latest");
//   int code = http.GET();
//   if (code == 200) {
//     StaticJsonDocument<512> resDoc;
//     deserializeJson(resDoc, http.getString());
//     digitalWrite(PUMP_RELAY_PIN, resDoc["pumpOn"] ? HIGH : LOW);
//     digitalWrite(VALVE_RELAY_PIN, resDoc["valveOpen"] ? HIGH : LOW);
//   }
//   http.end();
