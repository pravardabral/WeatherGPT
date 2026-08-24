from flask import Flask, render_template, request, jsonify, session
from models import db, ChatMessage
from tools import get_current_weather, get_coordinates, get_weather_trend, get_location_name
import uuid
import os
import random
from google import genai
from google.genai import types
from dotenv import load_dotenv
import speech_recognition as sr
from gtts import gTTS
from pydub import AudioSegment

load_dotenv() 

app = Flask(__name__)
app.secret_key = "weathergpt-prototype-secret"
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///weathergpt.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

with app.app_context():
    db.create_all()

WMO_META = {
    0: {"label": "Clear Sky", "icon": "bi-sun-fill", "type": "sunny", "bg": "https://images.unsplash.com/photo-1601297183305-6df142704ea2?auto=format&fit=crop&w=1400&q=80"},
    1: {"label": "Mainly Clear", "icon": "bi-cloud-sun-fill", "type": "sunny", "bg": "https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1400&q=80"},
    2: {"label": "Partly Cloudy", "icon": "bi-cloud-sun-fill", "type": "cloudy", "bg": "https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1400&q=80"},
    3: {"label": "Overcast", "icon": "bi-clouds-fill", "type": "cloudy", "bg": "https://images.unsplash.com/photo-1499346030926-9a72daac6c63?auto=format&fit=crop&w=1400&q=80"},
    45: {"label": "Foggy", "icon": "bi-cloud-fog2-fill", "type": "cloudy", "bg": "https://images.unsplash.com/photo-1487621167305-5d248087c724?auto=format&fit=crop&w=1400&q=80"},
    51: {"label": "Light Drizzle", "icon": "bi-cloud-drizzle-fill", "type": "rainy", "bg": "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=1400&q=80"},
    61: {"label": "Light Rain", "icon": "bi-cloud-rain-fill", "type": "rainy", "bg": "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=1400&q=80"},
    63: {"label": "Moderate Rain", "icon": "bi-cloud-rain-heavy-fill", "type": "rainy", "bg": "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1400&q=80"},
    71: {"label": "Light Snow", "icon": "bi-cloud-snow-fill", "type": "snowy", "bg": "https://images.unsplash.com/photo-1516820208784-270b250306e3?auto=format&fit=crop&w=1400&q=80"},
    73: {"label": "Moderate Snow", "icon": "bi-cloud-snow-fill", "type": "snowy", "bg": "https://images.unsplash.com/photo-1516820208784-270b250306e3?auto=format&fit=crop&w=1400&q=80"},
    75: {"label": "Heavy Snow", "icon": "bi-cloud-snow-fill", "type": "snowy", "bg": "https://images.unsplash.com/photo-1516820208784-270b250306e3?auto=format&fit=crop&w=1400&q=80"},
    95: {"label": "Thunderstorm", "icon": "bi-cloud-lightning-rain-fill", "type": "stormy", "bg": "https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&w=1400&q=80"},
    96: {"label": "Storm with Hail", "icon": "bi-cloud-lightning-rain-fill", "type": "stormy", "bg": "https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&w=1400&q=80"},
    99: {"label": "Heavy Storm with Hail", "icon": "bi-cloud-lightning-rain-fill", "type": "stormy", "bg": "https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&w=1400&q=80"}
}
DEFAULT_META = {"label": "Atmospheric", "icon": "bi-cloud-fill", "type": "cloudy", "bg": "https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?auto=format&fit=crop&w=1400&q=80"}

def get_random_mascot(weather_type):
    folder_path = os.path.join(app.static_folder, 'illustrations', weather_type)
    if os.path.exists(folder_path) and os.path.isdir(folder_path):
        images = [f for f in os.listdir(folder_path) if f.endswith('.png')]
        if images:
            chosen_image = random.choice(images)
            return f"/static/illustrations/{weather_type}/{chosen_image}"
    return f"/static/illustrations/{weather_type}.png" 

@app.route('/')
def index():
    if 'session_id' not in session:
        session['session_id'] = str(uuid.uuid4())
    history = ChatMessage.query.filter_by(session_id=session['session_id']).order_by(ChatMessage.timestamp).all()
    return render_template('chat.html', history=history)

@app.route('/get_local_bg', methods=['POST'])
def get_local_bg():
    data = request.json or {}
    lat = data.get('lat')
    lon = data.get('lon')

    if not lat or not lon:
        lat, lon = 30.3165, 78.0322

    weather = get_current_weather(lat, lon)
    trend_data = get_weather_trend(lat, lon)
    location_name = get_location_name(lat, lon) # Resolve location name
    
    wmo_code = weather.get("weather_code", 0)
    meta = WMO_META.get(wmo_code, DEFAULT_META)
    
    weather_type = meta["type"]
    wind_speed = weather.get("wind_speed_10m", 0)
    if isinstance(wind_speed, (int, float)) and wind_speed > 30:
        weather_type = "windy"

    mascot_url = get_random_mascot(weather_type)

    return jsonify({
        "bg_url": meta["bg"],
        "condition": meta["label"],
        "weather_type": weather_type,
        "mascot_url": mascot_url,
        "location_name": location_name, # Send location name to frontend
        "icon": meta["icon"],
        "temperature": weather.get("temperature_2m", "--"),
        "humidity": weather.get("relative_humidity_2m", "--"),
        "wind_speed": weather.get("wind_speed_10m", "--"),
        "apparent_temp": weather.get("apparent_temperature", "--"),
        "trend_data": trend_data
    })

