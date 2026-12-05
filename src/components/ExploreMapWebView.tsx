import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { COLORS } from "@/theme/tokens";
import type { Coordinate, RestaurantWithDistance } from "@/types/models";

interface ExploreMapWebViewProps {
  userLocation: Coordinate;
  restaurants: RestaurantWithDistance[];
  selectedRestaurantId: number | null;
  radiusKm: number | null;
  recenterSignal: number;
  onSelectRestaurant: (restaurantId: number) => void;
}

function buildExploreMapHtml(initialCenter: Coordinate): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      background: #EEF2F6;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #map {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      height: 100vh;
      background: #EEF2F6;
    }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.65; }
    .leaflet-tile-pane { filter: saturate(0.78) brightness(1.03) contrast(0.98); }
    .user-gps-wrap {
      position: relative;
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .user-gps-halo {
      position: absolute;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      background: rgba(15, 41, 66, 0.20);
      animation: pulse 2s infinite ease-out;
    }
    .user-gps-dot {
      position: relative;
      width: 15px;
      height: 15px;
      border-radius: 999px;
      background: #0F2942;
      border: 3px solid #FFFFFF;
      box-shadow: 0 2px 8px rgba(15, 41, 66, 0.35);
    }
    @keyframes pulse {
      0% { transform: scale(0.7); opacity: 0.9; }
      100% { transform: scale(1.5); opacity: 0; }
    }
    .resto-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 4px 9px;
      border-radius: 999px;
      background: #FFFFFF;
      color: #0F2942;
      border: 1.5px solid #0F2942;
      font-weight: 700;
      font-size: 11px;
      white-space: nowrap;
      box-shadow: 0 3px 10px rgba(15, 41, 66, 0.18);
      transform: translate(-50%, -50%);
    }
    .resto-pill.selected {
      background: #0F2942;
      color: #FFFFFF;
      border: 2px solid #FFFFFF;
      transform: translate(-50%, -50%) scale(1.14);
      box-shadow: 0 6px 16px rgba(15, 41, 66, 0.36);
    }
    .star-icon {
      color: #D97706;
      font-size: 11px;
      line-height: 1;
    }
    .offline-banner {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #5A6B7C;
      font-size: 13px;
      text-align: center;
      padding: 28px;
      background: #EEF2F6;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    function loadScript(src, onLoad, onError) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = onLoad;
      s.onerror = onError;
      document.head.appendChild(s);
    }

    function initMap() {
      if (typeof L === 'undefined') {
        document.getElementById('map').innerHTML =
          '<div class="offline-banner"><strong>Mode Peta Offline</strong><br/>Tile peta memerlukan koneksi internet. Kalkulasi jarak Haversine tetap berjalan lokal.</div>';
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
        }
        return;
      }

      var map = L.map('map', {
        zoomControl: false,
        attributionControl: true
      }).setView([${initialCenter.latitude}, ${initialCenter.longitude}], 14);

      var primaryTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      });

      var fallbackAdded = false;
      primaryTiles.on('tileerror', function() {
        if (!fallbackAdded) {
          fallbackAdded = true;
          L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: '&copy; Esri'
          }).addTo(map);
        }
      });
      primaryTiles.addTo(map);

      var userMarker = null;
      var radiusCircle = null;
      var markerLayer = L.layerGroup().addTo(map);

      window.updateExploreMap = function(payload) {
        var userLocation = payload.userLocation;
        var restaurants = payload.restaurants || [];
        var selectedId = payload.selectedId;
        var radiusKm = payload.radiusKm;
        var shouldRecenter = payload.shouldRecenter;

        map.invalidateSize();

        if (userMarker) {
          userMarker.setLatLng([userLocation.latitude, userLocation.longitude]);
        } else {
          var gpsIcon = L.divIcon({
            className: '',
            html: '<div class="user-gps-wrap"><div class="user-gps-halo"></div><div class="user-gps-dot"></div></div>',
            iconSize: [34, 34],
            iconAnchor: [17, 17]
          });
          userMarker = L.marker([userLocation.latitude, userLocation.longitude], {
            icon: gpsIcon,
            interactive: false
          }).addTo(map);
        }

        if (radiusCircle) {
          map.removeLayer(radiusCircle);
          radiusCircle = null;
        }
        if (radiusKm && radiusKm > 0) {
          radiusCircle = L.circle([userLocation.latitude, userLocation.longitude], {
            radius: radiusKm * 1000,
            color: '#1E4E79',
            weight: 2,
            dashArray: '6, 5',
            fillColor: '#1E4E79',
            fillOpacity: 0.11
          }).addTo(map);
        }

        markerLayer.clearLayers();
        restaurants.forEach(function(r) {
          var isSelected = r.restaurant_id === selectedId;
          var icon = L.divIcon({
            className: '',
            html: '<div class="resto-pill ' + (isSelected ? 'selected' : '') + '"><span class="star-icon">&#9733;</span><span>' + Number(r.rating).toFixed(1) + '</span></div>',
            iconSize: [0, 0]
          });
          var m = L.marker([r.latitude, r.longitude], {
            icon: icon,
            zIndexOffset: isSelected ? 1000 : 100
          });
          m.on('click', function() {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SELECT_RESTAURANT', id: r.restaurant_id }));
            }
          });
          m.addTo(markerLayer);
        });

        if (shouldRecenter) {
          if (radiusCircle) {
            map.fitBounds(radiusCircle.getBounds(), {
              paddingTopLeft: [24, 130],
              paddingBottomRight: [24, 240]
            });
          } else {
            map.setView([userLocation.latitude, userLocation.longitude], 14, { animate: true });
          }
        }
      };

      setTimeout(function() {
        map.invalidateSize();
      }, 250);

      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
      }
    }

    // Muat Leaflet dari jsDelivr dengan fallback otomatis ke unpkg
    loadScript(
      'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
      initMap,
      function() {
        loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', initMap, initMap);
      }
    );
  </script>
