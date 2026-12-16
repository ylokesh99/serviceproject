"use client";

import React, { useEffect, useRef } from "react";
import type { WorkerProfile } from "@/types";
import "leaflet/dist/leaflet.css";

interface WorkersMapProps {
  centerLat: number;
  centerLng: number;
  centerLabel: string;
  radiusKm: number | null;
  workers: Array<{ worker: WorkerProfile; distanceKm: number }>;
  onSelectWorker?: (worker: WorkerProfile) => void;
}

export function WorkersMap({
  centerLat,
  centerLng,
  centerLabel,
  radiusKm,
  workers,
  onSelectWorker,
}: WorkersMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);

  useEffect(() => {
    let active = true;

    async function initMap() {
      const L = await import("leaflet");
      if (!active || !containerRef.current) return;

      if (!mapRef.current) {
        const map = L.map(containerRef.current, {
          center: [centerLat, centerLng],
          zoom: 12,
          scrollWheelZoom: false,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 18,
        }).addTo(map);

        mapRef.current = map;
        layerGroupRef.current = L.layerGroup().addTo(map);
      }

      const map = mapRef.current;
      const group = layerGroupRef.current;
      if (!map || !group) return;

      group.clearLayers();
      map.setView([centerLat, centerLng], radiusKm && radiusKm <= 5 ? 13 : 12);

      // Customer search center marker
      const customerIcon = L.divIcon({
        className: "kaamnear-center-pin",
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#1e3a8a;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      L.marker([centerLat, centerLng], { icon: customerIcon })
        .bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;"><strong>Your Search Area</strong><br/>${centerLabel}</div>`
        )
        .addTo(group);

      // Radius circle if distance filter is active
      if (radiusKm && radiusKm > 0) {
        L.circle([centerLat, centerLng], {
          radius: radiusKm * 1000,
          color: "#1d4ed8",
          fillColor: "#3b82f6",
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: "6 4",
        }).addTo(group);
      }

      // Worker markers
      workers.forEach(({ worker, distanceKm }) => {
        const color = worker.isAvailable ? "#16a34a" : "#64748b";
        const workerIcon = L.divIcon({
          className: "kaamnear-worker-pin",
          html: `<div style="display:flex;align-items:center;gap:4px;background:${color};color:#ffffff;padding:4px 8px;border-radius:9999px;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.28);">
            <span>₹${worker.wageAmount}</span>
          </div>`,
          iconSize: [56, 26],
          iconAnchor: [28, 13],
        });

        const marker = L.marker([worker.latitude, worker.longitude], {
          icon: workerIcon,
        }).addTo(group);

        const popupDiv = document.createElement("div");
        popupDiv.style.minWidth = "180px";
        popupDiv.style.fontFamily = "system-ui, sans-serif";
        popupDiv.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <img src="${worker.photoUrl}" alt="${worker.fullName}" style="width:36px;height:36px;border-radius:10px;object-fit:cover;"/>
            <div>
              <div style="font-weight:700;font-size:13px;color:#0f172a;">${worker.fullName}</div>
              <div style="font-size:11px;color:#1e40af;font-weight:600;">${worker.profession}</div>
            </div>
          </div>
          <div style="font-size:12px;color:#334155;margin-bottom:8px;">
            <strong>₹${worker.wageAmount}/${worker.wageUnit}</strong> &bull; ${distanceKm} km away<br/>
            <span>${worker.serviceArea} &bull; ★ ${worker.ratingAvg.toFixed(1)}</span>
          </div>
          <div style="display:flex;gap:6px;">
            <a href="/workers/${worker.id}" style="flex:1;text-align:center;padding:6px 8px;border-radius:8px;border:1px solid #cbd5e1;color:#0f172a;font-size:11px;font-weight:700;text-decoration:none;">Profile</a>
            <button type="button" data-req-btn="${worker.id}" style="flex:1;padding:6px 8px;border-radius:8px;border:none;background:#1e3a8a;color:#ffffff;font-size:11px;font-weight:700;cursor:pointer;">Request</button>
          </div>
        `;

        const reqBtn = popupDiv.querySelector(`[data-req-btn="${worker.id}"]`);
        if (reqBtn && onSelectWorker) {
          reqBtn.addEventListener("click", () => onSelectWorker(worker));
        }

        marker.bindPopup(popupDiv);
      });
    }

    initMap();

    return () => {
      active = false;
    };
  }, [centerLat, centerLng, centerLabel, radiusKm, workers, onSelectWorker]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs">
      <div ref={containerRef} className="h-[440px] w-full" />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="h-3 w-3 rounded-full bg-blue-900 inline-block" />
            Search Center ({centerLabel})
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="h-3 w-3 rounded-full bg-green-600 inline-block" />
            Available Worker Pin
          </span>
        </div>
        <span>OpenStreetMap • {centerLabel}</span>
      </div>
    </div>
  );
}
