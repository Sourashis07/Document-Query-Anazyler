from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json
import os
from datetime import datetime
import PyPDF2
from sentence_transformers import SentenceTransformer
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
import io
from transformers import pipeline

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    query: str
    top_k: int = 3
    userId: str

# Initialize models
model = SentenceTransformer('all-MiniLM-L6-v2')
qa_pipeline = pipeline("question-answering", model="distilbert-base-cased-distilled-squad")

# Store user-specific documents and embeddings
user_data = {}

def get_user_data(user_id):
    if user_id not in user_data:
        user_data[user_id] = {
            'documents': {},
            'chunks': [],
            'embeddings': [],
            'full_text': ''
        }
    return user_data[user_id]

@app.post("/upload")
async def upload_file(file: UploadFile = File(...), userId: str = Form(...), firebaseUrl: str = Form(None)):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    if not userId:
        raise HTTPException(status_code=400, detail="User ID required")
    
    try:
        # Get user-specific data
        data = get_user_data(userId)
        
        # Read PDF content
        content = await file.read()
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(content))
        
        # Extract text
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        
        # Store full text for QA
        data['full_text'] = text
        
        # Split into chunks
        chunk_size = 500
        text_chunks = [text[i:i+chunk_size] for i in range(0, len(text), chunk_size)]
        
        # Clear previous data
        data['chunks'] = []
        data['embeddings'] = []
        
        # Create embeddings
        for i, chunk in enumerate(text_chunks):
            if chunk.strip():
                data['chunks'].append({
                    "text": chunk.strip(),
                    "chunk_id": i,
                    "filename": file.filename
                })
        
        if data['chunks']:
            chunk_texts = [chunk["text"] for chunk in data['chunks']]
            data['embeddings'] = model.encode(chunk_texts)
        
        data['documents'][file.filename] = {
            "filename": file.filename,
            "uploaded_at": datetime.now().isoformat(),
            "chunks_count": len(data['chunks']),
            "firebase_url": firebaseUrl
        }
        
        return {"message": "File uploaded and processed successfully", "filename": file.filename, "chunks": len(data['chunks'])}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing PDF: {str(e)}")

@app.post("/query")
async def query_document(request: QueryRequest):
    data = get_user_data(request.userId)
    
    if not data['chunks']:
        raise HTTPException(status_code=400, detail="No documents uploaded or processed")
    
    try:
        # Encode query
        query_embedding = model.encode([request.query])
        
        # Calculate similarities
        similarities = cosine_similarity(query_embedding, data['embeddings'])[0]
        
        # Get top-k most similar chunks
        top_indices = np.argsort(similarities)[::-1][:request.top_k]
        
        # Get relevant chunks
        relevant_chunks = [data['chunks'][i] for i in top_indices if similarities[i] > 0.1]
        
        if not relevant_chunks:
            answer = "I couldn't find relevant information in the document to answer your question."
            references = []
        else:
            # Use relevant context for QA
            context = "\n".join([chunk["text"] for chunk in relevant_chunks[:3]])
            
            # Generate intelligent answer using QA model
            try:
                qa_result = qa_pipeline(question=request.query, context=context)
                confidence = qa_result['score']
                
                if confidence > 0.1:
                    answer = qa_result['answer']
                else:
                    # Fallback to context-based answer
                    answer = f"Based on the document content, here's what I found: {context[:300]}..."
            except:
                answer = f"Based on the document content: {context[:300]}..."
            
            references = [
                {
                    "filename": chunk["filename"],
                    "chunk_id": chunk["chunk_id"],
                    "text": chunk["text"][:200] + "..." if len(chunk["text"]) > 200 else chunk["text"]
                }
                for chunk in relevant_chunks
            ]
        
        # Log query
        log_entry = {
            "timestamp": datetime.now().isoformat(),
            "userId": request.userId,
            "query": request.query,
            "answer": answer
        }
        
        with open("query_logs.jsonl", "a") as f:
            f.write(json.dumps(log_entry) + "\n")
        
        return {"answer": answer, "references": references}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing query: {str(e)}")

@app.get("/")
async def root():
    return {"message": "Smart Doc Intel API"}