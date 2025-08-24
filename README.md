# Smart Doc Intel 🧠

AI-powered document intelligence platform with Firebase authentication and cloud storage.

## Features

- 🔐 **Firebase Authentication** - Secure user login/signup
- 📄 **PDF Processing** - Upload and analyze PDF documents
- 🤖 **AI-Powered Q&A** - Ask questions about your documents
- ☁️ **Cloud Storage** - Firebase storage for document management
- 🎨 **Modern UI** - Beautiful, responsive interface
- 🔍 **Semantic Search** - Advanced document search capabilities

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+
- Firebase project setup

### Environment Setup

1. Copy environment files:
```bash
cp client/.env.example client/.env
```

2. Configure Firebase in `client/.env`:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Development

1. **Backend**:
```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

2. **Frontend**:
```bash
cd client
npm install
npm run dev
```

### Production Deployment

#### Docker Deployment

1. **Build and run**:
```bash
docker-compose up -d
```

2. **With SSL** (add your certificates to `./ssl/`):
```bash
# Place cert.pem and key.pem in ./ssl/
docker-compose up -d
```

#### Manual Deployment

1. **Build frontend**:
```bash
cd client
npm run build
```

2. **Deploy backend**:
```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```

## Firebase Setup

1. Create a Firebase project
2. Enable Authentication (Email/Password)
3. Enable Cloud Storage
4. Configure security rules:

**Storage Rules**:
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /pdfs/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

**Firestore Rules** (if using):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## API Endpoints

- `POST /upload` - Upload PDF document
- `POST /query` - Query document with AI
- `GET /` - Health check

## Tech Stack

**Frontend**:
- React 19
- Vite
- Firebase SDK
- Modern CSS with animations

**Backend**:
- FastAPI
- Sentence Transformers
- DistilBERT QA Model
- PyPDF2

**Infrastructure**:
- Docker
- Nginx
- Firebase (Auth + Storage)

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Submit pull request

## License

MIT License