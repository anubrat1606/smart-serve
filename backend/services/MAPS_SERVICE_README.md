# Google Maps Service

## Overview

The Google Maps Service integrates Google Maps API for real-time tracking and route calculation in the SmartServe platform. It provides functionality for calculating routes, estimating arrival times, geocoding addresses, and calculating distance matrices.

## Features

- **Route Calculation**: Calculate optimal driving routes between two locations
- **ETA Calculation**: Estimate arrival times with real-time traffic data
- **Geocoding**: Convert addresses to coordinates
- **Reverse Geocoding**: Convert coordinates to addresses
- **Distance Matrix**: Calculate distances and durations for multiple origin-destination pairs
- **Fallback Support**: Automatic fallback to Leaflet/OpenStreetMap when API is unavailable

## Configuration

### Environment Variables

```bash
# Required for Google Maps features
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### Service Configuration

```javascript
const CONFIG = {
  units: 'metric',           // Distance units (metric or imperial)
  mode: 'driving',           // Travel mode (driving, walking, bicycling, transit)
  cacheTimeout: 300000       // Cache timeout: 5 minutes
};
```

## API Functions

### initMapsClient()

Initialize the Google Maps client with API key.

```javascript
const { initMapsClient } = require('./services/mapsService');

const initialized = initMapsClient();
// Returns: true if successful, false otherwise
```

### isAvailable()

Check if Google Maps service is available.

```javascript
const { isAvailable } = require('./services/mapsService');

if (isAvailable()) {
  // Google Maps API is configured and ready
}
```

### calculateRoute(origin, destination)

Calculate route between two locations.

**Parameters:**
- `origin` (Object): Origin location
  - `lat` (number): Latitude
  - `lng` (number): Longitude
- `destination` (Object): Destination location
  - `lat` (number): Latitude
  - `lng` (number): Longitude

**Returns:** Promise<Object>

```javascript
const { calculateRoute } = require('./services/mapsService');

const origin = { lat: 28.6139, lng: 77.2090 }; // New Delhi
const destination = { lat: 19.0760, lng: 72.8777 }; // Mumbai

const result = await calculateRoute(origin, destination);

if (result.success) {
  console.log('Route:', result.data);
  // {
  //   path: [[lng, lat], [lng, lat], ...],
  //   distance: 1400000,  // meters
  //   distanceText: "1,400 km",
  //   duration: 72000,    // seconds
  //   durationText: "20 hours",
  //   startAddress: "New Delhi, Delhi, India",
  //   endAddress: "Mumbai, Maharashtra, India"
  // }
} else if (result.fallback) {
  // Using fallback straight-line route
  console.log('Fallback route:', result.route);
}
```

### getETA(origin, destination, currentLocation)

Get estimated time of arrival.

**Parameters:**
- `origin` (Object): Origin location
- `destination` (Object): Destination location
- `currentLocation` (Object, optional): Current location for updated ETA

**Returns:** Promise<Object>

```javascript
const { getETA } = require('./services/mapsService');

const origin = { lat: 28.6139, lng: 77.2090 };
const destination = { lat: 28.7041, lng: 77.1025 };
const currentLocation = { lat: 28.6500, lng: 77.1500 };

const result = await getETA(origin, destination, currentLocation);

if (result.success) {
  console.log('ETA:', result.data);
  // {
  //   estimatedArrival: "2024-01-15T14:30:00.000Z",
  //   duration: 1800,  // seconds
  //   durationText: "30 mins",
  //   distance: 15000,  // meters
  //   distanceText: "15 km"
  // }
}
```

### geocodeAddress(address)

Convert address to coordinates.

**Parameters:**
- `address` (string): Address to geocode

**Returns:** Promise<Object>

```javascript
const { geocodeAddress } = require('./services/mapsService');

const result = await geocodeAddress('India Gate, New Delhi');

if (result.success) {
  console.log('Location:', result.data);
  // {
  //   lat: 28.6129,
  //   lng: 77.2295,
  //   formattedAddress: "India Gate, Rajpath, New Delhi, Delhi 110001, India",
  //   placeId: "ChIJC...",
  //   types: ["tourist_attraction", "point_of_interest", "establishment"]
  // }
}
```

### reverseGeocode(lat, lng)

Convert coordinates to address.

**Parameters:**
- `lat` (number): Latitude
- `lng` (number): Longitude

**Returns:** Promise<Object>

```javascript
const { reverseGeocode } = require('./services/mapsService');

const result = await reverseGeocode(28.6139, 77.2090);

if (result.success) {
  console.log('Address:', result.data);
  // {
  //   formattedAddress: "Connaught Place, New Delhi, Delhi 110001, India",
  //   placeId: "ChIJC...",
  //   types: ["locality", "political"],
  //   addressComponents: [...]
  // }
}
```

### getDistanceMatrix(origins, destinations)

Calculate distance matrix for multiple locations.

**Parameters:**
- `origins` (Array<Object>): Array of origin locations
- `destinations` (Array<Object>): Array of destination locations

**Returns:** Promise<Object>

```javascript
const { getDistanceMatrix } = require('./services/mapsService');

const origins = [
  { lat: 28.6139, lng: 77.2090 },
  { lat: 28.7041, lng: 77.1025 }
];

