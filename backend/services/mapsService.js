const { Client } = require('@googlemaps/google-maps-services-js');
const logger = require('./loggerService');

/**
 * Google Maps Service
 * 
 * Integrates Google Maps API for real-time tracking and route calculation.
 * Provides functionality for:
 * - Route calculation between locations
 * - Estimated time of arrival (ETA) calculation
 * - Address geocoding and reverse geocoding
 * - Distance matrix for multiple locations
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.5, 8.7
 */

// Configuration
const CONFIG = {
  units: 'metric',
  mode: 'driving',
  cacheTimeout: 300000 // 5 minutes in milliseconds
};

// Initialize Google Maps client
let mapsClient = null;

/**
 * Initialize Google Maps client with API key
 * @returns {boolean} - True if initialization successful
 */
function initMapsClient() {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      logger.warn('Google Maps API key not configured. Maps features will use fallback to Leaflet/OpenStreetMap.');
      return false;
    }
    
    mapsClient = new Client({});
    
    logger.info('Google Maps client initialized successfully');
    return true;
  } catch (error) {
    logger.logError('Failed to initialize Google Maps client', {
      error: error.message,
      stack: error.stack
    });
    return false;
  }
}

/**
 * Check if Google Maps service is available
 * @returns {boolean}
 */
function isAvailable() {
  return mapsClient !== null && process.env.GOOGLE_MAPS_API_KEY;
}

/**
 * Calculate route between two locations
 * @param {Object} origin - Origin location
 * @param {number} origin.lat - Origin latitude
 * @param {number} origin.lng - Origin longitude
 * @param {Object} destination - Destination location
 * @param {number} destination.lat - Destination latitude
 * @param {number} destination.lng - Destination longitude
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Route data including path and distance
 */
async function calculateRoute(origin, destination, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'Google Maps unavailable. Using fallback to Leaflet/OpenStreetMap.',
        route: {
          path: [
            [origin.lng, origin.lat],
            [destination.lng, destination.lat]
          ],
          distance: calculateStraightLineDistance(origin, destination),
          duration: null
        }
      };
    }
    
    const response = await mapsClient.directions({
      params: {
        origin: `${origin.lat},${origin.lng}`,
        destination: `${destination.lat},${destination.lng}`,
        mode: CONFIG.mode,
        units: CONFIG.units,
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });
    
    if (!response.data.routes || response.data.routes.length === 0) {
      throw new Error('No routes found');
    }
    
    const route = response.data.routes[0];
    const leg = route.legs[0];
    
    // Extract path coordinates from polyline
    const path = decodePolyline(route.overview_polyline.points);
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'google_maps',
      'calculateRoute',
      { origin, destination },
      { distance: leg.distance.value, duration: leg.duration.value },
      responseTime,
      'success',
      userId,
      null
    );
    
    return {
      success: true,
      data: {
        path: path,
        distance: leg.distance.value, // meters
        distanceText: leg.distance.text,
        duration: leg.duration.value, // seconds
        durationText: leg.duration.text,
        startAddress: leg.start_address,
        endAddress: leg.end_address
      }
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Google Maps API error in calculateRoute', {
      error: error.message,
      stack: error.stack,
      origin,
      destination
    });
    
    logger.logExternalAPI(
      'google_maps',
      'calculateRoute',
      { origin, destination },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    // Fallback to straight line
    return {
      success: false,
      fallback: true,
      message: 'Unable to calculate route. Using straight-line fallback.',
      route: {
        path: [
          [origin.lng, origin.lat],
          [destination.lng, destination.lat]
        ],
        distance: calculateStraightLineDistance(origin, destination),
        duration: null
      }
    };
  }
}

/**
 * Get estimated time of arrival
 * @param {Object} origin - Origin location
 * @param {number} origin.lat - Origin latitude
 * @param {number} origin.lng - Origin longitude
 * @param {Object} destination - Destination location
 * @param {number} destination.lat - Destination latitude
 * @param {number} destination.lng - Destination longitude
 * @param {Object} currentLocation - Current location (optional)
 * @param {number} currentLocation.lat - Current latitude
 * @param {number} currentLocation.lng - Current longitude
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - ETA data
 */
