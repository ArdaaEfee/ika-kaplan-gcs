"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export function useMavlink(url, isStopped = false) {
  const [telemetry, setTelemetry] = useState({
    groundSpeed: 0,
    heading: 0,
    roll: 0,
    pitch: 0,
    batteryRemaining: 0,
    batteryVoltage: 0,
    gpsSatellites: 0,
    gpsAccuracy: 0,
    signalStrength: 0,
    datalink: "NO DATA",
    operationDuration: "00:00:00",
    armed: false,
    flightMode: "MANUAL",
    temp: 0.0,
    pingMs: 0,
  });

  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const wsRef = useRef(null);

  const addMessage = useCallback((msg, type = "info") => {
    setMessages((prev) => {
      const newMessages = [...prev, { time: new Date().toLocaleTimeString(), text: msg, type }];
      if (newMessages.length > 5) return newMessages.slice(1);
      return newMessages;
    });
  }, []);

  useEffect(() => {
    let ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      addMessage("Telemetry connected", "success");
    };

    ws.onclose = () => {
      setConnected(false);
      addMessage("Telemetry disconnected", "error");
    };

    ws.onerror = (error) => {
      console.error("WebSocket Error:", error);
      addMessage("Telemetry connection error", "error");
    };

    ws.onmessage = (event) => {
      if (isStopped) return; // ignore incoming data when system is stopped

      try {
        const data = JSON.parse(event.data);
        const msgType = data._type || data.mavpackettype;

        if (data.time_boot_ms) {
          const totalSeconds = Math.floor(data.time_boot_ms / 1000);
          const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
          const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
          const seconds = (totalSeconds % 60).toString().padStart(2, '0');
          setTelemetry((prev) => ({ ...prev, operationDuration: `${hours}:${minutes}:${seconds}` }));
        }

        if (msgType === "GLOBAL_POSITION_INT") {
          setTelemetry((prev) => ({
            ...prev,
            heading: data.hdg / 100,
          }));
        } else if (msgType === "VFR_HUD") {
          setTelemetry((prev) => ({
            ...prev,
            groundSpeed: data.groundspeed,
          }));
        } else if (msgType === "ATTITUDE") {
          setTelemetry((prev) => ({
            ...prev,
            roll: data.roll,
            pitch: data.pitch,
          }));
        } else if (msgType === "SYS_STATUS") {
          setTelemetry((prev) => ({
            ...prev,
            batteryVoltage: data.voltage_battery / 1000,
            batteryRemaining: data.battery_remaining,
          }));
        } else if (msgType === "GPS_RAW_INT") {
          setTelemetry((prev) => ({
            ...prev,
            gpsSatellites: data.satellites_visible,
            gpsAccuracy: data.eph / 100,
          }));
        } else if (msgType === "SCALED_PRESSURE") {
          setTelemetry((prev) => ({
            ...prev,
            temp: data.temperature / 100,
          }));
        } else if (msgType === "RADIO_STATUS") {
          setTelemetry((prev) => ({
            ...prev,
            signalStrength: data.rssi,
            pingMs: data.remnoise,
            datalink: "LINK OK",
          }));
        } else if (msgType === "HEARTBEAT") {
          const isArmed = (data.base_mode & 128) !== 0;
          setTelemetry((prev) => ({ ...prev, armed: isArmed }));
        }
      } catch (err) {
        console.error("Error parsing MAVLink data:", err);
      }
    };

    return () => {
      if (ws.readyState === 1) {
        ws.close();
      }
    };
  }, [url, addMessage, isStopped]);

  return { telemetry, connected, messages, addMessage, wsRef };
}