</body>
</html>`;
}

export function ExploreMapWebView({
  userLocation,
  restaurants,
  selectedRestaurantId,
  radiusKm,
  recenterSignal,
  onSelectRestaurant,
}: ExploreMapWebViewProps) {
  const webViewRef = useRef<WebView<object>>(null);
  const readyRef = useRef(false);
  const lastRecenterRef = useRef(recenterSignal);
  const lastRadiusRef = useRef(radiusKm);
  const [mapLoaded, setMapLoaded] = useState(false);

  const html = useMemo(
    () => buildExploreMapHtml(userLocation),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const pushStateToMap = useCallback(
    (forceRecenter: boolean) => {
      if (!readyRef.current || !webViewRef.current) return;
      const payload = {
        userLocation,
        restaurants: restaurants.map((r) => ({
          restaurant_id: r.restaurant_id,
          latitude: r.latitude,
          longitude: r.longitude,
          rating: r.rating,
        })),
        selectedId: selectedRestaurantId,
        radiusKm,
        shouldRecenter: forceRecenter,
      };
      const js = `window.updateExploreMap && window.updateExploreMap(${JSON.stringify(payload)}); true;`;
      webViewRef.current.injectJavaScript(js);
    },
    [userLocation, restaurants, selectedRestaurantId, radiusKm]
  );

  useEffect(() => {
    const recenterTriggered =
      lastRecenterRef.current !== recenterSignal ||
      lastRadiusRef.current !== radiusKm;
    lastRecenterRef.current = recenterSignal;
    lastRadiusRef.current = radiusKm;
    pushStateToMap(recenterTriggered);
  }, [pushStateToMap, recenterSignal, radiusKm]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "MAP_READY") {
        readyRef.current = true;
        setMapLoaded(true);
        pushStateToMap(true);
      } else if (
        msg.type === "SELECT_RESTAURANT" &&
        typeof msg.id === "number"
      ) {
        onSelectRestaurant(msg.id);
      }
    } catch {
      // Abaikan pesan tidak dikenal
    }
  };

  return (
    <View style={styles.container}>
      <WebView<object>
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://naveats.app" }}
        userAgent="NavEatsGISApp/1.0 (Android; Expo)"
        onMessage={handleMessage}
        onLoadEnd={() => {
          setTimeout(() => {
            if (!readyRef.current) {
              readyRef.current = true;
              setMapLoaded(true);
              pushStateToMap(true);
            }
          }, 600);
        }}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        thirdPartyCookiesEnabled
        nestedScrollEnabled
        androidLayerType="hardware"
        scrollEnabled={false}
        style={styles.webview}
      />

      {!mapLoaded ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat Peta GIS...</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#EEF2F6",
  },
  webview: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#EEF2F6",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2F6",
    gap: 8,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
});
