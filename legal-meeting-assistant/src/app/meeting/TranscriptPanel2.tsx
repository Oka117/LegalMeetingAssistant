"use client";

import { useState, useEffect } from 'react';
import { ArrowPathIcon } from '@heroicons/react/24/solid'

export default function TranscriptPanel2({ meetingId }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [transcripts, setTranscripts] = useState([]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetch(`/api/meeting/transcript/${meetingId}`);
      const data = await result.json();
      if (data.error) {
        throw new Error(data.error.message || 'Failed to refresh transcripts');
      }

      if (data?.status !== 'success') {
        setError(data.status || 'Failed to refresh transcripts');
      }
      
      setTranscripts(data?.transcripts || []);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
      
    }
  };

  return (
    <div>
    <div className='flex items-center justify-between mb-2'>
        <h2 className="text-lg font-semibold">Transcript (from Server)</h2>
      <button 
        onClick={handleRefresh}
        disabled={loading}
        className="p-2 px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
      >
        <ArrowPathIcon className="w-5 h-5 mr-2" />
        {loading ? 'Refreshing...' : 'Refresh Transcripts'}
      </button>
    </div>
      <div className="rounded-lg shadow-md p-3 max-h-80 overflow-auto bg-white/80">
          {loading ? (
            <div className="text-sm text-gray-500">Loading transcripts...</div>
          ) : error ? (
            <div className="text-sm text-red-600">
              Error: {error || 'Failed to load transcripts'}
              <button 
                onClick={handleRefresh}
                className="ml-2 text-blue-600 hover:underline"
              >
                Retry
              </button>
            </div>
          ) : !transcripts?.length ? (
            <div className="text-sm text-gray-500">No transcription records yet.</div>
          ) : (
            transcripts?.map((line) => (
              <div key={line.index} className="text-sm">
                <span className="opacity-60 mr-2">[{line.end}s]</span>
                <span className="font-semibold mr-2">{line.speaker}:</span>
                <span>{line.text}</span>
              </div>
            ))
          )}
        </div>
    </div>
  );
}