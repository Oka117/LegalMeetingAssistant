from ninja import NinjaAPI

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