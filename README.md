# Legal Meeting Assistant

## Overview
This UniSA ICT Capstone Project **Legal Meeting Assistant**, a full-stack application that captures live legal meetings, transcribes the audio in real time meetings and delivers AI-generated summaries and feedback. A Next.js frontend orchestrates the meeting workflow (oauth login, scheduling,  transcription dashboards), while a Python built backend manages audio ingestion, WhisperX-powered speech-to-text, DeepSeek-based legal recommendations and meeting summarisation. Two SQLite databases persist structured meeting data on both the web and backend tiers, and media assets are stored on the filesystem for offline processing.
## Features Implemented
*   **Live Speech-to-Text Workspace:** Browser-based speech recognition streams meeting dialogue into the UI, persists each utterance to local and uploads microphone recordings for higher-fidelity offline transcription via WhisperX.
*   **AI-based Meeting Support:** Auto-working boards convert transcripts into structured summaries, legal issue lists, and tailored legal/non-legal advice using DeepSeek chat completions and summarisation.
*   **Meeting Schedular:** Users schedule meetings, capture client consent, and store transcript history per session via protected tRPC mutations that enforce meeting ownership in Prisma.
*   **Authentication & Session Routing:** Auth.js (NextAuth) secures the frontend experience with Microsoft Entra ID, redirecting signed-in legal staff to the dashboard while gating guest access.
*   **Data Security:** Next.js rewrites proxy `/api/meeting/*` calls to the Django Ninja backend, allowing the web app to interact with audio upload, transcription retrieval, and AI services without exposing backend URLs directly.

## Technology Stack
*   **This App built by T3 -- a full-stack web development tool**  (https://create.t3.gg/)
*   **Frontend:** TypeScript, Next.js 15 (App Router), React 19, Tailwind CSS 4, tRPC, Zod, Auth.js.
*   **Backend:** Django Ninja, OpenAI WhisperX, Hugging Face transformers -- PyAnnote diarisation, DeepSeek Chat via OpenAI SDK.
*   **Data Layer:** Prisma ORM with SQLite for web app data. Django ORM with SQLite for backend transcripts. Filesystem storage for audio clips and cached WhisperX models.
*   **Tooling:** Prisma CLI, Next lint/typecheck, TypeScript 5.8, npm scripts, Python virtual environment tooling, Ffmpeg.

## Prerequisites
*   **Node.js 18+** (Next.js 15 requirement) and npm 11.5.x for the frontend.
*   **Python 3.10+** with virtualenv support for the Django services.
*   **FFmpeg** (required) to allow MediaRecorder WebM uploads to be processed reliably by WhisperX.
*   **Model Access Tokens:** Hugging Face token for `pyannote/speaker-diarization-3.1`, DeepSeek API key compatible with the OpenAI client, and optional OpenAI keys if extending summarisation.
*   **System Dependencies:** T5/transformers and WhisperX benefit from `torch` CPU wheels; ensure build tooling (e.g., `build-essential`) is installed when compiling optional dependencies.

## :computer: Setup Instructions
### 1.  **Clone the Repository:**
    ```
    git clone https://github.com/Oka117/LegalMeetingAssistant.git
    cd LegalMeetingAssistant
    ```

## :computer: Start Backend

### 1. Start python virtual env
```
python -m venv myenv
```

### 2. Activate virtual env

In windows:
```
myenv\Scripts\activate
```
In mac or linux:
```
source myenv/bin/activate
```

### 3. Install dependencies
```
cd backend
pip install -r requirements.txt
npm i ffmpeg
```
### 4. Init database
```
python manage.py makemigrations
python manage.py migrate
```

### 5. Run backend
```
python manage.py runserver
```

## :computer: Start Frontend

### 1. Install dependencies
```
cd legal-meeting-assistant
npm install
```
### 2. Copy .env file
```
cp .env.example .env
```

### 3. Make prisma database migration
```
npm run db:generate
```



### 4. Run frontend
```
npm run dev
```

## :robot: AI Models

### google/flan-t5-small

### Requirements
- Install pyannote.audio 3.1 with pip install pyannote.audio
- Accept pyannote/segmentation-3.0 user conditions (https://huggingface.co/pyannote/segmentation-3.0)
- Accept pyannote/speaker-diarization-3.1 user conditions (https://huggingface.co/pyannote/speaker-diarization-3.1)
- Create access token at hf.co/settings/tokens.

### Resources Link
- Website: https://legalmeetingassistant.dpdns.org/

- AI models: WhisperX(https://github.com/m-bain/whisperX), DeepSeek(https://platform.deepseek.com/)

- Microsoft EntraID (https://entra.microsoft.com/) or (https://portal.azure.com/)

- DigitalPlat Domain Dashboard (https://github.com/DigitalPlatDev/FreeDomain)

- Cloudflare(https://dash.cloudflare.com/)

- Huggingface(https://huggingface.co/)
