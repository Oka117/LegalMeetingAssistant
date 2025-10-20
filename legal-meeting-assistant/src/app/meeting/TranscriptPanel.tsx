"use client";

import { useState, useEffect } from 'react';
import { api } from '~/trpc/react';
import { ArrowPathIcon } from '@heroicons/react/24/solid'

export default function TranscriptPanel({ meetingId }) {

  const { data, refetch, isLoading: initialLoading, error: queryError } = api.transcript.list.useQuery(
    {meetingId}, { enabled: !!meetingId, refetchOnWindowFocus: false }
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await refetch();
      if (result.error) {
        throw new Error(result.error.message || 'Failed to refresh transcripts');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
    <div className='flex items-center justify-between mb-2'>
        <h2 className="text-lg font-semibold">Transcript History(from DB)</h2>
      <button 
        onClick={handleRefresh}
        disabled={loading || initialLoading}
        className="p-2 px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
      >
        <ArrowPathIcon className="w-5 h-5 mr-2" />
        {loading ? 'Refreshing...' : 'Refresh Transcripts'}
      </button>
    </div>
      <div className="rounded-lg shadow-md p-3 max-h-80 overflow-auto bg-white/80">
          {initialLoading ? (
            <div className="text-sm text-gray-500">Loading transcripts...</div>
          ) : error || queryError ? (
            <div className="text-sm text-red-600">
              Error: {(error || queryError.message) || 'Failed to load transcripts'}
              <button 
                onClick={handleRefresh}
                className="ml-2 text-blue-600 hover:underline"
              >
                Retry
              </button>
            </div>
          ) : !data?.transcripts?.length ? (
            <div className="text-sm text-gray-500">No transcription records yet.</div>
          ) : (
            data?.transcripts?.map((line) => (
              <div key={line.id} className="text-sm">
                <span className="opacity-60 mr-2">[{line.timestampSec}s]</span>
                <span className="font-semibold mr-2">{line.speaker}:</span>
                <span>{line.text}</span>
              </div>
            ))
          )}
        </div>
    </div>
  );
}