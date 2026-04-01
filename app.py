import os
import io
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from google import genai
from dotenv import load_dotenv
from PyPDF2 import PdfReader

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='.')
CORS(app)

# Global context for loaded PDF content
document_context = ""

# Initialize Gemini Client
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError("GEMINI_API_KEY not found in environment variables")

client = genai.Client(api_key=api_key)

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/style.css')
def css():
    return send_from_directory('.', 'style.css')

@app.route('/script.js')
def js():
    return send_from_directory('.', 'script.js')

@app.route('/api/upload', methods=['POST'])
def upload_file():
    global document_context
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    if file and file.filename.endswith('.pdf'):
        try:
            # Read PDF content
            pdf_stream = io.BytesIO(file.read())
            reader = PdfReader(pdf_stream)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            
            document_context = text
            return jsonify({"success": True, "filename": file.filename, "text_length": len(text)})
        except Exception as e:
            print(f"Error processing PDF: {e}")
            return jsonify({"error": str(e)}), 500
    
    return jsonify({"error": "File type not supported. Please upload a PDF."}), 400

@app.route('/api/chat', methods=['POST'])
def chat():
    global document_context
    data = request.json
    user_message = data.get('message')
    
    if not user_message:
        return jsonify({"error": "No message provided"}), 400
    
    # Simple RAG: Inject document context if available
    full_prompt = user_message
    if document_context:
        full_prompt = f"Context from uploaded document:\n{document_context}\n\nUser Question: {user_message}\n\nPlease answer the question based strictly on the provided context if possible."

    try:
        # Use gemini-2.5-flash as requested
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=full_prompt,
        )
        
        return jsonify({
            "response": response.text
        })
    except Exception as e:
        print(f"Error calling Gemini API: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/clear_context', methods=['POST'])
def clear_context():
    global document_context
    document_context = ""
    return jsonify({"success": True})

if __name__ == '__main__':
    # Running on 5000 for local deployment
    app.run(debug=True, port=5000)
