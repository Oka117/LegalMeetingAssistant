"use client";

import { useState } from 'react';

// Mock meeting summary data - in production should be fetched from meeting context or API
const mockSummaryData = {
  bulletPoints: [
    'Client\'s main reason for contract termination is delivery delay',
    'Opposing counsel agreed to extend project deadline by 30 days',
    'Both parties agreed to provide revised timeline next week',
    'Need to prepare alternative options for breach of contract compensation clauses'
  ],
  sttSummary: [
    'Meeting start time: 14:00',
    'Participants: 3 clients, 2 from our side',
    'Main topic: Contract execution dispute resolution',
    'Next meeting time: Next Friday 10:00'
  ],
  meetingNotes: [
    'Client concerns: Delivery quality and timeline',
    'Our position: Willing to negotiate but need to reserve right to claim liability',
    'Consensus reached: Phased delivery acceptance',
    'Action item: Draft supplementary agreement'
  ],
  realtimeUpdates: [
    '14:05 - Client raised delivery delay issue',
    '14:15 - Technical team explained delay reasons',
    '14:25 - Both parties agreed to extend delivery deadline',
    '14:35 - Determined responsibility for drafting supplementary agreement'
  ]
};

const SummaryBoard = () => {
  const [activeTab, setActiveTab] = useState('bulletPoints');

  // Export summary content as text file
  const exportSummary = () => {
    const content = mockSummaryData[activeTab as keyof typeof mockSummaryData].join('\n- ');
    const blob = new Blob([`会议总结 (${getTabName(activeTab)}):\n- ${content}`], { type: 'text/plain' });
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
            onClick={exportSummary}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center"
            >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3-7a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1z" clipRule="evenodd" />
                <path d="M9 9a1 1 0 012 0v5a1 1 0 01-2 0V9z" />
            </svg>
            Export Summary
            </button>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200 mb-4">
            {Object.keys(mockSummaryData).map((tabKey) => (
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
            {mockSummaryData[activeTab as keyof typeof mockSummaryData].map((item, index) => (
                <li key={index} className="py-1 border-b border-gray-100 last:border-0">{item}</li>
            ))}
            </ul>
        </div>
        </div>
    </div>
    
  );
};

export default SummaryBoard;