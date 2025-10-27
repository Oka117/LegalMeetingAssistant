"use client";

import { useState, useEffect, useMemo } from 'react';
import { ArrowPathIcon, ArrowDownTrayIcon } from '@heroicons/react/24/solid'
import { api } from '~/trpc/react';

const AUTO_REFRESH_MIN_INCREMENT = 5;
const AUTO_REFRESH_MAX_INCREMENT = 10;

type TranscriptLine = {
  speaker?: string;
  text?: string;
  timestampSec?: number;
};

type SuggestionResponse = {
  summary?: string | string[];
  problems?: string[];
  legal_suggestions?: string[];
  non_legal_suggestions?: string[];
  error?: string;
};

const SummaryBoard = (props: { meetingId: string }) => {
  const [summaryText, setSummaryText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [nextAutoRefreshTarget, setNextAutoRefreshTarget] = useState<number | null>(null);

  const [summaryEnabled, setSummaryEnabled] = useState(false);


  const { data, refetch } = api.transcript.list.useQuery(
    {meetingId: props.meetingId}, { enabled: !!props.meetingId, refetchOnWindowFocus: false }
  );

  // Fetch meeting summary data from API on component mount
  // for memo to show the number of existing transcription entries (used to trigger automatic refresh)
  const transcripts = useMemo(() => data?.transcripts ?? [], [data?.transcripts]);


  const scheduleNextAutoRefresh = (currentCount: number) => {
    if (currentCount <= 0) {
      setNextAutoRefreshTarget(null);
      return;
    }
    const increment = Math.floor(Math.random() * (AUTO_REFRESH_MAX_INCREMENT - AUTO_REFRESH_MIN_INCREMENT + 1)) +
      AUTO_REFRESH_MIN_INCREMENT;
    setNextAutoRefreshTarget(currentCount + increment);
  };

  // Normalize the backend summary into a string
  const normalizeSummary = (s: unknown) =>
    Array.isArray(s) ? s.map(String).join('\n') : typeof s === 'string' ? s : '';

  const fetchSummaryData = async (autoTriggered = false) => {
    if (!summaryEnabled) {
      return;
    }
    let latestTranscripts: TranscriptLine[] = transcripts;
    try {
      setLoading(true);
      setError(null);

      // Read meetingId from props
      const meetingId = props.meetingId;
    if (!meetingId) {
      throw new Error('Meeting ID is required to fetch summary data');
    }
      // refetch and then use the transcripts in the return value
      const meetingWords = await refetch();
      latestTranscripts = meetingWords.data?.transcripts ?? transcripts;

      if (!latestTranscripts || latestTranscripts.length === 0) {
        throw new Error('No transcripts available to generate summary');
      }

      // Assemble into continuous text and send to /api/meeting/suggestion (Next API)
      const combinedTranscript = latestTranscripts
        .map((line) => `(${line?.speaker ?? 'Speaker'} at ${(line?.timestampSec ?? 0)}s): ${line?.text ?? ''}`.trim())
        .join('\n');

      if (!combinedTranscript.trim()) {
        throw new Error('No transcripts available to generate summary');
      }

      const response = await fetch('/api/meeting/suggestion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          // "transcript": allWords
          transcript: combinedTranscript,
        }),
      });
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Failed to fetch summary: ${response.status} ${response.statusText} - ${body}`);
      }

      const result: SuggestionResponse = await response.json();
      if (result.error) throw new Error(result.error);

      const summary = normalizeSummary(result.summary);
      if (!summary.trim()) {
        throw new Error('Summary response did not contain any content');
      }

      setSummaryText(summary);
      scheduleNextAutoRefresh(latestTranscripts.length);
    } catch (err) {
      console.error('Error fetching summary:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'An error occurred while fetching summary data';
      setError(message);
      if (autoTriggered) {
        scheduleNextAutoRefresh(latestTranscripts?.length ?? 0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSummaryEnabled(false);
    setSummaryText('');
    setHasInitialized(false);
    setNextAutoRefreshTarget(null);
  }, [props.meetingId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStop = (event: Event) => {
      const detail = (event as CustomEvent<{ meetingId?: string }>).detail;
      if (detail?.meetingId !== props.meetingId) return;
      setSummaryEnabled(true);
      setHasInitialized(false);
    };

    const handleStart = (event: Event) => {
      const detail = (event as CustomEvent<{ meetingId?: string }>).detail;
      if (detail?.meetingId !== props.meetingId) return;
      setSummaryEnabled(false);
      setSummaryText('');
      setHasInitialized(false);
      setNextAutoRefreshTarget(null);
      setError(null);
    };

    window.addEventListener('meeting-stt-stopped', handleStop as EventListener);
    window.addEventListener('meeting-stt-started', handleStart as EventListener);

    return () => {
      window.removeEventListener('meeting-stt-stopped', handleStop as EventListener);
      window.removeEventListener('meeting-stt-started', handleStart as EventListener);
    };
  }, [props.meetingId]);

  // first time and has transcription, run aotu once
  useEffect(() => {
    const transcriptCount = transcripts.length;
    if (!props.meetingId || transcriptCount === 0 || !summaryEnabled) return;

    if (!hasInitialized && !loading) {
      setHasInitialized(true);
      void fetchSummaryData();
    }
  }, [props.meetingId, transcripts.length, hasInitialized, loading, summaryEnabled]);

  // Random threshold auto refresh
  useEffect(() => {
    const transcriptCount = transcripts.length;
    if (!props.meetingId || transcriptCount === 0 || !summaryEnabled) return;

    if (nextAutoRefreshTarget === null) {
      scheduleNextAutoRefresh(transcriptCount);
      return;
    }

    if (transcriptCount >= nextAutoRefreshTarget && !loading) {
      void fetchSummaryData(true);
    }
  }, [props.meetingId, transcripts.length, nextAutoRefreshTarget, loading, summaryEnabled]);

  // Export plain text
  const exportSummary = () => {
    if (!summaryText.trim()) return;
    const blob = new Blob([`Meeting Summary:\n${summaryText}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meeting-summary.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };


  return (
    <div className="w-full">
      <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">
            Meeting Summary Board
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => void fetchSummaryData()}
              className="px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
              disabled={loading || !summaryEnabled}
            >
              <ArrowPathIcon className="w-5 h-5 mr-2" />
              {loading ? 'Refreshing...' : 'Refresh Summary'}
            </button>
            <button
              onClick={exportSummary}
              className="px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
              disabled={!summaryText.trim()}
            >
              <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
              Export Summary
            </button>
          </div>
        </div>
      <div className="h-full w-full rounded-lg bg-white p-4 shadow-md">
        

        {loading ? (
          <div className="flex justify-center items-center py-10">
            <p className="text-gray-500">Loading summary data...</p>
          </div>
        ) : error ? (
          <div className="text-red-500 p-4 bg-red-50 rounded-md">
            Error: {error}
          </div>
        ) : !summaryText.trim() ? (
          <div className="text-gray-500 p-4">No summary data available yet.</div>
        ) : (
          <div className="space-y-4 whitespace-pre-wrap text-gray-700 leading-relaxed">
            {summaryText}
          </div>
        )}
      </div>
    </div>
  );
};

export default SummaryBoard;