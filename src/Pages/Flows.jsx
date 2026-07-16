import React, { useEffect, useState } from "react";
import { getNodes, deleteFlow, updateFlow } from "../api/api-controller";
import { mapNodeDetails } from "../mappers/node-details-mapper";

function Flows() {
  const [flows, setFlows] = useState([]);
  const [editingFlow, setEditingFlow] = useState(null);
  const [editPriority, setEditPriority] = useState("");
  const [showAll, setShowAll] = useState(false);
  const MAX_VISIBLE = 5;

  useEffect(() => {
    fetchFlows();
  }, []);

  const fetchFlows = async () => {
    try {
      const response = await getNodes();
      const nodes = response["opendaylight-inventory:nodes"]?.node || [];
      const parsedNodes = nodes.map((node) =>
        mapNodeDetails({ "opendaylight-inventory:node": [node] })
      );

      const extractedFlows = parsedNodes.flatMap((node) =>
        node.flowTables.flatMap((table) =>
          table.flows.map((flow) => ({
            id: flow.id,
            node: node.id,
            tableId: table.id,
            priority: flow.priority,
            match: flow.match || null,
            instructions: flow.instructions || null,
            cookie: flow.cookie || null,
            actions: flow.instructions?.instruction || [],
          }))
        )
      );

      setFlows(extractedFlows);
    } catch (err) {
      console.error("❌ Flow fetch failed", err);
    }
  };

  const handleDelete = async (flowId) => {
    const flowToDelete = flows.find((f) => f.id === flowId);
    if (!flowToDelete) return;

    try {
      await deleteFlow(flowToDelete.node, flowToDelete.tableId, flowId);
      setFlows(flows.filter((f) => f.id !== flowId));
    } catch (err) {
      console.error("❌ Failed to delete flow", err);
    }
  };

  const handleEdit = (flowId) => {
    const flow = flows.find((f) => f.id === flowId);
    setEditingFlow(flow);
    setEditPriority(flow.priority);
  };

  const handleUpdate = async () => {
    try {
      const updatedFlow = {
        ...editingFlow,
        priority: editPriority,
      };

      await updateFlow(updatedFlow.node, updatedFlow.tableId, updatedFlow.id, updatedFlow);
      setFlows(flows.map((f) => (f.id === updatedFlow.id ? updatedFlow : f)));
      setEditingFlow(null);
    } catch (err) {
      console.error("❌ Failed to update flow", err);
    }
  };

  return (
    <div className="p-4 sm:p-8">
      <h1 className="text-xl sm:text-2xl font-bold mb-4">All Flows</h1>
      
      <div className="overflow-x-auto">
        <table className="min-w-full border bg-white shadow rounded text-sm sm:text-base">
          <thead className="bg-gray-100 text-left">
            <tr>
              <th className="p-2">Flow ID</th>
              <th className="p-2">Device</th>
              <th className="p-2">Table</th>
              <th className="p-2">Priority</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(showAll ? flows : flows.slice(0, MAX_VISIBLE)).map((flow, index) => (
  <tr key={index} className="border-t">
    <td className="p-2">{flow.id}</td>
    <td className="p-2">{flow.node}</td>
    <td className="p-2">{flow.tableId}</td>
    <td className="p-2">{flow.priority}</td>
    <td className="p-2 flex flex-wrap gap-2">
      <button
        onClick={() => handleEdit(flow.id)}
        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded"
      >
        Edit
      </button>
      <button
        onClick={() => handleDelete(flow.id)}
        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
      >
        Delete
      </button>
    </td>
  </tr>
))}

          </tbody>
        </table>
        {flows.length > MAX_VISIBLE && (
        <div className="mt-4 text-center">
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-blue-600 hover:underline"
          >
            {showAll ? "Show Less" : "Show More"}
          </button>
        </div>
      )}

      </div>

      {editingFlow && (
        <div className="mt-6 p-4 border rounded shadow bg-gray-50 max-w-xl mx-auto">
          <h2 className="text-lg font-semibold mb-2">Edit Flow: {editingFlow.id}</h2>
          <label className="block mb-4">
            <span className="mr-2">Priority:</span>
            <input
              type="number"
              className="border rounded p-2 w-full sm:w-40"
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleUpdate}
              className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
            >
              Save
            </button>
            <button
              onClick={() => setEditingFlow(null)}
              className="bg-gray-500 hover:bg-gray-500 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Flows;
