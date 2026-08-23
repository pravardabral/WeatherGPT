from flask import Flask, render_template, request, jsonify, session
from models import db, ChatMessage
from tools import get_current_weather, get_coordinates
import uuid
from google import genai
from google.genai import types

# Import and execute load_dotenv
from dotenv import load_dotenv
load_dotenv() 

app = Flask(__name__)
# Secret key for Flask sessions
app.secret_key = "weathergpt-prototype-secret"
# Configure SQLite DB
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///weathergpt.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

# Ensure DB tables are created
with app.app_context():
    db.create_all()

@app.route('/')
def index():
    """Renders the main chat UI."""
    if 'session_id' not in session:
        session['session_id'] = str(uuid.uuid4())
    
    # Load past messages for the UI
    history = ChatMessage.query.filter_by(session_id=session['session_id']).order_by(ChatMessage.timestamp).all()
    return render_template('chat.html', history=history)

@app.route('/send_message', methods=['POST'])
def send_message():
    """Handles async AJAX requests from the Javascript UI."""
    data = request.json
    user_prompt = data.get('message')

    if not user_prompt:
         return jsonify({"error": "Message is empty."}), 400

    session_id = session.get('session_id')

    # 1. Save User Message to DB
    new_user_msg = ChatMessage(session_id=session_id, role='user', content=user_prompt)
    db.session.add(new_user_msg)
    db.session.commit()

    # 2. Reconstruct History for Gemini SDK
    past_messages = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.timestamp).all()
    
    formatted_history = []
    # Exclude the message we just added so we can send it as the current prompt
    for msg in past_messages[:-1]:
        formatted_history.append(
            types.Content(
                role=msg.role,
                parts=[types.Part.from_text(text=msg.content)]
            )
        )

    # 3. Call the Model
    try:
        client = genai.Client()
        chat = client.chats.create(
            model="gemini-3.5-flash-lite",
            history=formatted_history,
            config=types.GenerateContentConfig(
                system_instruction="You are WeatherGPT, an intelligent mobile weather assistant. Keep answers concise using HTML tags for formatting if necessary (like <br> or <b>).",
                tools=[get_current_weather, get_coordinates]
            )
        )
        
        response = chat.send_message(user_prompt)
        ai_response = response.text

        # 4. Save AI Response to DB
        new_ai_msg = ChatMessage(session_id=session_id, role='model', content=ai_response)
        db.session.add(new_ai_msg)
        db.session.commit()

        return jsonify({"response": ai_response})
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/clear', methods=['POST'])
def clear_history():
    session_id = session.get('session_id')
    ChatMessage.query.filter_by(session_id=session_id).delete()
    db.session.commit()
    return jsonify({"status": "cleared"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)