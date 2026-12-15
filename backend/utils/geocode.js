const axios = require('axios');

async function getGeocodeData(lat, lng) {
  const result = { roadName: 'Unknown Location', state: null, district: null };
  if (!lat || !lng) return result;

  try {
    const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { lat, lon: lng, format: 'json', zoom: 16 },
      headers: { 'User-Agent': 'AIoT-Road-Monitor-Backend/1.0' },
      timeout: 5000
    });
    const data = response.data;
    
    if (data && data.address) {
      const addr = data.address;
      
      // Extract specific hierarchy: Premises/Road, District, State
      const premises = addr.road || addr.neighbourhood || addr.suburb || addr.village || addr.town || addr.city_district || '';
      const district = addr.state_district || addr.county || addr.city || '';
      const state = addr.state || '';

      const addressParts = [];
      if (premises) addressParts.push(premises);
      if (district && district !== premises) addressParts.push(district);
      if (state && state !== district && state !== premises) addressParts.push(state);

      let finalName = addressParts.join(', ');
      
      // Fallback if specific keys are missing
      if (!finalName) {
        finalName = data.display_name ? data.display_name.split(',').slice(0, 3).join(', ') : 'Unknown Location';
      }

      result.roadName = finalName;

      // Also set the individual database columns
      result.state = state || null;
      result.district = district || null;
    }
  } catch (error) {
    console.error('Reverse geocoding error:', error.message);
    result.roadName = `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }
  
  return result;
}

module.exports = { getGeocodeData };
