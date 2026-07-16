import axios from "axios";
import {
	extractDeviceData,
	extractDevices,
	generatePortDots,
} from "./TopologyUtils";

const ENV = {
	getBaseURL: (serviceName) => {
		const baseUrls = {
			MD_SAL: "http://localhost:8181",
		};
		return baseUrls[serviceName] || "";
	},
};

const TOPOLOGY_CONST = {
	HT_SERVICE_ID: "host-tracker-service:id",
	IP: "ip",
	HT_SERVICE_ATTPOINTS: "host-tracker-service:attachment-points",
	HT_SERVICE_TPID: "host-tracker-service:tp-id",
	NODE_ID: "node-id",
	SOURCE_NODE: "source-node",
	DEST_NODE: "dest-node",
	SOURCE_TP: "source-tp",
	DEST_TP: "dest-tp",
	ADDRESSES: "addresses",
	HT_SERVICE_ADDS: "host-tracker-service:addresses",
	HT_SERVICE_IP: "host-tracker-service:ip",
};

const NetworkTopologySvc = {
	base() {
		return `${ENV.getBaseURL(
			"MD_SAL"
		)}/rests/data/network-topology:network-topology`;
	},

	async getNode(node) {
		try {
			const [topology, inventory] = await Promise.all([
				this.fetchTopology(node),
				this.fetchInventory(),
			]);
				if (!topology) {
			throw new Error("Topology is undefined — check API response or node ID");
		}
			const { nodes, links } = extractDeviceData(topology);
			const dots = generatePortDots(links, inventory);
			console.log("Processed Nodes:", nodes);
			console.log("Processed Links:", links);
			console.log("Processed Inventories:", inventory);
			console.log("Processed Dots:", dots);

			return { nodes, links, dots };
		} catch (error) {
			console.error("Error in getNode:", error);
			throw error;
		}
	},
	async fetchTopology(node) {
		try {
			const response = await fetch(

		
				`/api/rests/data/network-topology:network-topology/topology=${node}`,
 
				{
					method: "GET",
					headers: {
						Authorization: "Basic " + btoa("admin:admin"), // Replace with actual credentials
						Accept: "application/json",
					},
				}
			);
			console.log('response is' ,response)
			const data = await response.json();
			return data["network-topology:topology"][0];
		} catch (err) {
			console.error(err.message);
		}
	},
	async fetchInventory() {
		try {
			const response = await fetch(
				"/api/rests/data/opendaylight-inventory:nodes",
				{
					method: "GET",
					headers: {
						Authorization: "Basic " + btoa("admin:admin"),
						Accept: "application/json",
					},
				}
			);

			const invData = await response.json();
			console.log(invData);
			return invData["opendaylight-inventory:nodes"]["node"];
		} catch (err) {
			console.error("Failed to fetch inventory:", err);
			return [];
		}
	},
};

export default NetworkTopologySvc;