@app.route('/send_message', methods=['POST'])
def send_message():
    data = request.json
    user_prompt = data.get('message')

    if not user_prompt:
         return jsonify({"error": "Message is empty."}), 400

    session_id = session.get('session_id')

    new_user_msg = ChatMessage(session_id=session_id, role='user', content=user_prompt)
    db.session.add(new_user_msg)
    db.session.commit()

    past_messages = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.timestamp).all()
    
    formatted_history = []
    for msg in past_messages[:-1]:
        formatted_history.append(types.Content(role=msg.role, parts=[types.Part.from_text(text=msg.content)]))

    try:
        client = genai.Client() 
        chat = client.chats.create(
            model="gemini-3.5-flash-lite",
            history=formatted_history,
            config=types.GenerateContentConfig(
                system_instruction=(
                    "You are WeatherGPT, an intelligent weather and agricultural assistant. "
                    "Provide concise, clear, and actionable insights. "
                    "Support regional Indian languages when requested. "
                    "CRITICAL RULE: You are strictly limited to discussing weather, climate, "
                    "agriculture, farming advisories, and disaster alerts. If a user asks "
                    "ANYTHING unrelated to these topics (e.g., recipes, coding, general trivia, "
                    "jokes), you MUST politely refuse to answer and remind them that you are "
                    "a specialized meteorological AI."
                ),
                tools=[get_current_weather, get_coordinates, get_weather_trend]
            )
        )
        
        response = chat.send_message(user_prompt)
        ai_response = response.text

        new_ai_msg = ChatMessage(session_id=session_id, role='model', content=ai_response)
        db.session.add(new_ai_msg)
        db.session.commit()

        return jsonify({"response": ai_response})
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/voice_command', methods=['POST'])
def voice_command():
    if 'audio' not in request.files:
        return jsonify({"error": "No audio file provided"}), 400
    
    audio_file = request.files['audio']
    session_id = session.get('session_id')
    
    # Setup temporary file paths
    webm_path = f"temp_{session_id}.webm"
    wav_path = f"temp_{session_id}.wav"
    audio_file.save(webm_path)
    
    try:
        # 1. Convert Audio for processing
        audio = AudioSegment.from_file(webm_path, format="webm")
        audio.export(wav_path, format="wav")
        
        # 2. Transcribe Audio to Text (using hi-IN to allow Hindi/English mix)
        recognizer = sr.Recognizer()
        with sr.AudioFile(wav_path) as source:
            audio_data = recognizer.record(source)
            user_text = recognizer.recognize_google(audio_data, language="hi-IN")
            
    except sr.UnknownValueError:
        return jsonify({"error": "Could not understand the audio clearly."}), 400
    except Exception as e:
        return jsonify({"error": f"Audio processing failed: {str(e)}"}), 500
    finally:
        # Clean up local temporary audio files
        if os.path.exists(webm_path): os.remove(webm_path)
        if os.path.exists(wav_path): os.remove(wav_path)

    # 3. Save User Transcription to DB
    new_user_msg = ChatMessage(session_id=session_id, role='user', content=user_text)
    db.session.add(new_user_msg)
    db.session.commit()

    # 4. Generate AI Response
    past_messages = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.timestamp).all()
    formatted_history = [types.Content(role=msg.role, parts=[types.Part.from_text(text=msg.content)]) for msg in past_messages[:-1]]

    try:
        client = genai.Client() 
        chat = client.chats.create(
            model="gemini-3.5-flash-lite",
            history=formatted_history,
            config=types.GenerateContentConfig(
                system_instruction=(
                    "You are WeatherGPT, an intelligent weather and agricultural assistant. "
                    "Provide concise, clear, and actionable insights. "
                    "Support regional Indian languages when requested. "
                    "CRITICAL RULE: You are strictly limited to discussing weather, climate, "
                    "agriculture, farming advisories, and disaster alerts. If a user asks "
                    "ANYTHING unrelated to these topics (e.g., recipes, coding, general trivia, "
                    "jokes), you MUST politely refuse to answer and remind them that you are "
                    "a specialized meteorological AI."
                ),
                tools=[get_current_weather, get_coordinates, get_weather_trend]
            )
        )
        response = chat.send_message(user_text)
        ai_response = response.text

        new_ai_msg = ChatMessage(session_id=session_id, role='model', content=ai_response)
        db.session.add(new_ai_msg)
        db.session.commit()

        return jsonify({
            "user_text": user_text,
            "response": ai_response
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/clear', methods=['POST'])
def clear_history():
    session_id = session.get('session_id')
    ChatMessage.query.filter_by(session_id=session_id).delete()
    db.session.commit()
    return jsonify({"status": "cleared"})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)