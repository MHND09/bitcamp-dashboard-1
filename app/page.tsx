'use client';

import { useMqttConnection } from '@/hooks/use-mqtt-connection';
import { SensorCard } from '@/components/sensor-card';
import { ConnectionStatus } from '@/components/connection-status';
import { SensorChart } from '@/components/sensor-chart';
import { Activity, Zap, TrendingUp } from 'lucide-react';

const MQTT_BROKER_URL = process.env.NEXT_PUBLIC_MQTT_BROKER_URL || 'ws://localhost:9001';

export default function Home() {
  const { isConnected, error, sensors } = useMqttConnection(MQTT_BROKER_URL);

  const sensorIds = Object.keys(sensors).sort();

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8 space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-lg">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white">Sensor Dashboard</h1>
          </div>
          <p className="text-slate-400 text-sm flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Real-time monitoring with MQTT
          </p>
        </div>

        {/* Connection Status */}
        <div className="mb-8">
          <ConnectionStatus
            isConnected={isConnected}
            error={error}
            brokerUrl={MQTT_BROKER_URL}
          />
        </div>

        {/* Sensors Grid */}
        {sensorIds.length > 0 ? (
          <>
            {/* Current Data */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {sensorIds.map((sensorId) => (
                <SensorCard
                  key={sensorId}
                  sensorId={sensorId}
                  temperature={sensors[sensorId].temperature}
                  humidity={sensors[sensorId].humidity}
                  status={sensors[sensorId].status as 'online' | 'offline'}
                  lastUpdate={sensors[sensorId].lastUpdate}
                />
              ))}
            </div>

            {/* Charts Section */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-gradient-to-br from-emerald-500 to-cyan-500 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">History & Trends</h2>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {sensorIds.map((sensorId) => (
                  <SensorChart
                    key={`chart-${sensorId}`}
                    sensorId={sensorId}
                    history={sensors[sensorId].history || []}
                  />
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="text-center">
              <div className="inline-flex p-3 bg-slate-800 rounded-lg mb-4">
                <Activity className="w-8 h-8 text-slate-400" />
              </div>
              <h2 className="text-xl font-semibold text-slate-200 mb-2">
                {error ? 'Connection Failed' : 'Waiting for Sensors'}
              </h2>
              <p className="text-slate-400 max-w-md">
                {error
                  ? 'Unable to connect to the MQTT broker. Please check the broker URL and ensure it is running.'
                  : 'Connected to MQTT broker. Sensors will appear here as they publish data.'}
              </p>
              {!error && (
                <div className="mt-4 flex justify-center">
                  <div className="flex gap-2">
                    <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse" />
                    <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse delay-100" />
                    <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse delay-200" />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-800/50">
          <p className="text-xs text-slate-500 text-center">
            Iteration 1: Real-time sensor data from MQTT broker • In-memory history (last 60 points) • No persistence
          </p>
        </div>
      </div>
    </main>
  );
}
