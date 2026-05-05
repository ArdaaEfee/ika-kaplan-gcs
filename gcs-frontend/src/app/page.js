"use client";

import { useState, useEffect, useRef } from "react";
import { useMavlink } from "../hooks/useMavlink";

export default function Home() {
  const [isStopped, setIsStopped] = useState(false);
  const { telemetry, connected, messages, addMessage } = useMavlink("ws://localhost:8000/ws", isStopped);

  const [autonomyMode, setAutonomyMode] = useState(false);
  const [halfAutonomyMode, setHalfAutonomyMode] = useState(true);
  const [currentTime, setCurrentTime] = useState("00:00:00");

  const toggleSystemState = () => {
    setIsStopped(!isStopped);
    addMessage(isStopped ? "System Started" : "SYSTEM EMERGENCY STOP", isStopped ? "success" : "error");
  };

  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const cam1Ref = useRef(null);
  const cam2Ref = useRef(null);

  useEffect(() => {
    if (isStopped) return;

    let currentStream = null;
    async function startWebcam() {
      try {
        currentStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (cam1Ref.current) cam1Ref.current.srcObject = currentStream;
        if (cam2Ref.current) cam2Ref.current.srcObject = currentStream;
        addMessage("Webcams connected successfully", "success");
      } catch (err) {
        addMessage("Failed to access webcams", "error");
      }
    }
    startWebcam();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
      if (cam1Ref.current) cam1Ref.current.srcObject = null;
      if (cam2Ref.current) cam2Ref.current.srcObject = null;
    };
  }, [isStopped]);

  return (
    <main className="main-container">
      {/* HEADER */}
      <header className="top-header">
        <h1 className="main-title">KAPLAN GROUND CONTROL STATION</h1>
        <div className="header-switches">
          <div className="switch-wrapper">
            <span className="switch-label">AUTONOMY MODE</span>
            <label className="switch">
              <input type="checkbox" checked={autonomyMode} onChange={(e) => setAutonomyMode(e.target.checked)} disabled={isStopped} />
              <span className={`slider round ${isStopped ? 'disabled' : ''}`}></span>
            </label>
          </div>
          <div className="switch-wrapper">
            <span className="switch-label">HALF AUTONOMY MODE</span>
            <label className="switch">
              <input type="checkbox" checked={halfAutonomyMode} onChange={(e) => setHalfAutonomyMode(e.target.checked)} disabled={isStopped} />
              <span className={`slider round ${isStopped ? 'disabled' : ''}`}></span>
            </label>
          </div>
        </div>
        <div className="header-icons">
          <button className="icon-btn">
            <svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492zM5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0z"/><path d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52l-.094-.319zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115l.094-.319z"/></svg>
          </button>
        </div>
      </header>

      {/* 3 COLUMNS MAIN CONTENT */}
      <div className="content-grid">
        
        {/* LEFT PANEL - Data */}
        <div className="panel data-panel">
          <h2 className="panel-title">Veriler</h2>
          
          <div className="data-grid-2col">
            <DataBox label="SPEED" value={`${telemetry.groundSpeed.toFixed(1)} m/s`} />
            <DataBox label="SATELLITES" value={telemetry.gpsSatellites || "--"} />
          </div>
          
          <div className="data-grid-2col" style={{marginTop: '10px'}}>
            <DataBox label="BATTERY" value={`${telemetry.batteryRemaining.toFixed(0)}%`} />
            <DataBox label="SIGNAL" value={`${telemetry.signalStrength || 0}%`} />
          </div>

          <div className="data-grid-2col" style={{marginTop: '10px'}}>
            <DataBox label="DATALINK" value={telemetry.datalink || "ACTIVE"} />
            <DataBox label="GPS ACCURACY" value={`${(telemetry.gpsAccuracy || 0).toFixed(1)}m`} />
          </div>

          <div className="data-grid-2col" style={{marginTop: '10px'}}>
            <DataBox label="TIME" value={currentTime} />
            <DataBox label="OP. DURATION" value={telemetry.operationDuration || "00:00:00"} />
          </div>

          <div className="data-grid-2col" style={{marginTop: '10px'}}>
            <DataBox label="TEMPERATURE" value={`${(telemetry.temp || 0).toFixed(1)}°C`} />
            <DataBox label="LATENCY" value={`${telemetry.pingMs || 0} ms`} />
          </div>

          <div className="status-list">
            <button 
              className={`btn-system-state ${isStopped ? 'btn-start' : 'btn-stop'}`}
              onClick={toggleSystemState}
            >
              {isStopped ? "START SYSTEM" : "STOP SYSTEM"}
            </button>

            <div className="status-item">
              <span className="status-label">SYSTEM STATUS:</span>
              <span className={`status-value ${isStopped ? 'text-danger' : 'text-safe'}`}>
                {isStopped ? "STOPPED" : "ACTIVE"}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">DRIVE MODE:</span>
              <span className="status-value text-safe">AUTONOMOUS</span>
            </div>
            <div className="status-item">
              <span className="status-label">MISSION STATUS:</span>
              <span className="status-value text-safe">PATROL</span>
            </div>
          </div>
        </div>

        {/* CENTER PANEL - Camera 1 */}
        <div className="panel camera-panel">
          <h2 className="panel-title">MAIN CAMERA (DRIVING)</h2>
          <div className="camera-view">
             <div style={{ position: 'absolute', bottom: '10px', right: '10px', color: 'rgba(255,255,255,0.8)', fontFamily: 'Roboto Mono', fontSize: '0.75rem', backgroundColor: 'rgba(0,0,0,0.6)', padding: '4px 8px', borderRadius: '4px', zIndex: 10 }}>
               CAM-1 | 1080p @ 60 FPS
             </div>
             <video 
               autoPlay muted playsInline ref={cam1Ref} 
               className="main-cam-video" 
             />
          </div>
        </div>

        {/* RIGHT PANEL - Camera 2 */}
        <div className="panel camera-panel">
          <h2 className="panel-title">PTZ CAMERA (OBSERVATION)</h2>
          <div className="camera-view">
             <div style={{ position: 'absolute', bottom: '10px', right: '10px', color: 'rgba(255,255,255,0.8)', fontFamily: 'Roboto Mono', fontSize: '0.75rem', backgroundColor: 'rgba(0,0,0,0.6)', padding: '4px 8px', borderRadius: '4px', zIndex: 10 }}>
               CAM-2 | 1080p @ 30 FPS
             </div>
             <video 
               autoPlay muted playsInline ref={cam2Ref} 
               className="main-cam-video" 
             />
          </div>
        </div>
      </div>

      {/* BOTTOM PANEL - System Messages */}
      <div className="bottom-panel">
        <h3 className="bottom-title">System</h3>
        <div className="system-messages-list">
           {messages.map((msg, i) => (
             <div key={i} className={`msg ${msg.type}`}>
               <span className="msg-time">[{msg.time}]</span> {msg.text}
             </div>
           ))}
        </div>
      </div>

    </main>
  );
}

function DataBox({ label, value }) {
  return (
    <div className="data-box">
      <span className="data-label">{label}</span>
      <span className="data-val mono-text">{value}</span>
    </div>
  );
}
