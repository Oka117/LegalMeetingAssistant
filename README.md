# Legal Meeting Assistant
---
## Star Backend
---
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

## Start Frontend
---
### 1. Install dependencies
```
cd legal-meeting-assistant
npm install
```
### 2. Make prisma database migration
```
npm run db:generate
```

### 3. Run frontend
```
npm run dev
```