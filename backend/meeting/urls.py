from ninja import NinjaAPI, Schema
import json
from transformers import T5ForConditionalGeneration, T5Tokenizer
api = NinjaAPI()

@api.post("/upload/audio")
def upload_audio(request, file: bytes = None):
    """This API is used to upload voice files.

    Args:
        request (_type_): _description_
        file (bytes, optional): _description_. Defaults to None.

    Returns:
        _type_: _description_
    """

    if file is None:
        return {"error": "No file uploaded"}
    # Process the uploaded voice file here
    return {"message": "Voice file uploaded successfully"}

def summarize_meeting(transcript: str):
    """This function summarizes the meeting transcript into bullet points, stt summary, meeting notes, and realtime updates."""
    # Load model
    model_name = "google/flan-t5-small"
    tokenizer = T5Tokenizer.from_pretrained(model_name)
    model = T5ForConditionalGeneration.from_pretrained(model_name)

    prompt = f"""
    Summarize the following meeting transcript into bullet points.
    Transcript: {transcript}
    """
    inputs = tokenizer.encode(prompt, return_tensors="pt")
    bullet_points = model.generate(inputs)

    prompt = f"""
    Summarize the following meeting transcript into stt summary.
    Transcript: {transcript}
    """
    stt_summary = model.generate(inputs)

    prompt = f"""
    Summarize the following meeting transcript into meeting notes.
    Transcript: {transcript}
    """
    meeting_notes = model.generate(inputs)

    prompt = f"""
    Summarize the following meeting transcript into realtime updates.
    Transcript: {transcript}
    """
    realtime_updates = model.generate(inputs)

    return {
        "bullet_points": tokenizer.decode(bullet_points[0], skip_special_tokens=True),
        "stt_summary": tokenizer.decode(stt_summary[0], skip_special_tokens=True),
        "meeting_notes": tokenizer.decode(meeting_notes[0], skip_special_tokens=True),
        "realtime_updates": tokenizer.decode(realtime_updates[0], skip_special_tokens=True)
    }


class TranscriptSchema(Schema):
    """Schema for meeting transcript input."""
    transcript: str = ""

@api.post("/summary")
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

@api.get("/summary/{meeting_id}")
def get_summary(request, meeting_id: int):
    """This API is used to get the summary of the meeting.

    Args:
        request (_type_): _description_
        file (bytes, optional): _description_. Defaults to None.

    Returns:
        _type_: _description_
    """

    result = {
        "data": {
            "bullet_points": [
                'Client\'s main reason for contract termination is delivery delay',
                'Opposing counsel agreed to extend project deadline by 30 days',
                'Both parties agreed to provide revised timeline next week',
                'Need to prepare alternative options for breach of contract compensation clauses'
            ],
            "stt_summary": [
                'Meeting start time: 14:00',
                'Participants: 3 clients, 2 from our side',
                'Main topic: Contract execution dispute resolution',
                'Next meeting time: Next Friday 10:00'
            ],
            "meeting_notes": [
                'Client concerns: Delivery quality and timeline',
                'Our position: Willing to negotiate but need to reserve right to claim liability',
                'Consensus reached: Phased delivery acceptance',
                'Action item: Draft supplementary agreement'
            ],
            "realtime_updates": [
                '14:05 - Client raised delivery delay issue',
                '14:15 - Technical team explained delay reasons',
                '14:25 - Both parties agreed to extend delivery deadline',
                '14:35 - Determined responsibility for drafting supplementary agreement'
            ]
        }
    }

    return result