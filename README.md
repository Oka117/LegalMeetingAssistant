# Legal Meeting Assistant

## :computer: Start Backend

### 1. Start python virtual env
```
python -m venv myenv
```

### 2. Activate virtual env
In mac or linux:
```
source myenv/bin/activate
```
In windows:
```
myenv\Scripts\activate
```
### 3. Install dependencies
```
cd backend
pip install -r requirements.txt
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
### 2. Make prisma database migration
```
npm run db:generate
```

### 3. Copy .env file
```
cp .env.example .env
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