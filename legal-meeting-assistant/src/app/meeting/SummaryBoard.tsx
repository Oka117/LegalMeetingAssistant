"use client";

import { useState, useEffect } from 'react';
import { ArrowPathIcon, ArrowDownTrayIcon } from '@heroicons/react/24/solid'

const SummaryBoard = () => {
  const [activeTab, setActiveTab] = useState('bulletPoints');
  // State for meeting summary data
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch meeting summary data from API on component mount
  const fetchSummaryData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/meeting/summary/1');
      if (!response.ok) {
        throw new Error(`Failed to fetch summary: ${response.statusText}`);
      }
      const result = await response.json();

      console.log('Fetched summary data:', result.data);

      // The API response should have a 'data' key containing the summary data
      setSummaryData(result.data);
    } catch (err) {
      setError(err.message || 'An error occurred while fetching summary data');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchSummaryData();
  }, []);

  // Export summary content as text file
  const exportSummary = () => {
    if (!summaryData) return;
    
    const content = summaryData[activeTab as keyof typeof summaryData]?.join('\n- ') || '';
    const blob = new Blob([`Meeting Summary (${getTabName(activeTab)}):\n- ${content}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-summary-${getTabName(activeTab)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Get tab display name
  const getTabName = (tabKey: string): string => {
    const tabNames = {
      bulletPoints: 'Bullet Points Summary',
      sttSummary: 'STT Page Summary',
      meetingNotes: 'Meeting Notes',
      realtimeUpdates: 'Realtime Updates'
    };
    return tabNames[tabKey as keyof typeof tabNames] || tabKey;
  };

  return (
  <div className="mt-12">
    <div className="bg-white rounded-lg shadow-md p-4 w-full mx-auto h-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">Meeting Summary Board</h2>
        <button
          onClick={fetchSummaryData}
          className="px-3 py-2 rounded-lg shadow-md text-sm hover:bg-gray-50 cursor-pointer flex items-center"
          disabled={loading}
        >
          <ArrowPathIcon className="w-5 h-5 mr-2" />
          Refresh Summary
        </button>
        <button
          onClick={exportSummary}
          className="px-3 py-2 rounded-lg shadow-md text-sm  hover:bg-gray-50 cursor-pointer flex items-center"
          disabled={!summaryData}
        >
          <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
          Export Summary
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <p className="text-gray-500">Loading summary data...</p>
        </div>
      ) : error ? (
        <div className="text-red-500 p-4 bg-red-50 rounded-md">
          Error: {error}
        </div>
      ) : !summaryData ? (
        <div className="text-gray-500 p-4">No summary data available.</div>
      ) : (
        <>
          {/* Tab Navigation */}
          <div className="border-b border-gray-200 mb-4">
            {Object.keys(summaryData).map((tabKey) => (
              <button
                key={tabKey}
                onClick={() => setActiveTab(tabKey)}
                className={`py-2 px-4 text-sm font-medium ${activeTab === tabKey
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700 border-b-2 border-transparent'}
                `}
              >
                {getTabName(tabKey)}
              </button>
            ))}
          </div>

          {/* Summary Content Area */}
          <div className="space-y-4">
            <ul className="list-disc pl-5 space-y-2 text-gray-700">
              {summaryData[activeTab as keyof typeof summaryData]?.map((item: string, index: number) => (
                <li key={index} className="py-1 border-b border-gray-100 last:border-0">{item}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  </div>
);
};

export default SummaryBoard;