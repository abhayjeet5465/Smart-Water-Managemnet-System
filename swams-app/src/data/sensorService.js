import { io } from 'socket.io-client';
import { api, API_URL } from './api';

const socket = io(API_URL, { autoConnect: true, transports: ['websocket'] });

// --- Live readings, pushed over WebSocket -----------------------------
// This is the same backend, same event contract, same data the web app
// uses — so the mobile app and the website always show identical numbers.
export function subscribe(callback) {
  // Seed with a REST fetch in case the socket connects a beat late.
  api.getLatestReading().then(callback).catch(() => {});

  socket.on('reading', callback);
  return () => socket.off('reading', callback);
}

export function subscribeConnectionStatus(callback) {
  socket.on('connect', () => callback(true));
  socket.on('disconnect', () => callback(false));
  callback(socket.connected);
  return () => {
    socket.off('connect');
    socket.off('disconnect');
  };
}

// --- Control actions — thin re-exports of the REST client --------------
export const setPump = (on) => api.setPump(on);
export const setValve = (open) => api.setValve(open);
export const emergencyStop = () => api.emergencyStop();

// --- Garden: zones and plant catalog (thin re-exports) -----------------
export const getPlantCatalog = () => api.getPlants();
export const getZones = () => api.getZones();

// --- AI Smart Mode ------------------------------------------------------
// Mirrors backend/src/utils/aiRecommendation.js exactly, so the banner
// updates instantly with each pushed reading instead of a separate poll.
// This is intentionally rule-based rather than a black-box model so every
// decision can be shown to the user in plain language (per the spec).
// `plant` is optional — an entry from the plant catalog (idealMoistureMin/
// Max). When provided, the recommendation is tailored to that specific
// plant instead of one flat threshold for the whole garden.
export function getAiRecommendation(reading, plant = null) {
  if (!reading) {
    return { action: 'skip', minutes: 0, explanation: 'No sensor data available yet.' };
  }

  const { soilMoisture, rain, temperature } = reading;
  const plantLabel = plant ? ` for ${plant.name}` : '';

  if (rain) {
    return { action: 'skip', minutes: 0, explanation: `Rain detected. Irrigation${plantLabel} skipped to avoid overwatering.` };
  }

  const idealMin = plant ? plant.idealMoistureMin : 55;
  const idealMax = plant ? plant.idealMoistureMax : 55;

  if (soilMoisture >= idealMax) {
    return {
      action: 'skip',
      minutes: 0,
      explanation: plant
        ? `Soil moisture is ${soilMoisture.toFixed(0)}%, within ${plant.name}'s ideal range (${idealMin}–${idealMax}%). No irrigation required.`
        : `Soil moisture is ${soilMoisture.toFixed(0)}%, which is optimal. No irrigation required.`,
    };
  }

  const deficit = idealMin - soilMoisture;
  const heatFactor = temperature > 32 ? 1.3 : 1.0;
  const minutes = Math.max(2, Math.round((Math.max(deficit, 5) / 5) * heatFactor));

  return {
    action: 'irrigate',
    minutes,
    explanation: plant
      ? `Soil moisture is ${soilMoisture.toFixed(0)}%, below ${plant.name}'s ideal range (${idealMin}–${idealMax}%). Rain is not expected today. Recommended irrigation: ${minutes} minutes.`
      : `Soil moisture is ${soilMoisture.toFixed(0)}%. Rain is not expected today. Recommended irrigation: ${minutes} minutes.`,
  };
}
