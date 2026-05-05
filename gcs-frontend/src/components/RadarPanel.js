"use client";

import { useState } from "react";

export default function RadarPanel({ telemetry, addMessage }) {
  const [selectedTarget, setSelectedTarget] = useState("Target 001");
  const [kamikazeState, setKamikazeState] = useState("idle");

  const targets = [
    { id: "Target 001", num: "1", coord: "142.37915", dist: "0.3.02m" },
    { id: "Target 002", num: "2", coord: "142.39062", dist: "0.3.715m" },
    { id: "Target 003", num: "3", coord: "142.37573", dist: "0.3.995m" },
  ];

  return (
    <div className="radar-panel-inner">
      <h2 className="panel-title">KAMIKAZE TARGET POINT</h2>
      
      <div className="radar-circle-wrapper">
         <svg className="radar-plot" viewBox="0 0 200 200" width="100%" height="100%">
            <circle cx="100" cy="100" r="95" fill="none" stroke="#333" strokeWidth="2" strokeDasharray="5,5" />
            <circle cx="100" cy="100" r="70" fill="none" stroke="#222" strokeWidth="1" />
            <circle cx="100" cy="100" r="40" fill="none" stroke="#222" strokeWidth="1" />
            <line x1="100" y1="5" x2="100" y2="195" stroke="#222" />
            <line x1="5" y1="100" x2="195" y2="100" stroke="#222" />
            
            <circle cx="140" cy="80" r="60" fill="rgba(239,68,68,0.3)" />
            <circle cx="100" cy="100" r="4" fill="#4ade80" />
            
            <g>
               <circle cx="130" cy="70" r="4" fill="#ef4444" />
               <text x="136" y="73" fill="#fff" fontSize="9" fontFamily="Roboto Mono">1</text>
            </g>
            <g>
               <circle cx="150" cy="90" r="4" fill="#ef4444" />
               <text x="156" y="93" fill="#fff" fontSize="9" fontFamily="Roboto Mono">2</text>
            </g>
            <g>
               <circle cx="110" cy="130" r="4" fill="#ef4444" />
               <text x="116" y="133" fill="#fff" fontSize="9" fontFamily="Roboto Mono">3</text>
            </g>
            
            <g>
               {kamikazeState === "ready" && (
                 <circle cx="70" cy="140" r="8" fill="none" stroke="#4ade80" strokeWidth="1.5" strokeDasharray="3,3">
                   <animate attributeName="r" values="6;9;6" dur="2s" repeatCount="indefinite" />
                 </circle>
               )}
               {kamikazeState === "diving" && (
                 <circle cx="70" cy="140" r="8" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3,3">
                   <animate attributeName="r" values="6;10;6" dur="0.8s" repeatCount="indefinite" />
                 </circle>
               )}
               <circle cx="70" cy="140" r="5" fill="#3b82f6" />
               <text x="78" y="143" fill="#3b82f6" fontSize="9" fontFamily="Roboto Mono" fontWeight="bold">KMKZ</text>
            </g>
            
            <text x="10" y="20" fill="#a3a3a3" fontSize="8" fontFamily="Roboto Mono">GEOFENCE</text>
         </svg>
      </div>

      <div className="radar-target-list">
         <div className="table-header">
           <span>TARGET ID</span>
           <span>TARGET ID</span>
           <span>DISTANCE</span>
         </div>
         {targets.map((t, idx) => (
           <div key={idx} className={`table-row ${t.id === selectedTarget ? "active-target" : ""}`} onClick={() => setSelectedTarget(t.id)} style={{cursor: 'pointer'}}>
             <span>{t.num} - {t.id}</span>
             <span>{t.coord}</span>
             <span>{t.dist}</span>
           </div>
         ))}
      </div>

      <div className="radar-buttons">
        <button className="btn-radar-action btn-ready" onClick={() => { setKamikazeState("ready"); addMessage("Preparation complete", "success"); }}>READY</button>
        <button className="btn-radar-action btn-dive" onClick={() => { setKamikazeState("diving"); addMessage("Diving initiated", "error"); }}>DIVE</button>
        <button className="btn-radar-action btn-cancel" onClick={() => { setKamikazeState("idle"); addMessage("Cancelled", "info"); }}>CANCEL</button>
      </div>
    </div>
  );
}