const destinations = [
  { lat: 19.0760, lng: 72.8777 },
  { lat: 13.0827, lng: 80.2707 }
];

const result = await getDistanceMatrix(origins, destinations);

if (result.success) {
  console.log('Matrix:', result.data);
  // {
  //   originAddresses: ["New Delhi, Delhi, India", "Delhi, India"],
  //   destinationAddresses: ["Mumbai, Maharashtra, India", "Chennai, Tamil Nadu, India"],
  //   rows: [
  //     {
  //       elements: [
  //         { distance: { value: 1400000, text: "1,400 km" }, duration: { value: 72000, text: "20 hours" } },
  //         { distance: { value: 2200000, text: "2,200 km" }, duration: { value: 108000, text: "30 hours" } }
  //       ]
  //     },
  //     ...
  //   ]
  // }
}
```

## Error Handling

All functions return a consistent response structure:

### Success Response
```javascript
{
  success: true,
  data: { /* result data */ }
}
```

### Error Response with Fallback
```javascript
{
  success: false,
  fallback: true,
  message: "Google Maps unavailable. Using fallback.",
  route: { /* fallback data */ }
}
```

### Error Response without Fallback
```javascript
{
  success: false,
  message: "Unable to process request. Please try again later."
}
```

## Fallback Behavior

When Google Maps API is unavailable or returns an error:

1. **Route Calculation**: Falls back to straight-line path between origin and destination
2. **ETA Calculation**: Estimates based on straight-line distance and assumed 40 km/h average speed
3. **Geocoding**: Returns error message (no fallback available)
4. **Distance Matrix**: Returns error message (no fallback available)

## Logging

All API calls are logged with:
- Service name: `google_maps`
- Endpoint name
- Request parameters (sanitized)
- Response data (sanitized)
- Response time in milliseconds
- Status: `success` or `error`

Example log entry:
```json
{
  "level": "info",
  "message": "External API Call",
  "service": "google_maps",
  "endpoint": "calculateRoute",
  "requestData": {
    "origin": { "lat": 28.6139, "lng": 77.2090 },
    "destination": { "lat": 19.0760, "lng": 72.8777 }
  },
  "responseData": {
    "distance": 1400000,
    "duration": 72000
  },
  "responseTime": "245ms",
  "status": "success",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Rate Limiting

Google Maps API has usage limits:
- **Default**: 500 requests per day (as per design specification)
- Rate limiting is handled by the rate limiter middleware
- Exceeded limits return 429 status code with retry-after header

## Caching

Route and ETA calculations are cached for 5 minutes to reduce API calls:
- Cache key is generated from origin/destination coordinates
- Cache is managed by the cache service
- Cached responses are returned immediately without API calls

## Testing

### Unit Tests

```javascript
// Test route calculation
const result = await calculateRoute(
  { lat: 28.6139, lng: 77.2090 },
  { lat: 19.0760, lng: 72.8777 }
);
expect(result.success).toBe(true);
expect(result.data.distance).toBeGreaterThan(0);

// Test fallback behavior
process.env.GOOGLE_MAPS_API_KEY = '';
const fallbackResult = await calculateRoute(origin, destination);
expect(fallbackResult.fallback).toBe(true);
```

### Integration Tests

```javascript
// Test with real API (requires valid API key)
describe('Google Maps Integration', () => {
  it('should calculate route between two cities', async () => {
    const result = await calculateRoute(
      { lat: 28.6139, lng: 77.2090 },
      { lat: 19.0760, lng: 72.8777 }
    );
    
    expect(result.success).toBe(true);
    expect(result.data.path.length).toBeGreaterThan(2);
    expect(result.data.distance).toBeGreaterThan(1000000); // > 1000 km
  });
});
```

## Troubleshooting

### API Key Not Working

1. Verify API key is set in `.env` file
2. Check that Google Maps API is enabled in Google Cloud Console
3. Verify billing is enabled for the project
4. Check API key restrictions (IP addresses, referrers)

### No Routes Found

1. Verify coordinates are valid (lat: -90 to 90, lng: -180 to 180)
2. Check that locations are accessible by the specified travel mode
3. Try with different travel mode (driving, walking, etc.)

### Rate Limit Exceeded

1. Check current usage in Google Cloud Console
2. Implement caching to reduce API calls
3. Consider upgrading API quota
4. Use fallback mode for non-critical requests

## Requirements Mapping

This service implements the following requirements:

- **8.1**: Google Maps API integration with valid API key
- **8.2**: Display kitchen and NGO locations on map
- **8.3**: Show current route between locations
- **8.5**: Display estimated time of arrival
- **8.7**: Fallback to Leaflet/OpenStreetMap when unavailable

## Related Services

- **Tracking Service**: Uses Maps Service for route calculation and ETA updates
- **Cache Service**: Caches Maps API responses to reduce costs
- **Rate Limiter**: Enforces API usage limits
- **Logger Service**: Logs all API interactions

## Future Enhancements

- Support for alternative routes
- Real-time traffic data integration
- Waypoint support for multi-stop routes
- Place search and autocomplete
- Static map image generation
- Elevation data for routes
