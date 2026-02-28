'use client';

import { useEffect, useState, useCallback } from 'react';
import mqtt from 'mqtt';

export interface HistoryPoint {
  timestamp: number;
  temperature?: number;
  humidity?: number;
}

export interface SensorData {
  [sensorId: string]: {
    temperature?: number;
    humidity?: number;
    status?: 'online' | 'offline';
    lastUpdate?: number;
    history: HistoryPoint[];
  };
}

interface MQTTConnectionState {
  isConnected: boolean;
  error: string | null;
  sensors: SensorData;
}

export function useMqttConnection(brokerUrl: string = 'ws://localhost:9001') {
  const [state, setState] = useState<MQTTConnectionState>({
    isConnected: false,
    error: null,
    sensors: {},
  });

  const updateSensorData = useCallback(
    (sensorId: string, field: string, value: number | string) => {
      setState((prevState) => {
        const existingSensor = prevState.sensors[sensorId] || { history: [] };
        const updatedSensor = {
          ...existingSensor,
          [field]: value,
          lastUpdate: Date.now(),
        };

        // Add to history for temperature and humidity (keep last 60 points)
        if ((field === 'temperature' || field === 'humidity') && typeof value === 'number') {
          const newPoint: HistoryPoint = {
            timestamp: Date.now(),
            ...(field === 'temperature' && { temperature: value }),
            ...(field === 'humidity' && { humidity: value }),
          };

          // Merge with last point if same timestamp, otherwise add new
          const history = [...(existingSensor.history || [])];
          if (history.length > 0 && Date.now() - history[history.length - 1].timestamp < 100) {
            history[history.length - 1] = {
              ...history[history.length - 1],
              ...newPoint,
            };
          } else {
            history.push(newPoint);
          }

          // Keep only last 60 points
          if (history.length > 60) {
            history.shift();
          }

          updatedSensor.history = history;
        }

        return {
          ...prevState,
          sensors: {
            ...prevState.sensors,
            [sensorId]: updatedSensor,
          },
        };
      });
    },
    []
  );

  useEffect(() => {
    let client: mqtt.MqttClient | null = null;
    const connectTimeout = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        error: 'Connection timeout. Check MQTT broker URL and ensure it is running.',
      }));
    }, 5000);

    try {
      client = mqtt.connect(brokerUrl, {
        reconnectPeriod: 3000,
        connectTimeout: 4000,
        clean: true,
      });

      client.on('connect', () => {
        console.log('[v0] MQTT connected');
        clearTimeout(connectTimeout);
        setState((prev) => ({
          ...prev,
          isConnected: true,
          error: null,
        }));

        // Subscribe to sensor topics
        client!.subscribe('sensors/+/temperature', (err) => {
          if (err) console.error('[v0] Subscribe error:', err);
        });
        client!.subscribe('sensors/+/humidity', (err) => {
          if (err) console.error('[v0] Subscribe error:', err);
        });
        client!.subscribe('sensors/+/status', (err) => {
          if (err) console.error('[v0] Subscribe error:', err);
        });
      });

      client.on('message', (topic, message) => {
        const parts = topic.split('/');
        if (parts.length === 3) {
          const sensorId = parts[1];
          const fieldType = parts[2];
          const rawString = message.toString();

          console.log(`[v0] Received message on topic ${topic}: ${rawString}`);

          if (fieldType === 'temperature' || fieldType === 'humidity') {
            try {
              // 1. Turn the JSON string into a real object
              const parsedData = JSON.parse(rawString);

              // 2. Pass just the numerical .value to your state
              if (typeof parsedData.value === 'number') {
                updateSensorData(sensorId, fieldType, parsedData.value);
              }
            } catch (error) {
              console.error(`[v0] JSON Parse Error on ${topic}:`, error);
            }
          } else if (fieldType === 'status') {
            // Status is just the word "online" or "offline", no JSON parsing needed
            updateSensorData(sensorId, 'status', rawString as 'online' | 'offline');
          }
        }
      });

      client.on('error', (err) => {
        console.error('[v0] MQTT error:', err);
        setState((prev) => ({
          ...prev,
          isConnected: false,
          error: `Connection failed: ${err.message || 'Unknown error'}`,
        }));
      });

      client.on('disconnect', () => {
        console.log('[v0] MQTT disconnected');
        setState((prev) => ({
          ...prev,
          isConnected: false,
        }));
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to connect to MQTT broker';
      setState((prev) => ({
        ...prev,
        error: errorMsg,
      }));
    }

    return () => {
      clearTimeout(connectTimeout);
      if (client) {
        client.end();
      }
    };
  }, [brokerUrl, updateSensorData]);

  return state;
}
