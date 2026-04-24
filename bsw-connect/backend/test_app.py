"""
Test Flask app to verify gunicorn setup works
"""
from flask import Flask
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route('/')
def root():
    return {"message": "Hello from Flask!"}, 200

@app.route('/test')
def test():
    return {"status": "test endpoint works"}, 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080, debug=True)
