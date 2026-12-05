import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { COLORS } from "@/theme/tokens";
import type { Coordinate } from "@/types/models";

interface TrackingMapWebViewProps {
  restaurantLocation: Coordinate;
  customerLocation: Coordinate;
  courierLocation: Coordinate;
  routeCoordinates: Coordinate[];
  progress: number;
}

function buildTrackingMapHtml(center: Coordinate): string {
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
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.6; }
    .leaflet-tile-pane { filter: saturate(0.78) brightness(1.03) contrast(0.98); }
    .pin-circle {
      width: 38px;
      height: 38px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(15, 41, 66, 0.25);
      border: 2.5px solid #FFFFFF;
    }
    .pin-resto { background: #0F2942; color: #FFFFFF; }
    .pin-home { background: #0F766E; color: #FFFFFF; }
    .pin-courier {
      width: 42px;
      height: 42px;
      border-radius: 999px;
      background: #FFFFFF;
      color: #0F2942;
      border: 2.5px solid #0F2942;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 18px rgba(15, 41, 66, 0.32);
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
      padding: 24px;
      background: #EEF2F6;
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

    function initTrackingMap() {
      if (typeof L === 'undefined') {
        document.getElementById('map').innerHTML =
          '<div class="offline-banner"><strong>Pelacakan Mode Offline</strong><br/>Posisi kurir dan status pengantaran tetap berjalan di latar belakang.</div>';
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'TRACKING_READY' }));
        }
        return;
      }

      var map = L.map('map', { zoomControl: false, attributionControl: true })
        .setView([${center.latitude}, ${center.longitude}], 15);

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

      var restoMarker = null;
      var homeMarker = null;
      var courierMarker = null;
      var fullRouteLine = null;
      var doneRouteLine = null;
      var hasFitted = false;

      var storeSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1-5h16l1 5"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg>';
      var homeSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>';
      var bikeSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h3l2 5.5"/><path d="M9 17.5h4l2-6.5H9.5l-2 3.5"/></svg>';

      window.updateTrackingMap = function(payload) {
        var restaurantLocation = payload.restaurantLocation;
        var customerLocation = payload.customerLocation;
        var courierLocation = payload.courierLocation;
        var routeCoordinates = payload.routeCoordinates || [];
        var progress = payload.progress || 0;

        map.invalidateSize();

        if (!restoMarker) {
          restoMarker = L.marker([restaurantLocation.latitude, restaurantLocation.longitude], {
            icon: L.divIcon({ className: '', html: '<div class="pin-circle pin-resto">' + storeSvg + '</div>', iconSize: [38, 38], iconAnchor: [19, 19] })
          }).addTo(map);
        } else {
          restoMarker.setLatLng([restaurantLocation.latitude, restaurantLocation.longitude]);
        }

        if (!homeMarker) {
          homeMarker = L.marker([customerLocation.latitude, customerLocation.longitude], {
            icon: L.divIcon({ className: '', html: '<div class="pin-circle pin-home">' + homeSvg + '</div>', iconSize: [38, 38], iconAnchor: [19, 19] })
          }).addTo(map);
        } else {
          homeMarker.setLatLng([customerLocation.latitude, customerLocation.longitude]);
        }

        if (!courierMarker) {
          courierMarker = L.marker([courierLocation.latitude, courierLocation.longitude], {
            zIndexOffset: 1000,
            icon: L.divIcon({ className: '', html: '<div class="pin-courier">' + bikeSvg + '</div>', iconSize: [42, 42], iconAnchor: [21, 21] })
          }).addTo(map);
        } else {
          courierMarker.setLatLng([courierLocation.latitude, courierLocation.longitude]);
        }

        var latLngs = routeCoordinates.map(function(c) { return [c.latitude, c.longitude]; });
        if (latLngs.length >= 2) {
          if (fullRouteLine) map.removeLayer(fullRouteLine);
          if (doneRouteLine) map.removeLayer(doneRouteLine);

          fullRouteLine = L.polyline(latLngs, {
            color: '#1E4E79',
            weight: 5,
            opacity: 0.45,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);

          var splitIdx = Math.max(1, Math.round(progress * (latLngs.length - 1)));
          var completedPoints = latLngs.slice(0, splitIdx + 1);
          completedPoints.push([courierLocation.latitude, courierLocation.longitude]);
          doneRouteLine = L.polyline(completedPoints, {
            color: '#0F2942',
            weight: 5.5,
            opacity: 0.95,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);

          if (!hasFitted) {
            hasFitted = true;
            map.fitBounds(fullRouteLine.getBounds(), {
              paddingTopLeft: [44, 72],
              paddingBottomRight: [44, 90]
            });
          }
        }
      };

      setTimeout(function() {
        map.invalidateSize();
      }, 250);

      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'TRACKING_READY' }));
      }
    }

    loadScript(
      'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
      initTrackingMap,
      function() {
        loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', initTrackingMap, initTrackingMap);
      }
    );
  </script>
</body>
</html>`;
}

export function TrackingMapWebView({
  restaurantLocation,
  customerLocation,
  courierLocation,
  routeCoordinates,
  progress,
}: TrackingMapWebViewProps) {
  const webViewRef = useRef<WebView<object>>(null);
  const readyRef = useRef(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  const html = useMemo(
    () => buildTrackingMapHtml(restaurantLocation),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const pushState = useCallback(() => {
    if (!readyRef.current || !webViewRef.current) return;
    const payload = {
      restaurantLocation,
      customerLocation,
      courierLocation,
      routeCoordinates,
      progress,
    };
    webViewRef.current.injectJavaScript(
      `window.updateTrackingMap && window.updateTrackingMap(${JSON.stringify(payload)}); true;`
    );
  }, [
    restaurantLocation,
    customerLocation,
    courierLocation,
    routeCoordinates,
    progress,
  ]);

  useEffect(() => {
    pushState();
  }, [pushState]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "TRACKING_READY") {
        readyRef.current = true;
        setMapLoaded(true);
        pushState();
      }
    } catch {
      // ignore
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
              pushState();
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
          <Text style={styles.loadingText}>Memuat Rute Peta...</Text>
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
