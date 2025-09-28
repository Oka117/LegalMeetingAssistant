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

from openai import OpenAI

def summarize_meeting(transcript: str):
    """This function summarizes the meeting transcript using DeepSeek API with a single API call."""
    
    # Only accept transcripts 
    transcript = transcript[:512]
    
    # Initialize OpenAI client for DeepSeek API
    client = OpenAI(
        api_key="sk-9ef5f33e128f4ae1b06cd569e81c9cd8",
        base_url="https://api.deepseek.com/v1"
    )
    
    # Combined prompt to get all four summaries in one API call
    combined_prompt = f"""
    Based on the following meeting transcript, provide a JSON object with four keys: bullet_points, stt_summary, meeting_notes, and realtime_updates. Each key should contain an array of strings that represent the respective summary as described below.

    TRANSCRIPT:
    {transcript}

    For the JSON object:

    bullet_points: An array of strings, each string being a concise bullet point summarizing key decisions, action items, and important discussion points. Use actionable language and keep each point to 1-2 sentences.

    stt_summary: An array of strings, each string being a sentence or part of a natural-sounding summary suitable for voice playback. Keep it brief (3-5 sentences in total), focused on main topics and outcomes, using conversational language.

    meeting_notes: An array of strings, each string representing a section or point from structured meeting notes. Include key participants, agenda items, decisions, action items with responsibilities and deadlines, in a professional tone.

    realtime_updates: An array of strings, each string being a concise update as if shared during the meeting, focusing on new developments, decisions, changes, and highlighting what has changed.

    IMPORTANT:
    - The response must be a valid JSON object with exactly the keys: bullet_points, stt_summary, meeting_notes, realtime_updates.
    - Each value must be an array of strings.
    - Do not include any additional text outside the JSON object.
    - Ensure the content follows the guidelines for each summary type as described.
    """
    try:
        # Single API call to get all summaries
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "user", "content": combined_prompt}
            ],
            temperature=0.7,
            max_tokens=2000  # Increased token limit for all four summaries
        )
        
        full_response = response.choices[0].message.content
        # Parse the JSON response
        json_response = json.loads(full_response)

        # Parse the response to extract each section
        # sections = parse_summary_response(full_response)
        
        return json_response
    
    except Exception as e:
        return {
            "error": f"API call failed: {str(e)}",
            "bullet_points": "",
            "stt_summary": "",
            "meeting_notes": "",
            "realtime_updates": ""
        }

def parse_summary_response(full_response: str) -> dict:
    """
    Parse the full response to extract each summary section.
    
    Args:
        full_response: The complete response from the API
        
    Returns:
        Dictionary with section names as keys and content as values
    """
    sections = {}
    
    # Define the section headers we're looking for
    section_headers = [
        "### BULLET POINTS ###",
        "### STT SUMMARY ###", 
        "### MEETING NOTES ###",
        "### REAL-TIME UPDATES ###"
    ]
    
    # Find the positions of each section header
    header_positions = []
    for header in section_headers:
        pos = full_response.find(header)
        if pos != -1:
            header_positions.append((header, pos))
    
    # Sort by position to process in order
    header_positions.sort(key=lambda x: x[1])
    
    # Extract content for each section
    for i, (header, pos) in enumerate(header_positions):
        # Find the start of the content (after the header)
        content_start = pos + len(header)
        
        # Find the end of this section (either the next header or end of response)
        if i < len(header_positions) - 1:
            content_end = header_positions[i+1][1]
        else:
            content_end = len(full_response)
        
        # Extract and clean the content
        content = full_response[content_start:content_end].strip()
        
        # Remove the header from the section name for the dictionary key
        section_name = header.replace("###", "").strip()
        sections[section_name] = content
    
    return sections



def summarize_meeting_t5(transcript: str):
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