async function getETA(origin, destination, currentLocation = null, userId = null) {
  const startTime = Date.now();
  
  try {
    // If current location provided, calculate from current location to destination
    const startPoint = currentLocation || origin;
    
    if (!isAvailable()) {
      const distance = calculateStraightLineDistance(startPoint, destination);
      const estimatedDuration = Math.round(distance / 40 * 3600); // Assume 40 km/h average speed
      
      return {
        success: false,
        fallback: true,
        message: 'Google Maps unavailable. Using estimated ETA.',
        eta: {
          estimatedArrival: new Date(Date.now() + estimatedDuration * 1000).toISOString(),
          duration: estimatedDuration,
          distance: distance
        }
      };
    }
    
    const response = await mapsClient.directions({
      params: {
        origin: `${startPoint.lat},${startPoint.lng}`,
        destination: `${destination.lat},${destination.lng}`,
        mode: CONFIG.mode,
        units: CONFIG.units,
        departure_time: 'now',
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });
    
    if (!response.data.routes || response.data.routes.length === 0) {
      throw new Error('No routes found for ETA calculation');
    }
    
    const leg = response.data.routes[0].legs[0];
    const durationInSeconds = leg.duration.value;
    const estimatedArrival = new Date(Date.now() + durationInSeconds * 1000);
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'google_maps',
      'getETA',
      { origin: startPoint, destination },
      { duration: durationInSeconds, estimatedArrival },
      responseTime,
      'success',
      userId,
      null
    );
    
    return {
      success: true,
      data: {
        estimatedArrival: estimatedArrival.toISOString(),
        duration: durationInSeconds,
        durationText: leg.duration.text,
        distance: leg.distance.value,
        distanceText: leg.distance.text
      }
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Google Maps API error in getETA', {
      error: error.message,
      stack: error.stack,
      origin,
      destination,
      currentLocation
    });
    
    logger.logExternalAPI(
      'google_maps',
      'getETA',
      { origin, destination, currentLocation },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    // Fallback estimation
    const startPoint = currentLocation || origin;
    const distance = calculateStraightLineDistance(startPoint, destination);
    const estimatedDuration = Math.round(distance / 40 * 3600); // Assume 40 km/h average speed
    
    return {
      success: false,
      fallback: true,
      message: 'Unable to calculate precise ETA. Using estimated value.',
      eta: {
        estimatedArrival: new Date(Date.now() + estimatedDuration * 1000).toISOString(),
        duration: estimatedDuration,
        distance: distance
      }
    };
  }
}

/**
 * Geocode address to coordinates
 * @param {string} address - Address to geocode
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Geocoded location data
 */
async function geocodeAddress(address, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'Google Maps unavailable. Cannot geocode address.',
        location: null
      };
    }
    
    const response = await mapsClient.geocode({
      params: {
        address: address,
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });
    
    if (!response.data.results || response.data.results.length === 0) {
      throw new Error('No results found for address');
    }
    
    const result = response.data.results[0];
    const location = result.geometry.location;
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'google_maps',
      'geocodeAddress',
      { address },
      { location },
      responseTime,
      'success',
      userId,
      null
    );
    
    return {
      success: true,
      data: {
        lat: location.lat,
        lng: location.lng,
        formattedAddress: result.formatted_address,
        placeId: result.place_id,
        types: result.types
      }
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Google Maps API error in geocodeAddress', {
      error: error.message,
      stack: error.stack,
      address
    });
    
    logger.logExternalAPI(
      'google_maps',
      'geocodeAddress',
      { address },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      message: 'Unable to geocode address. Please try again later.',
      location: null
    };
  }
}

/**
 * Reverse geocode coordinates to address
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Address data
 */
