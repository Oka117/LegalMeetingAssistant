from ninja import File, NinjaAPI, Schema, Form, UploadedFile
from openai import OpenAI
import os
import json
import whisperx
import time
from transformers import T5ForConditionalGeneration, T5Tokenizer
from .models import MeetingTranscript

api = NinjaAPI()
# the folder to save meeting audio files
AUDIO_FOLDER = os.path.abspath("audio/")
# create the folder if it does not exist
if not os.path.exists(AUDIO_FOLDER):
    os.makedirs(AUDIO_FOLDER)


# the folder to save meeting audio files
MODEL_FOLDER = "model/"
# create the folder if it does not exist
if not os.path.exists(MODEL_FOLDER):
    os.makedirs(MODEL_FOLDER)
# whisperx model
whisper_model = whisperx.load_model("small", "cpu", compute_type="int8", download_root=MODEL_FOLDER)
model_a, metadata = whisperx.load_align_model(language_code="en", device="cpu", model_dir=MODEL_FOLDER)
# diarize_model = whisperx.diarize.DiarizationPipeline(model_name="pyannote/speaker-diarization-3.1", device="cpu", use_auth_token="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")
diarize_model = whisperx.diarize.DiarizationPipeline(
    model_name="pyannote/speaker-diarization-3.1",
    device="cpu",
    use_auth_token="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"
)


# meeting summary model
T5_MODEL_NAME = "google/flan-t5-small"
t5_tokenizer = T5Tokenizer.from_pretrained(T5_MODEL_NAME)
t5_model = T5ForConditionalGeneration.from_pretrained(T5_MODEL_NAME)

"""This API is used to upload voice files."""
@api.post("/meeting/upload/audio/{meeting_id}")
def upload_audio(request, meeting_id: str, file: UploadedFile = File(...)):
    """This API is used to upload voice files."""

    if file is None:
        return {"error": "No file uploaded"}
    
    # save the file to the folder
    file_path = os.path.join(AUDIO_FOLDER, f"{meeting_id}.webm")
    with open(file_path, "wb") as f:
        for chunk in file.chunks():
            f.write(chunk)
    print("File saved to:", file_path)
    
    time.sleep(2)  # wait for 2 seconds to ensure file is fully written

    if not os.path.exists(file_path):
            return {"error": f"File was not created at {file_path}"}
    # read audio file
    audio = whisperx.load_audio(file_path)
    result = whisper_model.transcribe(audio, language="en", batch_size=4)
    print("Segments:", result["segments"])

    # align the result
    result = whisperx.align(result["segments"], model_a, metadata, audio, "cpu")
    print("Aligned segments:", result["segments"])

    # diarize the result
    diarize_segments = diarize_model(audio)
    result = whisperx.assign_word_speakers(diarize_segments, result)
    print("Diarized segments:", result["segments"])

    srt = []
    for index in range(len(result["segments"])):
        segment = result["segments"][index]
        srt.append({
            "index": index,
            "speaker": segment["speaker"],
            "text": segment["text"],
            "start": segment["start"],
            "end": segment["end"],
        })
    
    # create a new meeting transcript record
    # MeetingTranscript.objects.create(
    #     meeting_id=meeting_id,
    #     status="success",
    #     typescripts=json.dumps(srt)
    # )
    MeetingTranscript.objects.update_or_create(
    meeting_id=meeting_id, 
    defaults={
        'status': 'success',
        'typescripts': json.dumps(srt),
    }
)

    # Process the uploaded voice file here
    return {
        "message": "Voice file uploaded successfully",
        "transcript": srt,
    }

@api.get("/meeting/transcript/{meeting_id}")
def get_transcript(request, meeting_id: str):
    """This API is used to get the transcript of the meeting."""

    # read meeting transcript from the database
    # if not found, return an empty list
    try:
        meeting_record = MeetingTranscript.objects.get(meeting_id=meeting_id)
    except MeetingTranscript.DoesNotExist:
        # return an empty list
        return {
            "meeting_id": meeting_id,
            "transcripts": [],
            "status": "pending"
        }

    return {
        "meeting_id": meeting_id,
        "transcripts": json.loads(meeting_record.typescripts),
        "status": meeting_record.status
    }

def summarize_meeting(transcript: str):
    """Summarize the meeting transcript into a single narrative summary."""
    # # Load model
    # model_name = "google/flan-t5-small"
    # tokenizer = T5Tokenizer.from_pretrained(model_name)
    # model = T5ForConditionalGeneration.from_pretrained(model_name)

    prompt = f"""
    Provide a concise and coherent summary of the following meeting transcript.
    Focus on the main discussion points, decisions, and next steps.
    Transcript: {transcript}
    """
    # inputs = tokenizer.encode(prompt, return_tensors="pt")
    # bullet_points = model.generate(inputs)

    # prompt = f"""
    # Summarize the following meeting transcript into stt summary.
    # Transcript: {transcript}
    # """
    # stt_summary = model.generate(inputs)

    # prompt = f"""
    # Summarize the following meeting transcript into meeting notes.
    # Transcript: {transcript}
    # """
    # meeting_notes = model.generate(inputs)
    inputs = t5_tokenizer.encode(
        prompt,
        return_tensors="pt",
        truncation=True,
        max_length=t5_tokenizer.model_max_length,
    )


    # prompt = f"""
    # Summarize the following meeting transcript into realtime updates.
    # Transcript: {transcript}
    # """
    # realtime_updates = model.generate(inputs)
    summary_tokens = t5_model.generate(inputs, max_length=256, early_stopping=True)

    return {
        # "bullet_points": tokenizer.decode(bullet_points[0], skip_special_tokens=True),
        # "stt_summary": tokenizer.decode(stt_summary[0], skip_special_tokens=True),
        # "meeting_notes": tokenizer.decode(meeting_notes[0], skip_special_tokens=True),
        # "realtime_updates": tokenizer.decode(realtime_updates[0], skip_special_tokens=True)
        "summary": t5_tokenizer.decode(summary_tokens[0], skip_special_tokens=True)
    }


