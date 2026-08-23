import requests

def get_current_weather(latitude: float, longitude: float) -> dict:
    """Fetches real-time weather conditions for coordinates via Open-Meteo."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m&timezone=auto"
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        return data.get("current", {"error": "Could not parse weather data."})
    except Exception as e:
        return {"error": str(e)}

# Prototype coordinate database
city_coordinates = {
    "delhi": (28.6139, 77.2090),
    "mumbai": (19.0760, 72.8777),
    "dehradun": (30.3165, 78.0322),
    "chennai": (13.0827, 80.2707),
    "bengaluru": (12.9716, 77.5946),
}

def get_coordinates(city_name: str) -> dict:
    """Returns latitude and longitude for Indian cities."""
    city = city_name.lower().strip()
    if city in city_coordinates:
        lat, lon = city_coordinates[city]
        return {"latitude": lat, "longitude": lon}
    return {"error": f"Coordinates for '{city_name}' not found."}