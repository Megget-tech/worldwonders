import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export function WorldMap({ onLocationSelect, selectedLocation, showResults, correctLocation, submissions, zoomArea }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map
    const map = L.map(mapRef.current).setView([20, 0], 2);

    // Use CartoDB Positron NoLabels - no country or city names!
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Handle click to select location
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || showResults) return;

    const handleClick = (e) => {
      const { lat, lng } = e.latlng;
      onLocationSelect(lat, lng);
    };

    map.on('click', handleClick);

    return () => {
      map.off('click', handleClick);
    };
  }, [onLocationSelect, showResults]);

  // Show selected location marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    if (selectedLocation && !showResults) {
      const marker = L.marker([selectedLocation.lat, selectedLocation.lng])
        .addTo(map)
        .bindPopup('Din gissning');
      markersRef.current.push(marker);
    }
  }, [selectedLocation, showResults]);

  // Show results
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !showResults) return;

    // Clear previous markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Show correct location
    if (correctLocation) {
      const correctIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });

      const correctMarker = L.marker([correctLocation.lat, correctLocation.lng], { icon: correctIcon })
        .addTo(map)
        .bindPopup(`<b>${correctLocation.name}</b><br>${correctLocation.country}`)
        .openPopup();
      markersRef.current.push(correctMarker);

      // Show all player submissions
      if (submissions) {
        const colors = ['red', 'blue', 'orange', 'violet', 'yellow', 'grey'];

        submissions.forEach((sub, index) => {
          const colorIndex = index % colors.length;
          const color = colors[colorIndex];

          const playerIcon = L.icon({
            iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
          });

          const playerMarker = L.marker([sub.lat, sub.lng], { icon: playerIcon })
            .addTo(map)
            .bindPopup(`
              <b>${sub.playerName}</b><br>
              Avstånd: ${Math.round(sub.distance)} km<br>
              Platspoäng: ${sub.locationScore}<br>
              Frågepoäng: ${sub.questionScore}<br>
              <b>Total: ${sub.totalScore}</b>
            `);
          markersRef.current.push(playerMarker);

          // Draw line from guess to correct location
          const line = L.polyline(
            [[sub.lat, sub.lng], [correctLocation.lat, correctLocation.lng]],
            { color: color, weight: 2, opacity: 0.6 }
          ).addTo(map);
          markersRef.current.push(line);
        });
      }

      // Fit map to show all markers
      if (markersRef.current.length > 0) {
        const group = L.featureGroup(markersRef.current.filter(m => m instanceof L.Marker));
        map.fitBounds(group.getBounds().pad(0.1));
      }
    }
  }, [showResults, correctLocation, submissions]);

  // Handle zoom area (lifeline)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !zoomArea) return;

    map.setView([zoomArea.lat, zoomArea.lng], zoomArea.zoom);
  }, [zoomArea]);

  return (
    <div
      ref={mapRef}
      style={{
        height: '100%',
        width: '100%',
        cursor: showResults ? 'default' : 'crosshair'
      }}
    />
  );
}