async function reverseGeocode(lat, lng, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'Google Maps unavailable. Cannot reverse geocode.',
        address: null
      };
    }
    
    const response = await mapsClient.reverseGeocode({
      params: {
        latlng: `${lat},${lng}`,
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });
    
    if (!response.data.results || response.data.results.length === 0) {
      throw new Error('No results found for coordinates');
    }
    
    const result = response.data.results[0];
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'google_maps',
      'reverseGeocode',
      { lat, lng },
      { address: result.formatted_address },
      responseTime,
      'success',
      userId,
      null
    );
    
    return {
      success: true,
      data: {
        formattedAddress: result.formatted_address,
        placeId: result.place_id,
        types: result.types,
        addressComponents: result.address_components
      }
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Google Maps API error in reverseGeocode', {
      error: error.message,
      stack: error.stack,
      lat,
      lng
    });
    
    logger.logExternalAPI(
      'google_maps',
      'reverseGeocode',
      { lat, lng },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      message: 'Unable to reverse geocode location. Please try again later.',
      address: null
    };
  }
}

/**
 * Calculate distance matrix for multiple locations
 * @param {Array<Object>} origins - Array of origin locations
 * @param {Array<Object>} destinations - Array of destination locations
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Distance matrix data
 */
async function getDistanceMatrix(origins, destinations, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'Google Maps unavailable. Cannot calculate distance matrix.',
        matrix: null
      };
    }
    
    // Format origins and destinations
    const originsStr = origins.map(o => `${o.lat},${o.lng}`);
    const destinationsStr = destinations.map(d => `${d.lat},${d.lng}`);
    
    const response = await mapsClient.distancematrix({
      params: {
        origins: originsStr,
        destinations: destinationsStr,
        mode: CONFIG.mode,
        units: CONFIG.units,
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });
    
    if (!response.data.rows || response.data.rows.length === 0) {
      throw new Error('No distance matrix results found');
    }
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'google_maps',
      'getDistanceMatrix',
      { originCount: origins.length, destinationCount: destinations.length },
      { rowCount: response.data.rows.length },
      responseTime,
      'success',
      userId,
      null
    );
    
    return {
      success: true,
      data: {
        originAddresses: response.data.origin_addresses,
        destinationAddresses: response.data.destination_addresses,
        rows: response.data.rows
      }
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Google Maps API error in getDistanceMatrix', {
      error: error.message,
      stack: error.stack,
      originCount: origins.length,
      destinationCount: destinations.length
    });
    
    logger.logExternalAPI(
      'google_maps',
      'getDistanceMatrix',
      { originCount: origins.length, destinationCount: destinations.length },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      message: 'Unable to calculate distance matrix. Please try again later.',
      matrix: null
    };
  }
}

/**
 * Calculate straight-line distance between two points using Haversine formula
 * @param {Object} point1 - First point
 * @param {number} point1.lat - Latitude
 * @param {number} point1.lng - Longitude
 * @param {Object} point2 - Second point
 * @param {number} point2.lat - Latitude
 * @param {number} point2.lng - Longitude
 * @returns {number} - Distance in meters
 */
function calculateStraightLineDistance(point1, point2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = point1.lat * Math.PI / 180;
  const φ2 = point2.lat * Math.PI / 180;
  const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
  const Δλ = (point2.lng - point1.lng) * Math.PI / 180;
  
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c; // Distance in meters
}

/**
 * Decode Google Maps polyline to array of coordinates
 * @param {string} encoded - Encoded polyline string
 * @returns {Array<Array<number>>} - Array of [lng, lat] coordinates
 */
function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;
  
  while (index < len) {
    let b;
    let shift = 0;
    let result = 0;
    
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;
    
    shift = 0;
    result = 0;
    
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;
    
    points.push([lng / 1e5, lat / 1e5]); // [longitude, latitude]
  }
  
  return points;
}

// Initialize on module load
initMapsClient();

module.exports = {
  initMapsClient,
  isAvailable,
  calculateRoute,
  getETA,
  geocodeAddress,
  reverseGeocode,
  getDistanceMatrix,
  calculateStraightLineDistance,
  CONFIG
};
