import React, { useEffect, useState } from "react";
import { getConfigNodes, getNodes, deleteFlow, updateFlow, installFlow } from "../api/api-controller";
import { mapNodeDetails } from "../mappers/node-details-mapper";
import FlowForm from "../Components/Nodes/FlowForm";

function ConfigFlows() {
  const [flows, setFlows] = useState([]);
  const [opNodes, setOpNodes] = useState([]);
  const [editingFlow, setEditingFlow] = useState(null);
  const [editPriority, setEditPriority] = useState("");
  const [showAll, setShowAll] = useState(false);
  const MAX_VISIBLE = 5;

  // Add flow wizard states
  const [isSelectNodeOpen, setIsSelectNodeOpen] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [isFlowFormOpen, setIsFlowFormOpen] = useState(false);

  useEffect(() => {
    fetchFlows();
    fetchOpNodes();
  }, []);

  const fetchFlows = async () => {
    try {
      const response = await getConfigNodes();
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
      console.error("❌ Config flow fetch failed", err);
    }
  };

  const fetchOpNodes = async () => {
    try {
      const response = await getNodes();
      const nodes = response["opendaylight-inventory:nodes"]?.node || [];
      const parsedNodes = nodes.map((node) =>
        mapNodeDetails({ "opendaylight-inventory:node": [node] })
      );
      setOpNodes(parsedNodes);
    } catch (err) {
      console.error("❌ Failed to fetch operational nodes", err);
    }
  };

  const handleDelete = async (flowId) => {
    const flowToDelete = flows.find((f) => f.id === flowId);
    if (!flowToDelete) return;

    try {
      await deleteFlow(flowToDelete.node, flowToDelete.tableId, flowId);
      setFlows(flows.filter((f) => f.id !== flowId));
    } catch (err) {
      console.error("❌ Failed to delete config flow", err);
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
      console.error("❌ Failed to update config flow", err);
    }
  };

  const handleAddFlowSubmit = async (data) => {
    const flowBody = {
      "flow-node-inventory:flow": [
        {
          id: data.flowId,
          "flow-name": data.flowName,
          table_id: Number(data.tableId),
          priority: Number(data.priority),
          match: {
            ...(data.inPort && { "in-port": String(data.inPort) }),
            ...(data.ethType && {
              "ethernet-match": {
                "ethernet-type": {
                  type: Number(data.ethType),
                },
              },
            }),
            ...((data.ipv4Source && data.ipv4Source !== "0.0.0.0/0") && { "ipv4-source": data.ipv4Source }),
            ...((data.ipv4Destination && data.ipv4Destination !== "0.0.0.0/0") && { "ipv4-destination": data.ipv4Destination }),
          },
          instructions: {
            instruction: [
              {
                order: 0,
                "apply-actions": {
                  action: [
                    {
                      order: 0,
                      "output-action": {
                        "output-node-connector": `${data.outPort}`,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    };

    try {
      await installFlow(data.nodeId, data.tableId, data.flowId, flowBody);
      alert("Flow rule added successfully!");
      fetchFlows();
    } catch (err) {
      console.error("❌ Failed to install config flow", err);
      alert("Failed to install flow rule.");
    } finally {
      setIsFlowFormOpen(false);
      setSelectedNodeId("");
    }
  };

  return (
    <div className="p-4 sm:p-8">
      {/* Modals for Adding Flow Rule */}
      {isSelectNodeOpen && (
        <div className="fixed inset-0 bg-gray-600/50 flex justify-center items-center z-50 w-screen h-screen">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full relative">
            <header className="mb-4 flex justify-between items-center">
              <h2 className="text-gray-900 font-bold text-lg">Select Switch</h2>
              <button
                onClick={() => setIsSelectNodeOpen(false)}
                className="text-gray-600 hover:text-black w-8 h-8 rounded-full hover:bg-gray-300"
              >
                ✕
              </button>
            </header>
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">Select Target Switch:</label>
              <select
                className="border border-gray-600 rounded p-2 w-full text-gray-800"
                value={selectedNodeId}
                onChange={(e) => setSelectedNodeId(e.target.value)}
              >
                <option value="" disabled>Select a node</option>
                {opNodes.map((n) => (
                  <option key={n.id} value={n.id}>{n.id} ({n.metadata.ip || "No IP"})</option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!selectedNodeId) {
                    alert("Please select a node first.");
                    return;
                  }
                  setIsSelectNodeOpen(false);
                  setIsFlowFormOpen(true);
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {isFlowFormOpen && (
        <FlowForm
          onSubmit={handleAddFlowSubmit}
          onClose={() => {
            setIsFlowFormOpen(false);
            setSelectedNodeId("");
          }}
          initialData={{
            nodeId: selectedNodeId,
            tableId: 0,
          }}
          connectors={opNodes.find((n) => n.id === selectedNodeId)?.connectors || []}
        />
      )}

      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl sm:text-2xl font-bold">Configured Flows</h1>
        <button
          onClick={() => {
            setSelectedNodeId("");
            setIsSelectNodeOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow"
        >
          + Add Flow Rule
        </button>
      </div>
      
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
            {flows.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-gray-500">
                  No configured flows found.
                </td>
              </tr>
            ) : (
              (showAll ? flows : flows.slice(0, MAX_VISIBLE)).map((flow, index) => (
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
              ))
            )}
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
          <h2 className="text-lg font-semibold mb-2">Edit Config Flow: {editingFlow.id}</h2>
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

export default ConfigFlows;
