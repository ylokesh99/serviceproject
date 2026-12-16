export interface ServiceArea {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  pincode: string;
}

export const KAKINADA_AREAS: ServiceArea[] = [
  {
    name: "Bhanugudi Junction",
    city: "Kakinada",
    latitude: 16.9604,
    longitude: 82.2381,
    pincode: "533003",
  },
  {
    name: "Sarpavaram Junction",
    city: "Kakinada",
    latitude: 16.9935,
    longitude: 82.2469,
    pincode: "533005",
  },
  {
    name: "Gandhi Nagar",
    city: "Kakinada",
    latitude: 16.9685,
    longitude: 82.2356,
    pincode: "533004",
  },
  {
    name: "Jagannaickpur",
    city: "Kakinada",
    latitude: 16.9422,
    longitude: 82.2286,
    pincode: "533002",
  },
  {
    name: "Suryaraopeta",
    city: "Kakinada",
    latitude: 16.9562,
    longitude: 82.2345,
    pincode: "533001",
  },
  {
    name: "Ramanayyapeta",
    city: "Kakinada",
    latitude: 16.9794,
    longitude: 82.2428,
    pincode: "533005",
  },
  {
    name: "Vakalapudi",
    city: "Kakinada",
    latitude: 17.0072,
    longitude: 82.2621,
    pincode: "533005",
  },
  {
    name: "Turangi",
    city: "Kakinada",
    latitude: 16.9301,
    longitude: 82.2215,
    pincode: "533016",
  },
  {
    name: "Kakinada",
    city: "Kakinada",
    latitude: 16.9891,
    longitude: 82.2475,
    pincode: "533001",
  },
];

export const HYDERABAD_ONLY_AREAS: ServiceArea[] = [
  {
    name: "Madhapur",
    city: "Hyderabad",
    latitude: 17.4486,
    longitude: 78.3908,
    pincode: "500081",
  },
  {
    name: "Kukatpally",
    city: "Hyderabad",
    latitude: 17.4948,
    longitude: 78.3996,
    pincode: "500072",
  },
  {
    name: "Gachibowli",
    city: "Hyderabad",
    latitude: 17.4401,
    longitude: 78.3489,
    pincode: "500032",
  },
  {
    name: "Kondapur",
    city: "Hyderabad",
    latitude: 17.4622,
    longitude: 78.3568,
    pincode: "500084",
  },
  {
    name: "Miyapur",
    city: "Hyderabad",
    latitude: 17.4968,
    longitude: 78.3614,
    pincode: "500049",
  },
  {
    name: "Ameerpet",
    city: "Hyderabad",
    latitude: 17.4375,
    longitude: 78.4483,
    pincode: "500016",
  },
  {
    name: "Banjara Hills",
    city: "Hyderabad",
    latitude: 17.4156,
    longitude: 78.4347,
    pincode: "500034",
  },
  {
    name: "Hitech City",
    city: "Hyderabad",
    latitude: 17.4435,
    longitude: 78.3772,
    pincode: "500081",
  },
  {
    name: "Jubilee Hills",
    city: "Hyderabad",
    latitude: 17.4326,
    longitude: 78.4071,
    pincode: "500033",
  },
  {
    name: "Begumpet",
    city: "Hyderabad",
    latitude: 17.4436,
    longitude: 78.4673,
    pincode: "500016",
  },
  {
    name: "Secunderabad",
    city: "Hyderabad",
    latitude: 17.4399,
    longitude: 78.4983,
    pincode: "500003",
  },
  {
    name: "Tolichowki",
    city: "Hyderabad",
    latitude: 17.3996,
    longitude: 78.4148,
    pincode: "500008",
  },
];

/** Combined areas for dropdowns & datalists (Kakinada + Hyderabad) */
export const HYDERABAD_AREAS: ServiceArea[] = [
  ...KAKINADA_AREAS,
  ...HYDERABAD_ONLY_AREAS,
];

export const SERVICE_AREAS: ServiceArea[] = HYDERABAD_AREAS;

/**
 * Haversine distance in kilometers between two lat/lng coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function findAreaCoordinates(
  areaName: string
): { latitude: number; longitude: number; city?: string } {
  const normalized = areaName.trim().toLowerCase();
  const match = SERVICE_AREAS.find(
    (a) =>
      a.name.toLowerCase() === normalized ||
      normalized.includes(a.name.toLowerCase())
  );
  return match
    ? { latitude: match.latitude, longitude: match.longitude, city: match.city }
    : { latitude: 16.9891, longitude: 82.2475, city: "Kakinada" };
}