class TranscriptSchema(Schema):
    """Schema for meeting transcript input."""
    transcript: str = ""

@api.post("/meeting/summary")
def generate_summary(request, data: TranscriptSchema):
    """This API is used to get the summary of the meeting.
    """

    print("Received transcript data:", data)

    # read transcript from body
    transcript = data.transcript

    print("Transcript:", transcript)

    # transfer transcript to summary
    summary = summarize_meeting(transcript)

    print("Generated summary:", summary)

    # check if summary is valid JSON
    if "raw_output" in summary:
        return {"error": "Failed to generate valid JSON summary", "output": summary["raw_output"]}

    # return summary
    result = {
        "data": summary
    }
    return result

@api.get("/meeting/summary/{meeting_id}")
def get_summary(request, meeting_id: str):
    """Return an STT-based summary for the requested meeting."""

    try:
        meeting_record = MeetingTranscript.objects.get(meeting_id=meeting_id)
    except MeetingTranscript.DoesNotExist:
        return {
            "meeting_id": meeting_id,
            "data": {"summary": ""},
            "status": "pending",
            "error": "Meeting transcript not found."
        }

    if not meeting_record.typescripts:
        return {
            "meeting_id": meeting_id,
            "data": {"summary": ""},
            "status": meeting_record.status,
            "error": "Transcript is empty."
        }

    try:
        transcript_segments = json.loads(meeting_record.typescripts)
    except json.JSONDecodeError:
        return {
            "meeting_id": meeting_id,
            "data": {"summary": ""},
            "status": meeting_record.status,
            "error": "Stored transcript is not valid JSON."
        }

    transcript_text = " ".join(
        segment.get("text", "") for segment in transcript_segments if isinstance(segment, dict)
    ).strip()

    if not transcript_text:
        return {
            "meeting_id": meeting_id,
            "data": {"summary": ""},
            "status": meeting_record.status,
            "error": "Transcript does not contain any text to summarize."
        }

    summary = summarize_meeting(transcript_text)

    return {
        "meeting_id": meeting_id,
        "status": meeting_record.status,
        "data": summary,
    }

def make_suggestions(transcript_text: str):
    client = OpenAI(
        api_key="sk-ff0e6748bec24748aa24109153feb5f7",
        base_url="https://api.deepseek.com/v1"
    )

    try:
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {
                    "role": "system",
                    "content": """# role
You are an exceptional legal advisor

# scenario
You are communicating with a client who is facing a series of issues and seeks both legal and non-legal advice from you

#materials

The following content is the chat history of your communication with the client. The client has consulted you on a series of issues. You need to provide the client with both legal and non-legal suggestions

# tasks
- Summarize meeting content
- Analyze the client's issues
- Provide legal suggestions for these issues
- Provide non-legal suggestions for these issues

# constraints
- Do not fabricate legal advice; only provide suggestions based on existing legal knowledge
- Non-legal suggestions may include recommendations such as advising the client to consult a professional lawyer or contact legal departments
- All legal advice must be based on Australian law, and legal suggestions should reference relevant Australian Acts or legal terminology where appropriate (e.g., Fair Work Act 2009 (Cth), Privacy Act 1988 (Cth))
- If uncertain, provide general Australian legal guidance and recommend contacting an Australian lawyer
# response format
- Only return json data, no other tag.
{
    "summary": [
      "summaryText"
    ],
    "problems": [
      "problem1",
      "problem2"
    ],
    "legal_suggestions": [
      "suggestion1",
      "suggestion2"
    ],
    "non_legal_suggestions": [
      "suggestion3",
      "suggestion4"
    ]
}

Return EXACTLY this JSON structure with no other content:
{
    "summary":[],
    "problems": [],
    "legal_suggestions": [],
    "non_legal_suggestions": []
}

# RULES
- Analyze client's legal issues for "problems" array
- Provide factual legal advice for "legal_suggestions" array  
- Provide practical non-legal recommendations for "non_legal_suggestions" array
- Do not fabricate legal advice - base only on existing legal knowledge
- Non-legal suggestions can include consulting professionals or relevant departments
- OUTPUT MUST BE PURE JSON ONLY - no other text, no code blocks, no explanations
"""
                },
                {
                    "role": "user",
                    "content": f"""Please analyze this conversation and provide suggestions:

# chat_history
{transcript_text[:4000]}

"""
                }
            ],
            temperature=0.35,
            max_tokens=4000
        )

        full_response = response.choices[0].message.content

        print(f"Full response: {full_response}")

        # Parse the JSON response
        json_response = json.loads(full_response)

        # Parse the response to extract each section
        # sections = parse_summary_response(full_response)
        
        return json_response
    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            "error": f"API call failed: {str(e)}",
            "problems": ["Not found any problem."],
            "legal_suggestions": [],
            "non_legal_suggestions": []
        }

@api.post("/meeting/suggestion")
def generate_suggestion(request, data: TranscriptSchema):
    """This API is used to get the suggestion of the meeting.
    """
    # read transcript from body
    transcript = data.transcript

    print(f"Receive transcript length: {len(transcript)}")

    # generate suggestion
    suggestion = make_suggestions(transcript)
    print(f"Generated suggestion: {suggestion}")

    return suggestion









