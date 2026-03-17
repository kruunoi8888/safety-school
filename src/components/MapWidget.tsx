import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { School, Incident } from '../types';

import 'leaflet.heat';

// Fix Leaflet icon issue
// @ts-ignore
import icon from 'leaflet/dist/images/marker-icon.png';
// @ts-ignore
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

// Create a red icon for schools with incidents
const redIconUrl = 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png';
let RedIcon = L.icon({
  iconUrl: redIconUrl,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Create a green icon for schools with all resolved incidents
const greenIconUrl = 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png';
let GreenIcon = L.icon({
  iconUrl: greenIconUrl,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Create a blue icon for schools without incidents
const blueIconUrl = 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png';
let BlueIcon = L.icon({
  iconUrl: blueIconUrl,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

function HeatmapLayer({ points }: { points: [number, number, number][] }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !points.length) return;
    
    // @ts-ignore
    const heatLayer = L.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 10,
      gradient: { 
        0.2: 'blue', 
        0.4: 'cyan', 
        0.6: 'lime', 
        0.8: 'yellow', 
        0.9: 'orange', 
        1.0: 'red' 
      }
    }).addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, points]);

  return null;
}

interface MapWidgetProps {
  schools: School[];
  incidents: Incident[];
  center?: [number, number];
  zoom?: number;
  className?: string;
  showMarkers?: boolean;
  showHeatmap?: boolean;
}

export default function MapWidget({ 
  schools = [], 
  incidents = [], 
  center = [13.7367, 100.5231], 
  zoom = 6, 
  className,
  showMarkers = true,
  showHeatmap = false
}: MapWidgetProps) {
  // Ensure schools and incidents are arrays before filtering
  const safeSchools = Array.isArray(schools) ? schools : [];
  const safeIncidents = Array.isArray(incidents) ? incidents : [];

  // Prepare heatmap points (lat, lng, intensity)
  // Intensity is based on the number of incidents and their severity at that location
  const heatmapPoints: [number, number, number][] = safeSchools
    .map(school => {
      const schoolIncidents = safeIncidents.filter(i => i.school_id === school.id);
      if (schoolIncidents.length === 0) return null;
      
      // Calculate intensity based on severity
      const intensity = schoolIncidents.reduce((sum, incident) => {
        const severityWeight = {
          low: 0.2,
          medium: 0.5,
          high: 0.8,
          critical: 1.0
        }[incident.severity || 'medium'] || 0.5;
        return sum + severityWeight;
      }, 0);

      return [school.latitude, school.longitude, Math.min(intensity, 1.5)] as [number, number, number];
    })
    .filter((p): p is [number, number, number] => p !== null);

  return (
    <div className={className}>
      <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {showHeatmap && <HeatmapLayer points={heatmapPoints} />}

        {showMarkers && (
          <MarkerClusterGroup chunkedLoading>
            {safeSchools.map((school) => {
              const schoolIncidents = safeIncidents.filter(i => i.school_id === school.id);
              const pendingCount = schoolIncidents.filter(i => i.status === 'pending').length;
              const resolvedCount = schoolIncidents.filter(i => i.status === 'resolved').length;
              const hasPending = pendingCount > 0;
              const hasIncidents = schoolIncidents.length > 0;
              
              return (
                <Marker 
                  key={`school-${school.id}`} 
                  position={[school.latitude, school.longitude]}
                  icon={!hasIncidents ? BlueIcon : (hasPending ? RedIcon : GreenIcon)}
                >
                  <Popup>
                    <div className="p-1">
                      <h3 className="font-bold text-slate-800">{school.school_name}</h3>
                      <p className="text-xs text-slate-500">{school.type}</p>
                      <p className="text-xs mt-1">{school.province}</p>
                      
                      {schoolIncidents.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {schoolIncidents.slice(0, 3).map(incident => (
                            <div key={incident.id} className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                              <p className="text-[10px] font-bold text-slate-700">{incident.category}</p>
                              {incident.subcategory && <p className="text-[9px] text-slate-500">{incident.subcategory}</p>}
                            </div>
                          ))}
                          {schoolIncidents.length > 3 && <p className="text-[9px] text-slate-400 text-center italic">และอีก {schoolIncidents.length - 3} รายการ...</p>}
                        </div>
                      )}

                      <Link 
                        to={`/report-incident?school_id=${school.id}`}
                        className="relative mt-2 inline-flex items-center justify-center space-x-1 text-red-600 hover:text-red-700 font-bold text-[10px] bg-red-50 px-2 py-1.5 rounded-md w-full transition-all hover:bg-red-100 overflow-visible"
                      >
                        <span>แจ้งเหตุ (เมนูด่วน)</span>
                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                      </Link>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-1">
                        {schoolIncidents.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">ไม่มีรายงานเหตุการณ์</p>
                        ) : (
                          <>
                            {pendingCount > 0 && (
                              <p className="text-xs font-bold text-red-600">
                                รอดำเนินการ: {pendingCount} รายการ
                              </p>
                            )}
                            {resolvedCount > 0 && (
                              <p className="text-xs font-bold text-emerald-600">
                                แก้ไขแล้ว: {resolvedCount} รายการ
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MarkerClusterGroup>
        )}
      </MapContainer>
    </div>
  );
}
