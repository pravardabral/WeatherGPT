import requests

def get_current_weather(latitude: float, longitude: float) -> dict:
    """Fetches real-time weather conditions for coordinates via Open-Meteo."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto"
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        return data.get("current", {"error": "Could not parse weather data."})
    except Exception as e:
        return {"error": str(e)}

def get_weather_trend(latitude: float, longitude: float) -> dict:
    """Fetches 5 days of historical data and 5 days of forecast data for trend analysis."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&daily=temperature_2m_max,precipitation_sum&past_days=5&forecast_days=5&timezone=auto"
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        return response.json().get("daily", {})
    except Exception as e:
        return {"error": str(e)}

city_coordinates = {
    "delhi": (28.6139, 77.2090),
    "mumbai": (19.0760, 72.8777),
    "dehradun": (30.3165, 78.0322),
    "chennai": (13.0827, 80.2707),
    "bengaluru": (12.9716, 77.5946),
    "kolkata": (22.5726, 88.3639)
}

def get_coordinates(city_name: str) -> dict:
    """Returns latitude and longitude for Indian cities."""
    city = city_name.lower().strip()
    if city in city_coordinates:
        lat, lon = city_coordinates[city]
        return {"latitude": lat, "longitude": lon}
    return {"error": f"Coordinates for '{city_name}' not found."}

def get_location_name(latitude: float, longitude: float) -> str:
    """Resolves approximate city/town/region name from coordinates."""
    try:
        url = f"https://nominatim.openstreetmap.org/reverse?lat={latitude}&lon={longitude}&format=json"
        headers = {"User-Agent": "WeatherGPT-App/1.0"}
        response = requests.get(url, headers=headers, timeout=4)
        if response.status_code == 200:
            address = response.json().get("address", {})
            return (
                address.get("city")
                or address.get("town")
                or address.get("village")
                or address.get("suburb")
                or address.get("county")
                or address.get("state")
                or "your area"
            )
    except Exception:
        pass
    return "your area"