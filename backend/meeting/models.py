from django.db import models

# Create your models here.
class MeetingTranscript(models.Model):
    # Define choices for status field
    TRANSCRIPTION_STATUS_CHOICES = (
        ('transcribing', 'Transcribing'),
        ('failed', 'Failed'),
        ('success', 'Success'),
        ('pending', 'Pending'),
    )
    
    meeting_id = models.CharField(max_length=100, unique=True, help_text="Unique identifier for the meeting")
    status = models.CharField(
        max_length=20,
        choices=TRANSCRIPTION_STATUS_CHOICES,
        default='pending',
        help_text="Status of the meeting transcription process"
    )
    typescripts = models.TextField(blank=True, null=True, help_text="Transcription text result")
    created_at = models.DateTimeField(auto_now_add=True, help_text="Creation timestamp")
    updated_at = models.DateTimeField(auto_now=True, help_text="Last update timestamp")
    
    def __str__(self):
        return f"Transcript for meeting {self.meeting_id} - Status: {self.get_status_display()}"
    
    class Meta:
        verbose_name = "Meeting Transcript"
        verbose_name_plural = "Meeting Transcripts"
        ordering = ['-updated_at']

