import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'sensor_data.db');

console.log('[v0] Initializing SQLite database at:', dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('[v0] Error opening database:', err.message);
    process.exit(1);
  }
  console.log('[v0] Connected to SQLite database');
});

db.serialize(() => {
  // Create sensors table
  db.run(`
    CREATE TABLE IF NOT EXISTS sensors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT,
      status TEXT DEFAULT 'offline',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('[v0] Error creating sensors table:', err.message);
    } else {
      console.log('[v0] Sensors table ready');
    }
  });

  // Create sensor_readings table (temperature and humidity)
  db.run(`
    CREATE TABLE IF NOT EXISTS sensor_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sensor_id TEXT NOT NULL,
      temperature REAL,
      humidity REAL,
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sensor_id) REFERENCES sensors(id)
    )
  `, (err) => {
    if (err) {
      console.error('[v0] Error creating sensor_readings table:', err.message);
    } else {
      console.log('[v0] Sensor_readings table ready');
    }
  });

  // Create index for faster queries
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_id 
    ON sensor_readings(sensor_id)
  `, (err) => {
    if (err) {
      console.error('[v0] Error creating index:', err.message);
    } else {
      console.log('[v0] Index created for faster queries');
    }
  });

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_sensor_readings_recorded_at 
    ON sensor_readings(recorded_at)
  `, (err) => {
    if (err) {
      console.error('[v0] Error creating index:', err.message);
    } else {
      console.log('[v0] Timestamp index created');
    }
  });

  // Insert sample sensors if they don't exist
  db.run(`
    INSERT OR IGNORE INTO sensors (id, name, location, status)
    VALUES 
      ('sensor-1', 'Living Room', 'Living Room', 'online'),
      ('sensor-2', 'Bedroom', 'Bedroom', 'online'),
      ('sensor-3', 'Kitchen', 'Kitchen', 'offline')
  `, (err) => {
    if (err) {
      console.error('[v0] Error inserting sample sensors:', err.message);
    } else {
      console.log('[v0] Sample sensors inserted');
    }
  });
});

db.close((err) => {
  if (err) {
    console.error('[v0] Error closing database:', err.message);
    process.exit(1);
  }
  console.log('[v0] Database initialization complete');
  process.exit(0);
});
