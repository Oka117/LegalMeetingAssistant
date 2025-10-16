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

const SummaryBoard = (props: { meetingId: string }) => {
  // const [activeTab, setActiveTab] = useState('bulletPoints');
  // // State for meeting summary data
  // const [summaryData, setSummaryData] = useState(null);
  const [summaryText, setSummaryText] = useState('');
  const [loading, setLoading] = useState(false);
  // const [error, setError] = useState(null);
  const [error, setError] = useState<string | null>(null);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [nextAutoRefreshTarget, setNextAutoRefreshTarget] = useState<number | null>(null);

  const { data, refetch } = api.transcript.list.useQuery(
      {meetingId: props.meetingId}, { enabled: !!props.meetingId, refetchOnWindowFocus: false }
    );

  // Fetch meeting summary data from API on component mount
  // const fetchSummaryData = async () => {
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

  const fetchSummaryData = async (autoTriggered = false) => {
    let latestTranscripts: TranscriptLine[] = transcripts;
    try {
      setLoading(true);
      setError(null);

      // Read meetingId from props
      const meetingId = props.meetingId;
      console.log('Fetching summary for meeting ID:', meetingId);
      if (!meetingId) {
        throw new Error('Meeting ID is required to fetch summary data');
      }

      // Read all meeting words from DB
      const meetingWords = await refetch();
      // console.log('Fetched meeting words:', meetingWords);
      latestTranscripts = meetingWords.data?.transcripts ?? transcripts;

      // Transform meeting words to a single string
      // const allWords = data?.transcripts?.map(line => (
      //   "(" + line.speaker + " said at " + line.timestampSec +  "s): " + line.text
      // )).join(".");
      // console.log('All meeting words:', allWords);

      // if (allWords.trim().length === 0) {
      if (!latestTranscripts || latestTranscripts.length === 0) {
        throw new Error('No transcripts available to generate summary');
      }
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
        throw new Error(`Failed to fetch summary: ${response.statusText}`);
      }
      const result = await response.json();
      const summary = typeof result?.summary === 'string' ? result.summary : typeof result?.data?.summary === 'string' ? result.data.summary : '';

      if (result?.error && !summary?.trim()) {
        throw new Error('Suggestion response did not contain any summary content');
      }
      // console.log('Fetched summary data:', result.data);
      if (!summary.trim()) {
        throw new Error('Summary response did not contain any content');
      }

      // The API response should have a 'data' key containing the summary data
      // setSummaryData(result.data);
      setSummaryText(summary);
      scheduleNextAutoRefresh(latestTranscripts.length);
    } catch (err) {
      console.error('Error fetching summary:', err);
      // setError(err.message || 'An error occurred while fetching summary data');
      const message = err instanceof Error ? err.message : 'An error occurred while fetching summary data';
      setError(message);
      if (autoTriggered) {
        scheduleNextAutoRefresh(latestTranscripts?.length ?? 0);
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const transcriptCount = transcripts.length;
    if (!props.meetingId || transcriptCount === 0) return;

    if (!hasInitialized && !loading) {
      setHasInitialized(true);
      void fetchSummaryData();
    }
  }, [props.meetingId, transcripts.length, hasInitialized, loading]);
  useEffect(() => {
    const transcriptCount = transcripts.length;
    if (!props.meetingId || transcriptCount === 0) return;

    if (nextAutoRefreshTarget === null) {
      scheduleNextAutoRefresh(transcriptCount);
      return;
    }

    if (transcriptCount >= nextAutoRefreshTarget && !loading) {
      void fetchSummaryData(true);
    }
  }, [props.meetingId, transcripts.length, nextAutoRefreshTarget, loading]);
  // }, []);

  // Export summary content as text file
  const exportSummary = () => {
    // if (!summaryData) return;
    
    // const content = summaryData[activeTab as keyof typeof summaryData]?.join('\n- ') || '';
    // const blob = new Blob([`Meeting Summary (${getTabName(activeTab)}):\n- ${content}`], { type: 'text/plain' });
    if (!summaryText.trim()) return;

    const blob = new Blob([`Meeting Summary:\n${summaryText}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    // a.download = `meeting-summary-${getTabName(activeTab)}.txt`;
    a.download = 'meeting-summary.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Get tab display name
  // const getTabName = (tabKey: string): string => {
  //   const tabNames = {
  //     bullet_points: 'Bullet Points Summary',
  //     stt_summary: 'STT Page Summary',
  //     meeting_notes: 'Meeting Notes',
  //     realtime_updates: 'Realtime Updates'
  //   };
  //   return tabNames[tabKey as keyof typeof tabNames] || tabKey;
  // };

  return (
  // <div className="w-full">
  //   <div className="h-full w-full rounded-lg bg-white p-4 shadow-md">
  //     <div className="flex justify-between items-center mb-6">
  //       <h2 className="text-xl font-bold text-gray-800">Meeting Summary Board</h2>
  //       <button
  //         onClick={fetchSummaryData}
  //         className="px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
  //         disabled={loading}
  //       >
  //         <ArrowPathIcon className="w-5 h-5 mr-2" />
  //         Refresh Summary
  //       </button>
  //       <button
  //         onClick={exportSummary}
  //         className="px-3 py-2 rounded-lg shadow-md text-sm  hover:bg-gray-50 cursor-pointer flex items-center"
  //         disabled={!summaryData}
  //       >
  //         <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
  //         Export Summary
  //       </button>
  //     </div>

  //     {loading ? (
  //       <div className="flex justify-center items-center py-10">
  //         <p className="text-gray-500">Loading summary data...</p>
  //       </div>
  //     ) : error ? (
  //       <div className="text-red-500 p-4 bg-red-50 rounded-md">
  //         Error: {error}
  //       </div>
  //     ) : !summaryData ? (
  //       <div className="text-gray-500 p-4">No summary data available.</div>
  //     ) : (
  //       <>
  //         {/* Tab Navigation */}
  //         <div className="border-b border-gray-200 mb-4">
  //           {Object.keys(summaryData).map((tabKey) => (
  //             <button
  //               key={tabKey}
  //               onClick={() => setActiveTab(tabKey)}
  //               className={`py-2 px-4 text-sm font-medium ${activeTab === tabKey
  //                 ? 'text-blue-600 border-b-2 border-blue-600' 
  //                 : 'text-gray-500 hover:text-gray-700 border-b-2 border-transparent'}
  //               `}
  //             >
  //               {getTabName(tabKey)}
  //             </button>
  //           ))}
  <div className="w-full">
      <div className="h-full w-full rounded-lg bg-white p-4 shadow-md">
        <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Meeting Summary Board</h2>
          <div className="flex gap-2">
            <button
              onClick={() => void fetchSummaryData()}
              className="px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
              disabled={loading}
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

          {/* Summary Content Area */}
          {/* <div className="space-y-4">
            {summaryData[activeTab as keyof typeof summaryData]} */}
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
         {/* </> */}
       {/* )} */}
    </div>
  // </div>
);
};

export default SummaryBoard;