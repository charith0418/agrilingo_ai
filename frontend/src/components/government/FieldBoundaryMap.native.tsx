import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, Polygon, Polyline } from 'react-native-maps';
import type { FieldBoundaryMapProps } from '@/utils/fieldBoundary';

// About 200 metres of latitude around a field. The farmer can pinch to zoom.
const FIELD_ZOOM = { latitudeDelta: 0.0018, longitudeDelta: 0.0024 };
export default function FieldBoundaryMap({
  points, center, centerRequest, editable, showPolygon, onPoint,
  locationPoint, locationAccuracy, locationLabel,
}: FieldBoundaryMapProps) {
  const map = useRef<MapView>(null);
  const initialCenter = useRef(center);
  const initial = initialCenter.current;
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (mapReady && center) {
      map.current?.animateToRegion({
        latitude: center.latitude, longitude: center.longitude, ...FIELD_ZOOM,
      }, 600);
    }
  }, [mapReady, center, centerRequest]);

  return (
    <View style={s.frame}>
      <MapView
        ref={map}
        style={s.map}
        mapType="satellite"
        rotateEnabled={false}
        pitchEnabled={false}
        zoomEnabled
        onMapReady={() => setMapReady(true)}
        initialRegion={initial
          ? { latitude: initial.latitude, longitude: initial.longitude, ...FIELD_ZOOM }
          : { latitude: 7.8, longitude: 80.7, latitudeDelta: 5, longitudeDelta: 5 }}
        onPress={event => { if (editable) onPoint(event.nativeEvent.coordinate); }}
      >
        {locationPoint && typeof locationAccuracy === 'number' && locationAccuracy > 0 && locationAccuracy <= 500 && (
          <Circle center={locationPoint} radius={locationAccuracy}
            strokeColor="rgba(47,137,231,0.85)" fillColor="rgba(47,137,231,0.15)" strokeWidth={2} />
        )}
        {locationPoint && <Marker coordinate={locationPoint} title={locationLabel} pinColor="#2479DD" />}
        {points.length >= 3 && showPolygon ? (
          <Polygon coordinates={points} strokeColor="#FFDF6C" strokeWidth={3} fillColor="rgba(56,170,89,0.36)" />
        ) : points.length >= 2 ? (
          <Polyline coordinates={points} strokeColor="#FFDF6C" strokeWidth={3} />
        ) : null}
        {editable ? points.map((point, i) => (
          <Marker key={i} coordinate={point} title={String(i + 1)} pinColor={i === 0 ? '#E8A829' : '#1D8547'} />
        )) : points.length ? (
          <>
            <Marker coordinate={points[0]!} pinColor="#E8A829" />
            {points.length > 1 && <Marker coordinate={points[points.length - 1]!} pinColor="#1D8547" />}
          </>
        ) : null}
      </MapView>
    </View>
  );
}

const s = StyleSheet.create({
  frame: { height: 360, borderRadius: 16, overflow: 'hidden', backgroundColor: '#B9C9A9' },
  map: { width: '100%', height: '100%' },
});
