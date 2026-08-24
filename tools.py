import requests

def get_current_weather(latitude: float, longitude: float) -> dict:
    url = f"https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto"
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        return data.get("current", {"error": "Could not parse weather data."})
    except Exception as e:
        return {"error": str(e)}

# Replace the old get_coordinates and city_coordinates dictionary with this:

def get_coordinates(city_name: str) -> dict:
    """Uses OpenStreetMap Nominatim to resolve a city name into latitude/longitude."""
    try:
        # Nominatim requires a User-Agent header for their free tier
        headers = {"User-Agent": "WeatherGPT-App/1.0"}
        url = f"https://nominatim.openstreetmap.org/search?q={city_name}&format=json&limit=1"
        
        response = requests.get(url, headers=headers, timeout=5)
        response.raise_for_status()
        data = response.json()
        
        if data and len(data) > 0:
            return {
                "latitude": float(data[0]["lat"]),
                "longitude": float(data[0]["lon"])
            }
        else:
            return {"error": f"Coordinates for '{city_name}' not found."}
    except Exception as e:
        return {"error": str(e)}

def get_weather_trend(latitude: float, longitude: float) -> dict:
    """Fetches past and forecast data for trends and future predictions."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&past_days=5&forecast_days=5&timezone=auto"
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        return response.json().get("daily", {})
    except Exception as e:
        return {"error": str(e)}

def get_location_name(latitude: float, longitude: float) -> str:
    try:
        url = f"https://nominatim.openstreetmap.org/reverse?lat={latitude}&lon={longitude}&format=json"
        headers = {"User-Agent": "WeatherGPT-App/1.0"}
        response = requests.get(url, headers=headers, timeout=4)
        if response.status_code == 200:
            address = response.json().get("address", {})
            return (address.get("city") or address.get("town") or address.get("village") or address.get("suburb") or address.get("county") or address.get("state") or "your area")
    except Exception:
        pass
    return "your area"