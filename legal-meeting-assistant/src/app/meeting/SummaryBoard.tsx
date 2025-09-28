"use client";

import { useState, useEffect, type JSX } from 'react';
import { ArrowPathIcon, ArrowDownTrayIcon } from '@heroicons/react/24/solid'
import { api } from '~/trpc/react';

interface SummaryData {
  bullet_points: string[];
  stt_summary: string[];
  meeting_notes: string[];
  realtime_updates: string[];
}

const SummaryBoard = (props: { meetingId: string }) => {
  const [activeTab, setActiveTab] = useState<string>('bullet_points');
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const { data, refetch } = api.transcript.list.useQuery(
    { meetingId: props.meetingId }, 
    { enabled: !!props.meetingId, refetchOnWindowFocus: false }
  );

  const sendMeetingSummary = async (allWords: string) => {
    try {
      const response = await fetch('/api/meeting/summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          transcript: allWords
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch summary: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('Fetched summary data:', result);

      // Assuming the API returns the summary data directly
      setSummaryData(result['data']);
    } catch (err) {
      console.error('Error fetching summary:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching summary data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch meeting summary data from API on component mount
  const fetchSummaryData = async () => {
    try {
      setLoading(true);
      setError(null);

      const meetingId = props.meetingId;
      console.log('Fetching summary for meeting ID:', meetingId);
      
      if (!meetingId) {
        throw new Error('Meeting ID is required to fetch summary data');
      }

      // Refetch the transcripts
      const meetingWords = await refetch();
      console.log('Fetched meeting words:', meetingWords);

      // Transform meeting words to a single string
      const allWords = meetingWords.data?.transcripts?.map(line => 
        `(${line.speaker} said at ${line.timestampSec}s): ${line.text}`
      ).join(". ") || "";
      
      console.log('All meeting words:', allWords);

      if (allWords.trim().length === 0) {
        throw new Error('No transcripts available to generate summary');
      }

      await sendMeetingSummary(allWords);
    } catch (err) {
      console.error('Error in fetchSummaryData:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching summary data');
      setLoading(false);
    }
  };

  // 备选方案：如果不想使用文件选择器，可以直接加载固定测试文件
  const fetchSummaryDataWithTestData = async () => {
  try {
    setLoading(true);
    setError(null);
    
    // 从公共目录加载测试文件
    const response = await fetch('/testdata/test1.srt');
    if (!response.ok) {
      throw new Error(`Failed to load test file: ${response.statusText}`);
    }
    
    const fileContent = await response.text();
    
    // 直接将文件内容发送到后端处理
    await sendMeetingSummary(fileContent);
  } catch (err) {
    console.error('Error loading fixed test data:', err);
    setError(err instanceof Error ? err.message : 'An error occurred while loading test data');
    setLoading(false);
  }
};

  // Export summary content as text file
  const exportSummary = () => {
    if (!summaryData) return;
    
    const content = summaryData[activeTab as keyof SummaryData] || [];
    const blob = new Blob([`Meeting Summary (${getTabName(activeTab)}):\n\n${content.join('\n')}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-summary-${getTabName(activeTab).toLowerCase().replace(/\s+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Get tab display name
  const getTabName = (tabKey: string): string => {
    const tabNames: Record<string, string> = {
      bullet_points: 'Bullet Points Summary',
      stt_summary: 'STT Summary',
      meeting_notes: 'Meeting Notes',
      realtime_updates: 'Realtime Updates'
    };
    return tabNames[tabKey] || tabKey;
  };

  // Format content for display (add line breaks for better readability)
  const formatContent = (content: string[]): JSX.Element => {
    return (
      <ul className="whitespace-pre-line text-gray-700">
        {content.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    );
  };

  return (
    <div className="mt-12">
      <div className="bg-white rounded-lg shadow-md p-4 w-full mx-auto h-full">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Meeting Summary Board</h2>
          <div className="flex gap-2">
            <button
              onClick={fetchSummaryData}
              disabled={loading}
              className="px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md text-sm hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center transition-colors"
            >
              <ArrowPathIcon className={`w-5 h-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Generating...' : 'Generate Summary'}
            </button>
            <button
              onClick={fetchSummaryDataWithTestData}
              disabled={loading}
              className="px-3 py-2 bg-gray-500 text-white rounded-lg shadow-md text-sm hover:bg-gray-600 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center transition-colors"
            >
              <ArrowPathIcon className={`w-5 h-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Test with Sample Data
            </button>
            <button
              onClick={exportSummary}
              disabled={!summaryData}
              className="px-3 py-2 bg-green-500 text-white rounded-lg shadow-md text-sm hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center transition-colors"
            >
              <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
              Export
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <p className="text-gray-500 ml-3">Generating summary...</p>
          </div>
        ) : error ? (
          <div className="text-red-500 p-4 bg-red-50 rounded-md">
            Error: {error}
          </div>
        ) : !summaryData ? (
          <div className="text-gray-500 p-4 text-center">
            <p>No summary data available.</p>
            <p className="text-sm mt-2">Click "Generate Summary" to create a meeting summary from transcripts.</p>
          </div>
        ) : (
          <>
            {/* Tab Navigation */}
            <div className="border-b border-gray-200 mb-4">
              <nav className="flex space-x-8">
                {Object.keys(summaryData).map((tabKey) => (
                  <button
                    key={tabKey}
                    onClick={() => setActiveTab(tabKey)}
                    className={`py-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tabKey
                        ? 'text-blue-600 border-blue-600' 
                        : 'text-gray-500 hover:text-gray-700 border-transparent hover:border-gray-300'
                    }`}
                  >
                    {getTabName(tabKey)}
                  </button>
                ))}
              </nav>
            </div>

            {/* Summary Content Area */}
            <div className="min-h-[200px] p-4 bg-gray-50 rounded-lg">
              {formatContent(summaryData[activeTab as keyof SummaryData])}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SummaryBoard;