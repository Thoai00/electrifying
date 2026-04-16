import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export default function GeomanSidebar() {
  const map = useMap();

  useEffect(() => {
    if (!map || !map.pm) return;
    map.pm.addControls({
      drawPolyline: false,
      drawRectangle: false,
      drawPolygon: false,
      drawCircle: false,
      drawMarker: false,
      drawCircleMarker: false,
      drawText: false,
      editMode: false,
      dragMode: false,
      cutPolygon: false,
      removalMode: false,
      rotateMode: false,
    });

    map.pm.setGlobalOptions({ 
      snappable: true, 
      snapDistance: 20,
    });
  }, [map]);

  return null;
}