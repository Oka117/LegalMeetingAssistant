'use client'

import { useState, useEffect } from 'react';
import { api } from '~/trpc/react';

const SuggestionBoard = ({meetingId}: {meetingId: string}) => {

    const [loading, setLoading] = useState(false);
    const [problems, setProblems] = useState([]);
    const [legalSuggetions, setLegalSuggetions] = useState([]);
    const [nonLegalSuggetions, setNonLegalSuggetions] = useState([]);
    const [transcript, setTranscript] = useState('');
    const [hasInitialized, setHasInitialized] = useState(false);
    const [autoAnalysisEnabled, setAutoAnalysisEnabled] = useState(false);

    const { data, refetch } = api.transcript.list.useQuery(
      {meetingId: meetingId}, { enabled: !!meetingId, refetchOnWindowFocus: false }
    );

     useEffect(() => {
      setHasInitialized(false);
      setAutoAnalysisEnabled(false);
    }, [meetingId]);

    useEffect(() => {
      if (typeof window === 'undefined') return;

      const handleStop = (event: Event) => {
        const detail = (event as CustomEvent<{ meetingId?: string }>).detail;
        if (detail?.meetingId !== meetingId) return;
        setAutoAnalysisEnabled(true);
      };

      const handleStart = (event: Event) => {
        const detail = (event as CustomEvent<{ meetingId?: string }>).detail;
        if (detail?.meetingId !== meetingId) return;
        setAutoAnalysisEnabled(false);
      };

      window.addEventListener('meeting-stt-stopped', handleStop as EventListener);
      window.addEventListener('meeting-stt-started', handleStart as EventListener);

      return () => {
        window.removeEventListener('meeting-stt-stopped', handleStop as EventListener);
        window.removeEventListener('meeting-stt-started', handleStart as EventListener);
      };
    }, [meetingId]);

    useEffect(() => {
      if (!data?.transcripts) {
        return;
      }

      const transcriptText = data.transcripts
        .map(line => `(${line.speaker} said at ${line.timestampSec}s): ${line.text}`)
        .join("\n");

      setTranscript(transcriptText);

      if (!hasInitialized && transcriptText.trim() && autoAnalysisEnabled)  {
        setHasInitialized(true);
        void sendData(transcriptText);
      }
    }, [data, hasInitialized, autoAnalysisEnabled]);

    useEffect(() => {
      if (!autoAnalysisEnabled) {
        setHasInitialized(false);
        return;
      }

      void fetchMeetingWords(true);

      const interval = window.setInterval(() => {
        void fetchMeetingWords(true);
      }, 120000);

      return () => {
        window.clearInterval(interval);
      };
    }, [autoAnalysisEnabled]);

  // Send data to fetch suggestions
  const sendData = async (data: string, autoTriggered = false) => {
    if (!data.trim()) {
        if (!autoTriggered) {
          console.warn('Transcript is required to fetch suggestions');
        }
        return;
    }

      try {
        setLoading(true);
        setTranscript(data);
      const response = await fetch("/api/meeting/suggestion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
            "transcript": data
        }),
      });
      const suggestions = await response.json();
      console.log('Fetched suggestions:', suggestions);
      setProblems(suggestions.problems);
      setLegalSuggetions(suggestions.legal_suggestions);
      setNonLegalSuggetions(suggestions.non_legal_suggestions);
    } catch (error) {
      console.error("Error fetching suggestions:", error);
    } finally {
        setLoading(false);
    }
  };

  const sendTranscript = () => {
    sendData(transcript);
  }

  const sendSample = () => {
    const sampleData = "1\n00:00:00,000 --> 00:00:04,000\nClient: Hello, I'm having serious issues with my former employer.\n\n2\n00:00:04,000 --> 00:00:08,000\nClient: They terminated my contract without notice and withheld my final paycheck.\n\n3\n00:00:08,000 --> 00:00:12,000\nLawyer: I understand your concern. Let me analyze your employment situation.\n\n4\n00:00:12,000 --> 00:00:16,000\nLawyer: First, gather all employment documents and termination communications.\n\n5\n00:00:16,000 --> 00:00:20,000\nLawyer: Legally, you may have claims for wrongful termination and unpaid wages.\n\n6\n00:00:20,000 --> 00:00:24,000\nLawyer: Non-legally, document everything and consider mediation before litigation.\n\n7\n00:00:24,000 --> 00:00:28,000\nClient: Should I contact the labor board? I need this resolved quickly.\n\n8\n00:00:28,000 --> 00:00:32,000\nLawyer: Yes, file with labor authorities. Meanwhile, preserve all evidence."
    sendData(sampleData);
  }

  const viewData = () => {
    if (!transcript) {
        alert('No Transcript');
        return;
    }
    alert(transcript);
  }

  const fetchMeetingWords = async (autoTriggered = false) => {
    if (loading) return;
    const meetingWords = await refetch();
    console.log('Fetched meeting words:', meetingWords);
    
    const transcripts = meetingWords.data?.transcripts ?? data?.transcripts;
    if (!transcripts) {
      return;
    }
    const transcriptText = transcripts
      .map(line => `(${line.speaker} said at ${line.timestampSec}s): ${line.text}`)
      .join("\n");
    setTranscript(transcriptText);
    if (transcriptText.trim()) {
      void sendData(transcriptText, autoTriggered);
    }
  }

  return (
    <div className="w-full flex flex-col space-y-2">
        <h2 className="text-2xl font-bold">Problems & Suggestions</h2>
        {/* <div className="flex gap-2">
            <button 
                disabled={loading}
                onClick={fetchMeetingWords}
            className="flex rounded-lg shadow-md items-center px-3 py-2 text-sm bg-gray-800 hover:bg-gray-900 text-white cursor-pointer">Fetch Meeting History</button>
            <button 
                disabled={loading}
            className="flex rounded-lg shadow-md items-center px-3 py-2 text-sm bg-gray-800 hover:bg-gray-900 text-white cursor-pointer"
                onClick={sendTranscript}>Start Analysis</button>
            <button 
                disabled={loading}
                className="flex rounded-lg shadow-md items-center px-3 py-2 text-sm bg-gray-800 hover:bg-gray-900 text-white cursor-pointer" onClick={sendSample}>Start Analysis Example Data</button>
            <button 
                // disabled={transcript === ""}
                className="flex rounded-lg shadow-md items-center px-3 py-2 text-sm bg-gray-800 hover:bg-gray-900 text-white cursor-pointer" onClick={viewData}>View Transcript</button>
        </div> */}
        <h2 className="text-xl font-bold">Problems</h2>
        <small>The problems encountered by the client.</small>

        {loading ? (
            <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-gray-700">Loading...</p>
            </div>
        ) :
        
        problems.length > 0 ? (
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <ul className="list-disc list-inside text-gray-700">
              {problems.map((problem, index) => (
                <li key={index}>{problem}</li>
              ))}
            </ul>
          </div>
        ) : (
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <p className="text-gray-700">No problems yet.</p>
        </div>
        )}

      <h2 className="text-xl font-bold">Legal recommendations</h2>
      <small>The Legal suggestions made by the assistant.</small>
      {loading ? (
            <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-gray-700">Loading...</p>
            </div>
        ) :
      
      legalSuggetions.length > 0 ? (
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <ul className="list-disc list-inside text-gray-700">
            {legalSuggetions.map((suggestion, index) => (
              <li key={index}>{suggestion}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <p className="text-gray-700">No legal suggestions yet.</p>
        </div>
      )}

      <h2 className="text-xl font-bold">Non-legal recommendations</h2>
      <small>The non-legal suggestions made by the assistant.</small>

      {loading ? (
            <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-gray-700">Loading...</p>
            </div>
        ) :
      
      nonLegalSuggetions.length > 0 ? (
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <ul className="list-disc list-inside text-gray-700">
            {nonLegalSuggetions.map((suggestion, index) => (
              <li key={index}>{suggestion}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <p className="text-gray-700">No non-legal suggestions yet.</p>
        </div>
      )}
    </div>
  );
};

export default SuggestionBoard;
