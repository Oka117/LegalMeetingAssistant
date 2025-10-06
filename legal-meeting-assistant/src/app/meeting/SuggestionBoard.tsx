const SuggestionBoard = ({}) => {
  return (
    <div className="w-full flex flex-col space-y-2">
        <h2 className="text-2xl font-bold">Problems</h2>
        <small>The problems encountered by the customer.</small>
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <p className="text-gray-700">No problems yet.</p>
        </div>

      <h2 className="text-2xl font-bold">Legal recommendations</h2>
      <small>The suggestions made by the assistant.</small>
      <div className="bg-white p-4 rounded-lg shadow-sm">
        <p className="text-gray-700">No suggestions yet.</p>
      </div>

      <h2 className="text-2xl font-bold">Non-legal recommendations</h2>
      <small>The suggestions made by the assistant.</small>
      <div className="bg-white p-4 rounded-lg shadow-sm">
        <p className="text-gray-700">No suggestions yet.</p>
      </div>
    </div>
  );
};

export default SuggestionBoard;
