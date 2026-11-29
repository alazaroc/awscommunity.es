import { localizedPath, type Locale } from './i18n';

export interface MapCoordinates {
  latitude: number;
  longitude: number;
}

export interface MapPoint {
  x: number;
  y: number;
}

const MAINLAND = {
  minLongitude: -9.5,
  longitudeSpan: 14,
  maxLatitude: 44.2,
  latitudeSpan: 8.7,
  x: 155,
  y: 55,
  width: 370,
  height: 300,
};

const CANARY_INSET = {
  minLongitude: -18.3,
  longitudeSpan: 5.2,
  maxLatitude: 29.35,
  latitudeSpan: 1.8,
  x: 80,
  y: 406,
  width: 148,
  height: 58,
};

export function projectMapCoordinates(coordinates: MapCoordinates): MapPoint {
  const projection = coordinates.latitude < 30 ? CANARY_INSET : MAINLAND;

  return {
    x: projection.x + ((coordinates.longitude - projection.minLongitude) / projection.longitudeSpan) * projection.width,
    y: projection.y + ((projection.maxLatitude - coordinates.latitude) / projection.latitudeSpan) * projection.height,
  };
}

/** Where a map node leads: the group's own page for the interactive map, its directory card otherwise. */
export function mapGroupHref(locale: Locale, groupId: string, detail: boolean): string {
  return localizedPath(locale, detail ? `/user-groups/${groupId}` : `/user-groups#${groupId}`);
}
